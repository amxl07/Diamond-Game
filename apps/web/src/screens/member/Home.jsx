// Member home (Stage 7 §1): what needs you, your year path, this week, the next gate and your number.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate } from '../../lib/format.js';
import { Head, Load, Checks, Pill, Choices, useBusy } from '../../components/ui.jsx';
import { SealPath } from '../../components/SealPath.jsx';

export function MemberHome() {
  const q = useCall('home', {});
  return <Load q={q} what="your home">{d => <HomeBody d={d} reload={q.reload} viewer="member" />}</Load>;
}

export function HomeBody({ d, reload, viewer }) {
  const e = d.engagement;
  return (
    <>
      {viewer === 'member' && (
        <Head title={d.member.name} sub={<>{d.member.business}. {e.label}, month {e.month} of 12.{e.anchor ? <> Anchor: <em>{e.anchor}</em></> : null}</>}>
          <div className="stat" style={{ textAlign: 'right' }}><span className="lbl">Points</span><span className="big">{d.points.total}</span><span className="small mute">{d.points.rank ? `Rank ${d.points.rank} of ${d.points.of} in your intake` : ''}</span></div>
        </Head>
      )}
      {d.attention.length > 0 && (
        <section className="stack" style={{ marginBottom: 24 }} aria-label="Needs you">
          {d.attention.map((a, i) => (
            <div key={i} className={'note ' + (a.tone === 'flag' ? 'red' : '')}>
              <div className="row between"><span style={{ flex: '1 1 300px' }}>{a.text}</span>{viewer === 'member' && a.go && <a className="btn sm alt" href={'#/' + a.go}>{a.act || 'Open'}</a>}</div>
            </div>
          ))}
        </section>
      )}
      <section className="box" style={{ padding: '18px 18px 8px' }}>
        <div className="row between"><h2 style={{ margin: 0 }}>The year path</h2><span className="small mute">Seven seals across twelve months. A seal can’t be earned before its month ends.</span></div>
        <SealPath path={d.path} start={e.startDate} today={e.today} label={`Year path for ${e.label}`} />
      </section>
      <div className="split sect">
        <div className="stack">
          {d.week ? <WeekPanel w={d.week} reload={reload} readOnly={viewer !== 'member'} /> : <p className="note">This year is closed. The habit loop runs in an active year.</p>}
        </div>
        <aside className="stack">
          {d.nextGate && (
            <section className="box">
              <h3>Next seal: {d.nextGate.seal}</h3>
              <p className="small mute">{d.nextGate.notBefore ? 'Not before ' + fmtDate(d.nextGate.earliestDate) + '. ' : ''}{d.nextGate.systemReady ? 'Every condition is met. Your coach decides.' : 'What has to be true first:'}</p>
              <Checks list={d.nextGate.checklist} compact />
            </section>
          )}
          <section className="box">
            <div className="row between"><h3 style={{ margin: 0 }}>Business NPR</h3>{viewer === 'member' && <a href="#/npr" className="small">Open</a>}</div>
            {d.npr.words.length ? (
              <ul className="ruled" style={{ marginTop: 10 }}>
                {d.npr.words.map(w => <li key={w.fy + w.chainNo}><span className="grow">FY {w.fy} <span className="mute small">{w.role}{w.chainNo > 1 ? ', chain ' + w.chainNo : ''}</span></span><Pill>{w.word}</Pill></li>)}
              </ul>
            ) : <p className="small mute" style={{ marginTop: 8 }}>No reading yet. Your baseline is the first.</p>}
            <p className="small" style={{ marginTop: 10 }}>Improvements credited: {d.npr.credited} of 3.</p>
            {d.npr.restarts.map((r, i) => <p key={i} className="small mute">Chain restarted {fmtDate(r.on)}: {r.why}.</p>)}
          </section>
          {d.council && (
            <section className="box">
              <h3>From your council session, {fmtDate(d.council.sessionDate)}</h3>
              <ul style={{ margin: 0, paddingLeft: 18 }}>{d.council.actions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </section>
          )}
          {d.goal && <section className="box"><h3>Your goal</h3><p style={{ margin: 0, fontFamily: 'Marcellus, serif', fontSize: 18 }}>{d.goal.outcome}</p></section>}
        </aside>
      </div>
    </>
  );
}

const DAYS = [['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday']];

// The habit loop (Stage 6): Monday bandwidth and plan, Tuesday to Thursday tiny actions, Friday evidence and two questions.
export function WeekPanel({ w, reload, readOnly }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [bw, setBw] = useState(w.bandwidth ? w.bandwidth.answers : {});
  const [editBw, setEditBw] = useState(!w.bandwidth);
  const [barrier, setBarrier] = useState(w.plan ? w.plan.barrier : '');
  const [plan, setPlan] = useState(w.plan ? w.plan.text : w.pillarPlan);
  const [editPlan, setEditPlan] = useState(!w.plan);
  const [answers, setAnswers] = useState({});
  const [pause, setPause] = useState(null);
  const save = (part, value, ok) => run(async () => { if (await act('saveWeek', { part, value }, { ok })) reload(); });
  const dis = readOnly || busy || !!w.pause;
  return (
    <section className="box" aria-labelledby="wk">
      <div className="row between">
        <h2 id="wk" style={{ margin: 0 }}>This week</h2>
        <span className="small mute">Week of {fmtDate(w.weekStart)}. Month {w.theme.month}: {w.theme.theme}</span>
      </div>
      <div className="row" style={{ margin: '10px 0 4px', gap: 12 }}>
        <span className="meter" style={{ flex: '1 1 160px' }}><i style={{ width: (w.habitCount / 5) * 100 + '%', background: 'var(--brass)' }} /></span>
        <span className="small num">{w.habitCount} of 5 habit points</span>
      </div>
      {w.pause && <p className="note" style={{ marginTop: 10 }}>Pause week: {w.pause.reason}. It counts as a full week. {w.pausesAllowed - w.pausesUsed} pause weeks left this year.</p>}

      <h3 style={{ marginTop: 18 }}>Monday: how much room do you have?</h3>
      {editBw && !readOnly ? (
        <form onSubmit={e => { e.preventDefault(); save('bandwidth', bw, 'Bandwidth saved.'); setEditBw(false); }}>
          {w.bandwidthQuestions.map(q => (
            <fieldset key={q.k} style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
              <legend className="f">{q.q}</legend>
              <Choices name={'bw' + q.k} value={bw[q.k]} options={q.opts} onChange={v => setBw(Object.assign({}, bw, { [q.k]: v }))} />
            </fieldset>
          ))}
          <button className="btn sm" disabled={dis || w.bandwidthQuestions.some(q => !bw[q.k])}>Save</button>
        </form>
      ) : (
        <p>{w.bandwidth ? <><Pill t={w.bandwidth.result === 'Overloaded' ? 'red' : w.bandwidth.result === 'Stretched' ? 'ochre' : 'brass'}>{w.bandwidth.result}</Pill> {!readOnly && <button className="linkish small" onClick={() => setEditBw(true)}>Change</button>}</> : <span className="mute">Not answered yet.</span>}</p>
      )}
      {w.bandwidth && w.bandwidth.result === 'Overloaded' && <p className="note red">An overloaded week: keep this week’s actions to the one-minute version. Two overloaded checks in a row also hold back the readiness check in month 10.</p>}

      <h3 style={{ marginTop: 18 }}>Your if-then plan</h3>
      {editPlan && !readOnly ? (
        <form onSubmit={e => { e.preventDefault(); save('plan', { barrier, text: plan }, 'Plan saved.'); setEditPlan(false); }}>
          <p className="help">What usually gets in the way? Pick one, then write the plan as “If …, then I …”.</p>
          <Choices name="barrier" value={barrier} options={w.barriers.map(b => b.id)} labels={w.barriers.map(b => b.name)} onChange={id => { setBarrier(id); const b = w.barriers.find(x => x.id === id); if (b && (!plan || plan === w.pillarPlan)) setPlan(b.template); }} />
          <textarea style={{ marginTop: 10 }} aria-label="If-then plan" value={plan} onChange={e => setPlan(e.target.value)} rows={2} />
          <p className="help" style={{ marginTop: 6 }}>This month’s suggestion: {w.pillarPlan}</p>
          <button className="btn sm" disabled={dis || !barrier}>Save plan</button>
        </form>
      ) : (
        <p>{w.plan ? <><em>{w.plan.text}</em> {!readOnly && <button className="linkish small" onClick={() => setEditPlan(true)}>Change</button>}</> : <span className="mute">No plan yet.</span>}</p>
      )}

      <h3 style={{ marginTop: 18 }}>Tuesday to Thursday: one tiny action a day</h3>
      <div className="choices">
        {DAYS.map(([k, l]) => (
          <label key={k}><input type="checkbox" checked={!!w.tiny[k]} disabled={dis} onChange={e => save('tiny', { day: k, done: e.target.checked }, e.target.checked ? l + ' done.' : l + ' cleared.')} />{l}</label>
        ))}
      </div>

      <h3 style={{ marginTop: 18 }}>Friday: evidence and two questions</h3>
      <label className="check"><input type="checkbox" checked={!!w.evidence} disabled={dis} onChange={e => save('evidence', e.target.checked, 'Saved.')} /> <span>I logged evidence on the platform this week <span className="mute small">(ticked for you when you attach a file)</span></span></label>
      {w.questions.length > 0 && (
        <div className="stack" style={{ marginTop: 14 }}>
          {!w.retrievalOpen && <p className="small mute">The questions open on Friday.</p>}
          {w.questions.map(qq => (
            <div key={qq.id} className="panel" style={{ padding: 14 }}>
              <p style={{ fontWeight: 600 }}>{qq.q}</p>
              {qq.answer ? (
                <>
                  <p className="small"><span className="mute">Your answer:</span> {qq.answer}</p>
                  <p className="small"><span className="mute">The programme says:</span> {qq.model}</p>
                </>
              ) : !readOnly && w.retrievalOpen && (
                <form onSubmit={e => { e.preventDefault(); save('retrieval', { id: qq.id, answer: answers[qq.id] || '' }, 'Answer saved. A wrong answer is fine; it is information.'); }}>
                  <textarea aria-label={qq.q} rows={2} value={answers[qq.id] || ''} onChange={e => setAnswers(Object.assign({}, answers, { [qq.id]: e.target.value }))} />
                  <button className="btn sm" style={{ marginTop: 8 }} disabled={dis}>Answer from memory</button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {!readOnly && !w.pause && (
        <div style={{ marginTop: 18 }}>
          {pause === null ? <button className="btn sm quiet" onClick={() => setPause('')} disabled={w.pausesUsed >= w.pausesAllowed}>Take a pause week ({w.pausesAllowed - w.pausesUsed} left)</button> : (
            <form onSubmit={e => { e.preventDefault(); save('pause', { reason: pause }, 'Pause week set. It still counts as a full week.'); setPause(null); }}>
              <label className="f" htmlFor="pz">One line: why pause this week?</label>
              <input id="pz" type="text" value={pause} onChange={e => setPause(e.target.value)} required />
              <div className="row" style={{ marginTop: 8 }}><button className="btn sm">Pause this week</button><button type="button" className="btn sm quiet" onClick={() => setPause(null)}>Cancel</button></div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
