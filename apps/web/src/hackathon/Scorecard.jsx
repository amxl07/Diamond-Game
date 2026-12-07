// The scorecard (Deliverable 3): the baseline and Checkpoints 1, 2 and 3. Six rows, P1 to P6, scored 0 to 5, with
// earlier scores beside them and evidence picked from the owner's own records. The coach sets the coach and agreed
// scores; the agreed score is the result. Stage limits refuse impossible scores (L14).
import { useState } from 'react';
import { useHk, useHkAct, useToast } from '../lib/hooks.js';
import { hkCall, ApiError } from '../lib/api.js';
import { Head, Load, Field, Pill, Choices, KV, useBusy } from '../components/ui.jsx';
import { Flags, Gaps, hkHref, plainCode } from './parts.jsx';

const STAGES = [['baseline', 'Baseline (Day 1)'], ['checkpoint_1', 'Checkpoint 1 (Mission 3)'], ['checkpoint_2', 'Checkpoint 2 (Mission 6)'], ['checkpoint_3', 'Checkpoint 3 (Mission 9)']];
const SCORES = ['0', '1', '2', '3', '4', '5'];

export function Scorecards() {
  return (
    <>
      <Head title="Scorecards" sub="One scorecard per stage, in order. Score what the evidence shows, not what you intend." />
      <div className="stack">{STAGES.map(([s, l]) => <StageCard key={s} stage={s} label={l} />)}</div>
    </>
  );
}
function StageCard({ stage, label }) {
  const q = useHk('getScorecard', { stage });
  return (
    <section className="item">
      <div className="top-line"><span className="title">{label}</span>{q.data && <Pill>{q.data.status}</Pill>}</div>
      {q.data && <p className="small mute">{q.data.total_self != null ? `My total ${q.data.total_self} out of 30` : 'Not scored yet'}{q.data.total_agreed != null ? `. Agreed ${q.data.total_agreed} out of 30` : ''}</p>}
      <a className="btn sm alt" href={hkHref('scorecard/' + stage)}>Open</a>
    </section>
  );
}

export function ScorecardPage({ stage, ownerId, viewer }) {
  const q = useHk('getScorecard', { stage, ownerId });
  return <Load q={q} what="the scorecard">{c => <Card c={c} viewer={viewer} ownerId={ownerId} reload={q.reload} />}</Load>;
}

function Card({ c, viewer, ownerId, reload }) {
  const owner = viewer === 'owner', coach = viewer === 'coach';
  const ownerEdit = owner && c.status === 'Draft';
  const coachEdit = coach && c.status === 'Submitted' && c.stage !== 'baseline';
  const [rows, setRows] = useState(() => Object.fromEntries(c.rows.map(r => [r.code, { ...r }])));
  const [counts, setCounts] = useState({ owner_only_fires_this_week: c.owner_only_fires_this_week ?? '', owner_overrides_this_week: c.owner_overrides_this_week ?? '' });
  const [gaps, setGaps] = useState(null);
  const toast = useToast();
  const act = useHkAct();
  const [busy, run] = useBusy();
  const checkpoint = c.stage !== 'baseline';
  const set = (code, k, v) => setRows(Object.assign({}, rows, { [code]: Object.assign({}, rows[code], { [k]: v }) }));
  const num = v => (v === '' || v == null ? null : Number(v));
  const saveOwner = async () => act('saveScorecard', {
    stage: c.stage, ...(checkpoint ? { owner_only_fires_this_week: num(counts.owner_only_fires_this_week), owner_overrides_this_week: num(counts.owner_overrides_this_week) } : {}),
    rows: Object.values(rows).map(r => ({ parameter: r.code, self_score: num(r.self_score), evidence_links: r.evidence_links, ...(checkpoint ? { next_improvement: r.next_improvement || null } : {}) })),
  }, { ok: 'Saved your scorecard', after: reload });
  const submit = () => run(async () => {
    if (!(await saveOwner())) return;
    try { await hkCall('submitScorecard', { stage: c.stage }); toast('Submitted your scorecard'); reload(); }
    catch (e) { if (e instanceof ApiError && e.details?.gaps) setGaps(e.details.gaps); toast(e.message, true); }
  });
  const saveCoach = () => run(() => act('scoreScorecard', { ownerId, stage: c.stage, rows: Object.values(rows).map(r => ({ parameter: r.code, coach_score: num(r.coach_score), agreed_score: num(r.agreed_score), coach_reason: r.coach_reason || null })) }, { ok: 'Saved the scores', after: reload }));
  const stageName = STAGES.find(s => s[0] === c.stage)[1];
  return (
    <>
      <Head title={'Scorecard: ' + stageName} back={owner ? ['hk/scorecards', 'Scorecards'] : ['hk/owner/' + ownerId, 'Owner file']} sub="Owner and coach only. Scores are never public.">
        <Pill>{c.status}</Pill>
      </Head>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="figures" style={{ marginBottom: 0 }}>
          <div className="fig"><b>{c.total_self ?? '–'}<small>/30</small></b><span>My total</span></div>
          <div className="fig"><b>{c.total_coach ?? '–'}<small>/30</small></b><span>Coach total</span></div>
          <div className="fig"><b>{c.total_agreed ?? '–'}<small>/30</small></b><span>Agreed total</span></div>
        </div>
      </section>
      <section className="box" style={{ marginBottom: 16 }}>
        <h3>Fires and overrides</h3>
        <KV rows={[['Day 1 owner-only fires', c.day1_fires ?? 'Not on Day 1'], ['Day 1 owner overrides', c.day1_overrides ?? 'Not on Day 1'],
          ...c.prior_outcomes.map(p => [p.stageName, `${p.fires ?? '–'} fires, ${p.overrides ?? '–'} overrides`])]} />
        {checkpoint ? (
          <div className="formgrid" style={{ marginTop: 12 }}>
            <Field label="Owner-only fires this week" id="sc-f"><input id="sc-f" type="number" min="0" inputMode="numeric" value={counts.owner_only_fires_this_week} readOnly={!ownerEdit} onChange={e => setCounts(Object.assign({}, counts, { owner_only_fires_this_week: e.target.value }))} /></Field>
            <Field label="Owner overrides this week" id="sc-o"><input id="sc-o" type="number" min="0" inputMode="numeric" value={counts.owner_overrides_this_week} readOnly={!ownerEdit} onChange={e => setCounts(Object.assign({}, counts, { owner_overrides_this_week: e.target.value }))} /></Field>
          </div>
        ) : <p className="help" style={{ marginTop: 10 }}>At baseline these counts come from your Day 1 Baseline Profile.</p>}
      </section>
      {ownerEdit && <p className="h-note form-count num" aria-live="polite">{c.rows.filter(r0 => rows[r0.code].self_score != null && rows[r0.code].self_score !== '').length} of {c.rows.length} scored</p>}
      <div className="stack">
        {c.rows.map(r0 => {
          const r = rows[r0.code];
          const earlier = [['Baseline', r0.prior_baseline_score], ['Checkpoint 1', r0.prior_cp1_score], ['Checkpoint 2', r0.prior_cp2_score]].filter(([, v]) => v !== undefined);
          const flags = (c.flagsOpen || []).filter(f => f.code === r0.code);
          return (
            <section key={r0.code} className="item">
              <div className="top-line"><span className="title">{owner ? plainCode(r0.parameter) : r0.parameter}</span>{earlier.length > 0 && <span className="small mute">{earlier.map(([l, v]) => `${l}: ${v ?? '–'}`).join(' · ')}</span>}</div>
              <div style={{ marginTop: 10 }}>
                <div className="field"><p className="f" id={'ss-' + r0.code}>My score</p>
                  {ownerEdit ? <Choices name={'ss-' + r0.code} value={r.self_score == null ? '' : String(r.self_score)} options={SCORES} onChange={v => set(r0.code, 'self_score', v)} /> : <p className="ro">{r0.self_score ?? '–'}</p>}</div>
                <div className="field"><p className="f">Records that prove it<span className="mute tiny">{r.self_score >= 3 ? ' (needed for this score)' : ' (needed for a 3 or more)'}</span></p>
                  {ownerEdit ? (c.evidenceOptions[r0.code].length ? (
                    <div className="choices">{c.evidenceOptions[r0.code].map(o => <label key={o.id}><input type="checkbox" checked={r.evidence_links.includes(o.id)} onChange={e => set(r0.code, 'evidence_links', e.target.checked ? [...r.evidence_links, o.id] : r.evidence_links.filter(x => x !== o.id))} />{o.title}</label>)}</div>
                  ) : <p className="help">No records for this parameter yet.</p>) : <p className="ro">{r0.evidence.map(e => e.title).join(', ') || '–'}</p>}</div>
                {checkpoint && <Field label="One thing I will improve next" id={'ni-' + r0.code}>{ownerEdit ? <input id={'ni-' + r0.code} type="text" value={r.next_improvement || ''} onChange={e => set(r0.code, 'next_improvement', e.target.value)} /> : <p className="ro">{r0.next_improvement || '–'}</p>}</Field>}
                {checkpoint && (coachEdit || r0.agreed_score != null || r0.coach_score != null) && (
                  <div className="panel">
                    <div className="field"><p className="f">Coach score</p>{coachEdit ? <Choices name={'cs-' + r0.code} value={r.coach_score == null ? '' : String(r.coach_score)} options={SCORES} onChange={v => set(r0.code, 'coach_score', v)} /> : <p className="ro">{r0.coach_score ?? '–'}</p>}</div>
                    <div className="field"><p className="f">Agreed score</p>{coachEdit ? <Choices name={'as-' + r0.code} value={r.agreed_score == null ? '' : String(r.agreed_score)} options={SCORES} onChange={v => set(r0.code, 'agreed_score', v)} /> : <p className="ro">{r0.agreed_score ?? '–'}</p>}</div>
                    <Field label="Coach's written reason" id={'cr-' + r0.code}>{coachEdit ? <textarea id={'cr-' + r0.code} value={r.coach_reason || ''} onChange={e => set(r0.code, 'coach_reason', e.target.value)} /> : <p className="ro">{r0.coach_reason || '–'}</p>}</Field>
                  </div>
                )}
                <Flags list={flags} />
              </div>
            </section>
          );
        })}
      </div>
      {gaps && <div className="panel sect"><p className="f">Not ready yet</p><Gaps gaps={gaps} /></div>}
      {ownerEdit && <div className="row sect"><button className="btn" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit my scorecard'}</button><button className="btn quiet" disabled={busy} onClick={() => run(saveOwner)}>Save my scores</button></div>}
      {coachEdit && <div className="row sect"><button className="btn" disabled={busy} onClick={saveCoach}>{busy ? 'Saving…' : 'Save the scores'}</button><span className="small mute">With all six agreed scores set, the scorecard is Agreed.</span></div>}
    </>
  );
}
