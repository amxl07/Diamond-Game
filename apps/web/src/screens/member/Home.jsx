// Member home (Stage 7 §1): a greeting, three figures, what to do next, this week as a checklist, the year path,
// the next gate and the Business NPR. Coaches and Admin see the same body inside the member file.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate } from '../../lib/format.js';
import { Load, Checks, Pill, Choices, useBusy, greeting } from '../../components/ui.jsx';
import { SealPath } from '../../components/SealPath.jsx';
import { icons } from '../../components/icons.jsx';

export function MemberHome() {
  const q = useCall('home', {});
  return <Load q={q} what="your home">{d => <HomeBody d={d} reload={q.reload} viewer="member" />}</Load>;
}

const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

export function HomeBody({ d, reload, viewer }) {
  const e = d.engagement;
  const me = viewer === 'member';
  const earned = d.path.filter(g => g.status === 'Certified').length;
  const Fig = me ? 'a' : 'div';
  return (
    <>
      {me && (
        <div className="hello">
          <h1>{greeting()}, {d.member.name.split(' ')[0]}</h1>
          <p className="sub">{d.member.business} · {e.label} · Month {e.month} of 12</p>
        </div>
      )}
      <div className="figures">
        <Fig className="fig" {...(me ? { href: '#/board' } : {})}><b>{d.points.total}</b><span>Points</span><em>{d.points.rank ? `${ordinal(d.points.rank)} of ${d.points.of} in your intake` : 'This year'}</em></Fig>
        <Fig className="fig" {...(me ? { href: '#/steps' } : {})}><b>{earned}<small>/ {d.path.length}</small></b><span>Seals earned</span><em>{d.nextGate ? 'Next: ' + d.nextGate.seal : 'Every seal this year'}</em></Fig>
        <div className="fig"><b>{d.week ? d.week.habitCount : '–'}<small>/ 5</small></b><span>This week</span><em>Habit points</em></div>
      </div>

      <section className="box upnext" aria-labelledby="upnext">
        <h2 id="upnext">{me ? 'Up next' : 'Needs attention'}</h2>
        {d.attention.length ? d.attention.map((a, i) => (
          <div key={i} className={'todo' + (a.tone === 'flag' ? ' bad' : '')}>
            <span className="tic">{a.tone === 'flag' ? icons.alert : icons.bell}</span>
            <p>{a.text}</p>
            {me && a.go && <a className={'btn sm' + (i ? ' alt' : '')} href={'#/' + a.go}>{a.act || 'Open'}</a>}
          </div>
        )) : <p className="allclear">{icons.check}<span>{me ? 'Nothing needs you right now. Keep this week’s habit going.' : 'Nothing needs attention.'}</span></p>}
      </section>

      <div className="home-grid">
        <div className="stack">
          {d.week ? <WeekPanel w={d.week} reload={reload} readOnly={!me} /> : <p className="note">This year is closed. The habit loop runs in an active year.</p>}
        </div>
        <div className="stack">
          <section className="box">
            <div className="card-head"><h2>Year progress</h2><span>Month {e.month} of 12</span></div>
            {e.anchor && <p className="small" style={{ marginTop: -6 }}><span className="mute">Anchor:</span> <em>{e.anchor}</em></p>}
            <SealPath path={d.path} start={e.startDate} today={e.today} label={`Year path for ${e.label}`} />
            <p className="tiny mute" style={{ margin: '12px 0 0' }}>A seal can’t be earned before its month ends.</p>
          </section>
          {d.nextGate && (
            <section className="box">
              <div className="card-head"><h2>Next seal: {d.nextGate.seal}</h2>{d.nextGate.notBefore && <span>From {fmtDate(d.nextGate.earliestDate)}</span>}</div>
              <p className="small mute">{d.nextGate.systemReady ? 'Every condition is met. Your coach decides.' : 'What has to be true first:'}</p>
              <Checks list={d.nextGate.checklist} compact />
            </section>
          )}
          <section className="box">
            <div className="card-head"><h2>Business NPR</h2>{me && <a href="#/npr" className="small">Open</a>}</div>
            {d.npr.words.length ? (
              <ul className="ruled tight">
                {d.npr.words.map(w => <li key={w.fy + w.chainNo}><span className="grow">FY {w.fy} <span className="mute small">{w.role}{w.chainNo > 1 ? ', chain ' + w.chainNo : ''}</span></span><Pill>{w.word}</Pill></li>)}
              </ul>
            ) : <p className="small mute">No reading yet. Your baseline is the first.</p>}
            <p className="small" style={{ margin: '12px 0 0' }}>Improvements credited: <strong className="num">{d.npr.credited} of 3</strong></p>
            {d.npr.restarts.map((r, i) => <p key={i} className="small mute">Chain restarted {fmtDate(r.on)}: {r.why}.</p>)}
          </section>
          {d.council && (
            <section className="box">
              <div className="card-head"><h2>Council actions</h2><span>{fmtDate(d.council.sessionDate)}</span></div>
              <ul style={{ margin: 0, paddingLeft: 20 }}>{d.council.actions.map((a, i) => <li key={i} style={{ marginBottom: 6 }}>{a}</li>)}</ul>
            </section>
          )}
          {d.goal && <section className="box"><div className="card-head"><h2>Your goal</h2></div><p className="goal">{d.goal.outcome}</p></section>}
        </div>
      </div>
    </>
  );
}

const DAYS = [['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday']];

// The habit loop (Stage 6) as a checklist: Monday bandwidth and plan, Tuesday to Thursday tiny actions,
// Friday evidence and two questions.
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
  // done: closes the form, only once the save went through, so a failed save leaves the answers there to try again.
  const save = (part, value, ok, done) => run(async () => { if (await act('saveWeek', { part, value }, { ok })) { done?.(); reload(); } });
  const dis = readOnly || busy || !!w.pause;
  const tinyDone = DAYS.filter(([k]) => w.tiny[k]).length;
  const done = [!!w.bandwidth, !!w.plan, tinyDone === 3, !!w.evidence && w.questions.every(q => q.answer)];
  const now = done.indexOf(false);
  const cls = i => (done[i] ? 'done' : i === now && !readOnly ? 'now' : '');
  const St = () => <span className="st" aria-hidden="true">{icons.check}</span>;
  return (
    <section className="box" aria-labelledby="wk">
      <div className="card-head"><h2 id="wk">This week</h2><span>Week of {fmtDate(w.weekStart)}</span></div>
      <p className="small mute" style={{ marginTop: -6 }}>Month {w.theme.month}: {w.theme.theme}</p>
      <div className="row" style={{ gap: 12 }}>
        <span className="meter good" style={{ flex: '1 1 160px' }}><i style={{ width: (w.habitCount / 5) * 100 + '%' }} /></span>
        <span className="small num"><strong>{w.habitCount} of 5</strong> habit points</span>
      </div>
      {w.pause && <p className="note" style={{ marginTop: 14 }}>Pause week: {w.pause.reason}. It counts as a full week. {w.pausesAllowed - w.pausesUsed} pause weeks left this year.</p>}

      <ol className="wk">
        <li className={cls(0)}><St /><div>
          <h3>Monday: how much room do you have?</h3>
          {editBw && !readOnly ? (
            <form onSubmit={e => { e.preventDefault(); save('bandwidth', bw, 'Bandwidth saved.', () => setEditBw(false)); }}>
              {w.bandwidthQuestions.map(q => (
                <fieldset key={q.k} style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
                  <legend className="f">{q.q}</legend>
                  <Choices name={'bw' + q.k} value={bw[q.k]} options={q.opts} onChange={v => setBw(Object.assign({}, bw, { [q.k]: v }))} />
                </fieldset>
              ))}
              <button className="btn sm" disabled={dis || w.bandwidthQuestions.some(q => !bw[q.k])}>Save</button>
            </form>
          ) : (
            <p>{w.bandwidth ? <><Pill t={w.bandwidth.result === 'Overloaded' ? 'bad' : w.bandwidth.result === 'Stretched' ? 'wait' : 'good'}>{w.bandwidth.result}</Pill> {!readOnly && <button className="linkish small" onClick={() => setEditBw(true)}>Change</button>}</> : <span className="mute">Not answered yet.</span>}</p>
          )}
          {w.bandwidth && w.bandwidth.result === 'Overloaded' && <p className="note bad">An overloaded week: keep this week’s actions to the one-minute version. Two overloaded checks in a row also hold back the readiness check in month 10.</p>}
        </div></li>

        <li className={cls(1)}><St /><div>
          <h3>Your if-then plan</h3>
          {editPlan && !readOnly ? (
            <form onSubmit={e => { e.preventDefault(); save('plan', { barrier, text: plan }, 'Plan saved.', () => setEditPlan(false)); }}>
              <p className="help">What usually gets in the way? Pick one, then write the plan as “If …, then I …”.</p>
              <Choices name="barrier" value={barrier} options={w.barriers.map(b => b.id)} labels={w.barriers.map(b => b.name)} onChange={id => { setBarrier(id); const b = w.barriers.find(x => x.id === id); if (b && (!plan || plan === w.pillarPlan)) setPlan(b.template); }} />
              <textarea style={{ marginTop: 10 }} aria-label="If-then plan" value={plan} onChange={e => setPlan(e.target.value)} rows={2} />
              <p className="help" style={{ marginTop: 6 }}>This month’s suggestion: {w.pillarPlan}</p>
              <button className="btn sm" disabled={dis || !barrier}>Save plan</button>
            </form>
          ) : (
            <p>{w.plan ? <><em>{w.plan.text}</em> {!readOnly && <button className="linkish small" onClick={() => setEditPlan(true)}>Change</button>}</> : <span className="mute">No plan yet.</span>}</p>
          )}
        </div></li>

        <li className={cls(2)}><St /><div>
          <h3>Tuesday to Thursday: one tiny action a day<small>{tinyDone} of 3</small></h3>
          <div className="choices daychips">
            {DAYS.map(([k, l]) => (
              <label key={k}><input type="checkbox" checked={!!w.tiny[k]} disabled={dis} onChange={e => save('tiny', { day: k, done: e.target.checked }, e.target.checked ? l + ' done.' : l + ' cleared.')} />{l.slice(0, 3)}</label>
            ))}
          </div>
        </div></li>

        <li className={cls(3)}><St /><div>
          <h3>Friday: evidence and two questions</h3>
          <label className="check"><input type="checkbox" checked={!!w.evidence} disabled={dis} onChange={e => save('evidence', e.target.checked, 'Saved.')} /> <span>I logged evidence on the platform this week <span className="mute small">(ticked for you when you attach a file)</span></span></label>
          {w.questions.length > 0 && !w.retrievalOpen && <p className="small mute" style={{ marginTop: 10 }}>The questions open on Friday.</p>}
          {w.questions.map(qq => (
            <div key={qq.id} className="q">
              <p><strong>{qq.q}</strong></p>
              {qq.answer ? (
                <>
                  <p className="small"><span className="mute">Your answer:</span> {qq.answer}</p>
                  <p className="small" style={{ margin: 0 }}><span className="mute">The programme says:</span> {qq.model}</p>
                </>
              ) : !readOnly && w.retrievalOpen && (
                <form onSubmit={e => { e.preventDefault(); save('retrieval', { id: qq.id, answer: answers[qq.id] || '' }, 'Answer saved. A wrong answer is fine; it is information.'); }}>
                  <textarea aria-label={qq.q} rows={2} placeholder="Write it from memory" value={answers[qq.id] || ''} onChange={e => setAnswers(Object.assign({}, answers, { [qq.id]: e.target.value }))} />
                  <button className="btn sm" style={{ marginTop: 8 }} disabled={dis}>Save answer</button>
                </form>
              )}
            </div>
          ))}
        </div></li>
      </ol>

      {!readOnly && !w.pause && (
        <div style={{ marginTop: 8, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
          {pause === null ? <button className="btn sm quiet" onClick={() => setPause('')} disabled={w.pausesUsed >= w.pausesAllowed}>Take a pause week ({w.pausesAllowed - w.pausesUsed} left)</button> : (
            <form onSubmit={e => { e.preventDefault(); save('pause', { reason: pause }, 'Pause week set. It still counts as a full week.', () => setPause(null)); }}>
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
