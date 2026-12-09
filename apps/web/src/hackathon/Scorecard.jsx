// The scorecard (Deliverable 3, HK-55): Checkpoints 1, 2 and 3. The coach scores the six parameters, P1 to P6, from 0
// to 5, with an optional written reason, and earlier checkpoints' scores sit beside them. With all six set the card is
// Agreed and read-only (L14). Owners read it, and only while scorecard.ownerSees is on (HkApp.jsx).
import { useState } from 'react';
import { useHk, useHkAct } from '../lib/hooks.js';
import { Head, Load, Field, Pill, Choices, useBusy } from '../components/ui.jsx';
import { Flags, hkHref, plainCode } from './parts.jsx';

const STAGES = [['checkpoint_1', 'Checkpoint 1 (Mission 3)'], ['checkpoint_2', 'Checkpoint 2 (Mission 6)'], ['checkpoint_3', 'Checkpoint 3 (Mission 9)']];
const SCORES = ['0', '1', '2', '3', '4', '5'];
const set0 = v => v !== '' && v != null;

// The owner's list, while they see the scorecard.
export function Scorecards() {
  return (
    <>
      <Head title="Scorecards" sub="At each checkpoint your coach scores six parameters from what your records show." />
      <div className="stack">{STAGES.map(([s, l]) => <StageCard key={s} stage={s} label={l} />)}</div>
    </>
  );
}
function StageCard({ stage, label }) {
  const q = useHk('getScorecard', { stage });
  return (
    <section className="item">
      <div className="top-line"><span className="title">{label}</span>{q.data && <Pill>{q.data.status}</Pill>}</div>
      {q.data && <p className="small mute">{q.data.total != null ? `${q.data.total} out of 30` : 'Not scored yet'}</p>}
      <a className="btn sm alt" href={hkHref('scorecard/' + stage)}>Open</a>
    </section>
  );
}

export function ScorecardPage({ stage, ownerId, viewer }) {
  const q = useHk('getScorecard', { stage, ownerId });
  return <Load q={q} what="the scorecard">{c => <Card c={c} viewer={viewer} ownerId={ownerId} reload={q.reload} />}</Load>;
}

function Card({ c, viewer, ownerId, reload }) {
  const owner = viewer === 'owner', edit = viewer === 'coach' && c.status !== 'Agreed';
  const [rows, setRows] = useState(() => Object.fromEntries(c.rows.map(r => [r.code, { agreed_score: r.agreed_score, coach_reason: r.coach_reason }])));
  const act = useHkAct();
  const [busy, run] = useBusy();
  const set = (code, k, v) => setRows(Object.assign({}, rows, { [code]: Object.assign({}, rows[code], { [k]: v }) }));
  const scored = c.rows.filter(r => set0(rows[r.code].agreed_score)).length;
  const save = () => run(() => act('scoreScorecard', {
    ownerId, stage: c.stage,
    rows: c.rows.map(r => ({ parameter: r.code, agreed_score: set0(rows[r.code].agreed_score) ? Number(rows[r.code].agreed_score) : null, coach_reason: rows[r.code].coach_reason || null })),
  }, { ok: 'Saved the scores', after: reload }));
  const stageName = STAGES.find(s => s[0] === c.stage)[1];
  return (
    <>
      <Head title={'Scorecard: ' + stageName} back={owner ? ['hk/scorecards', 'Scorecards'] : ['hk/owner/' + ownerId, 'Owner file']} sub="Scored by the coach from what the records show. Never public.">
        <Pill>{c.status}</Pill>
      </Head>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="figures" style={{ marginBottom: 0 }}>
          <div className="fig"><b>{c.total ?? '–'}<small>/30</small></b><span>Total</span></div>
          <div className="fig"><b>{edit ? scored : c.rows.filter(r => r.agreed_score != null).length}<small>/6</small></b><span>Parameters scored</span></div>
        </div>
      </section>
      <div className="stack">
        {c.rows.map(r0 => {
          const r = rows[r0.code];
          const earlier = [['Checkpoint 1', r0.prior_cp1_score], ['Checkpoint 2', r0.prior_cp2_score]].filter(([, v]) => v !== undefined);
          const head = 'sc-h-' + r0.code;
          return (
            <section key={r0.code} className="item">
              <div className="top-line"><span className="title" id={head}>{owner ? plainCode(r0.parameter) : r0.parameter}</span>{earlier.length > 0 && <span className="small mute">{earlier.map(([l, v]) => `${l}: ${v ?? '–'}`).join(' · ')}</span>}</div>
              <div style={{ marginTop: 10 }}>
                <div className="field"><p className="f" id={'sc-l-' + r0.code}>Score</p>
                  {edit ? <Choices name={'sc-' + r0.code} labelledBy={`${head} sc-l-${r0.code}`} value={set0(r.agreed_score) ? String(r.agreed_score) : ''} options={SCORES} onChange={v => set(r0.code, 'agreed_score', v)} />
                    : <p className="ro">{r0.agreed_score ?? '–'}</p>}</div>
                <Field label={edit ? 'Written reason (optional)' : 'Written reason'} id={'cr-' + r0.code}>
                  {edit ? <textarea id={'cr-' + r0.code} value={r.coach_reason || ''} onChange={e => set(r0.code, 'coach_reason', e.target.value)} /> : <p className="ro">{r0.coach_reason || '–'}</p>}</Field>
                <Flags list={(c.flagsOpen || []).filter(f => f.code === r0.code)} />
              </div>
            </section>
          );
        })}
      </div>
      {edit && <div className="row sect"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save the scores'}</button>
        <span className="small mute">With all six scores set, the scorecard is agreed and can no longer change.</span></div>}
    </>
  );
}
