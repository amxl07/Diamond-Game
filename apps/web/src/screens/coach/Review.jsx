// The review form (Component 8): Start review locks out a withdrawal; four checks and the Strong box decide the
// result, which is calculated and shown, never chosen. A Not Yet needs a note; rounds past two go to the second queue.
import { useState } from 'react';
import { useCall, useAct, go } from '../../lib/hooks.js';
import { fmtWhen, fmtRupees } from '../../lib/format.js';
import { Head, Load, Ladder, Checks, Choices, Pill, KV, useBusy } from '../../components/ui.jsx';
import { ScreenBody } from '../Screen.jsx';
import { FileChips, summaryOf } from '../../components/items.jsx';

export function Review({ id }) {
  const q = useCall('reviewView', { id });
  return <Load q={q} what="the review">{d => <ReviewBody d={d} reload={q.reload} />}</Load>;
}

function ReviewBody({ d, reload }) {
  const a = d.artefact;
  return (
    <>
      <Head title={a.name} back={['', 'Dashboard']} sub={<>{d.member.name}, {d.member.business}. <a href={'#/member/' + d.member.id}>Member file</a></>}>
        <Ladder status={a.status} round={a.round} result={a.result} />
        {a.status === 'Ready for review' && <button className="btn sm alt phone-only" onClick={() => { const el = document.getElementById('rubric'); el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); }}>Go to the review form</button>}
      </Head>
      <div className="split">
        <div className="stack">
          {d.reading ? <ReadingBlock r={d.reading} chain={d.chain} /> : d.screens.map(s => (
            <section key={s.screen.id}>
              {d.screens.length > 1 && <h2>{s.screen.title}</h2>}
              <ScreenBody d={s} viewer="coach" memberId={d.member.id} reload={reload} embedded />
            </section>
          ))}
        </div>
        <aside className="stack" id="rubric" tabIndex={-1} aria-label="The review form">
          <section className="box">
            <h3>The standard</h3>
            <KV rows={[['Meets standard', a.meets], ['Strong', a.strong]]} />
            <p className="f" style={{ marginTop: 12 }}>Submission checks</p>
            <Checks list={d.checks} compact />
          </section>
          {a.status === 'Ready for review' ? <RubricForm d={d} reload={reload} /> : <p className="note">This is {a.status}{a.result ? ', ' + a.result : ''}. Nothing to review.</p>}
          {d.reviews.length > 0 && (
            <section className="box">
              <h3>Earlier reviews</h3>
              <ul className="ruled">
                {d.reviews.map(r => (
                  <li key={r.id} className="small">
                    <div className="grow"><strong>Round {r.round}: {r.result}</strong>{r.note ? <div>{r.note}</div> : null}
                      <div className="mute">{Object.entries(r.checks).filter(([, c]) => !c.pass).map(([k, c]) => k + ': ' + c.reason).join('; ')}</div></div>
                    <span className="mute tiny">{fmtWhen(r.at)}, {r.minutes} min</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function ReadingBlock({ r, chain }) {
  const f = r.figures;
  return (
    <section className="box">
      <h2>FY {r.fy}, {r.role}</h2>
      {r.guidance.map((g, i) => <p key={i} className="warn">{g}</p>)}
      <KV rows={[['Revenue excluding GST', fmtRupees(r.revenue)], ['Reported after-tax profit', fmtRupees(r.reportedProfit)], ['Owner pay booked', fmtRupees(r.ownerPayBooked)],
        ['Agreed owner pay', chain && chain.agreedOwnerPay != null ? fmtRupees(chain.agreedOwnerPay) : <span className="err" key="x" style={{ display: 'inline' }}>Not set. Set it on the NPR page before certifying the baseline.</span>],
        ['Owner pay adjustment', fmtRupees(f.ownerAdj)], ['One-off losses added back', fmtRupees(f.losses)], ['One-off gains taken out', fmtRupees(f.gains)],
        ['Adjusted profit, declared', fmtRupees(f.declaredAdj)], ['NPR declared', r.nprDeclaredText], ['CA statement', r.caRequired ? (r.caReceivedOn ? 'Received' : 'Waiting') : 'Not needed']]} />
      <FileChips files={r.fileList} />
      <h3 className="sect">One-off items</h3>
      {r.oneoffs.length ? <ul className="ruled">{r.oneoffs.map(o => <li key={o.id} className="small"><span className="grow">{summaryOf('oneoff', o.data)}: {o.data.reason}</span><span className="num">{fmtRupees(o.data.amount)}</span><FileChips files={o.files} /></li>)}</ul> : <p className="small mute">None declared.</p>}
      <p className="small" style={{ marginTop: 10 }}><a href={'#/npr/' + r.memberId}>Open the full NPR chain</a></p>
    </section>
  );
}

function RubricForm({ d, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const a = d.artefact;
  const [checks, setChecks] = useState({});
  const [strong, setStrong] = useState({});
  const [note, setNote] = useState('');
  const [minutes, setMinutes] = useState('');
  const [concern, setConcern] = useState(false);
  const [why, setWhy] = useState('');
  const all = d.rubric.every(r => checks[r.k] && checks[r.k].pass !== undefined);
  const allPass = d.rubric.every(r => checks[r.k] && checks[r.k].pass === true);
  const result = !all ? null : !allPass ? 'Not Yet' : d.strongStatements.every(s => strong[s.k]) ? 'Strong' : 'Meets standard';
  const pts = result === 'Strong' ? 15 : result === 'Meets standard' ? 10 : 0;
  if (!a.openedAt) {
    return (
      <section className="box">
        <h3>Start the review</h3>
        <p className="small">Starting stops the member withdrawing this while you review. Their entries stay locked.</p>
        <button className="btn" disabled={busy} onClick={() => run(async () => { if (await act('startReview', { id: a.id }, { ok: 'Review started.' })) reload(); })}>Start review</button>
      </section>
    );
  }
  const set = (k, patch) => setChecks(Object.assign({}, checks, { [k]: Object.assign({}, checks[k], patch) }));
  return (
    <form className="box" onSubmit={e => { e.preventDefault(); run(async () => {
      const r = await act('submitReview', { id: a.id, checks, strong: allPass ? strong : {}, note, minutes: Number(minutes), integrity: concern ? { raise: true, reason: why } : null },
        { ok: x => x.result === 'Not Yet' ? 'Not Yet recorded. It goes back to the member with your note.' : 'Certified, ' + x.result + '. ' + x.points + ' points added.' });
      if (r) go('');
    }); }}>
      <div className="card-head"><h3>Your review, round {a.round}</h3><span className="num" aria-live="polite">{d.rubric.filter(r => checks[r.k] && checks[r.k].pass !== undefined).length} of {d.rubric.length} checks marked</span></div>
      <p className="small mute">Started {fmtWhen(a.openedAt)}. Rounds after {d.freeRounds} wait in the second queue.</p>
      {d.rubric.map(r => (
        <fieldset key={r.k} style={{ border: 0, padding: 0, margin: '14px 0 0' }}>
          <legend className="f">{r.l}</legend>
          <p className="help">{r.q}</p>
          <Choices name={'rb' + r.k} value={checks[r.k] ? (checks[r.k].pass ? 'Pass' : checks[r.k].pass === false ? 'Fail' : '') : ''} options={['Pass', 'Fail']} onChange={v => set(r.k, { pass: v === 'Pass' })} />
          {checks[r.k] && checks[r.k].pass === false && <textarea style={{ marginTop: 8 }} aria-label={r.l + ': reason for the fail'} placeholder="What fails, specifically" value={checks[r.k].reason || ''} onChange={e => set(r.k, { reason: e.target.value })} required rows={2} />}
        </fieldset>
      ))}
      {allPass && (
        <fieldset style={{ border: 0, padding: 0, margin: '16px 0 0' }}>
          <legend className="f">Strong needs both</legend>
          {d.strongStatements.map(s => <label key={s.k} className="check" style={{ marginTop: 8 }}><input type="checkbox" checked={!!strong[s.k]} onChange={e => setStrong(Object.assign({}, strong, { [s.k]: e.target.checked }))} /><span>{s.l}</span></label>)}
        </fieldset>
      )}
      <div className="panel" style={{ margin: '16px 0', padding: 14 }} aria-live="polite">
        <span className="small mute">Result, calculated from your checks</span>
        <div className="row between"><span className="serif" style={{ fontSize: 24 }}>{result || 'Mark every check'}</span>{result && <Pill>{result === 'Not Yet' ? '0 points' : pts + ' points'}</Pill>}</div>
      </div>
      <label className="f" htmlFor="nt">Note to the member{result === 'Not Yet' ? ' (required)' : ' (optional)'}</label>
      {result === 'Not Yet' && <p className="help">Say exactly what to change. The member sees this on their home.</p>}
      <textarea id="nt" value={note} onChange={e => setNote(e.target.value)} required={result === 'Not Yet'} rows={3} />
      <div className="field" style={{ marginTop: 12 }}>
        <label className="f" htmlFor="mn">Minutes spent</label>
        <input id="mn" type="number" min="1" max="600" value={minutes} onChange={e => setMinutes(e.target.value)} required style={{ maxWidth: 140 }} />
      </div>
      <label className="check"><input type="checkbox" checked={concern} onChange={e => setConcern(e.target.checked)} /><span>Raise an integrity concern about this work</span></label>
      {concern && <textarea style={{ marginTop: 8 }} aria-label="The integrity concern" placeholder="What makes you doubt the evidence" value={why} onChange={e => setWhy(e.target.value)} required rows={2} />}
      <button className="btn" style={{ marginTop: 14 }} disabled={busy || !result}>{result === 'Not Yet' ? 'Send back as Not Yet' : result ? 'Certify as ' + result : 'Record the review'}</button>
    </form>
  );
}
