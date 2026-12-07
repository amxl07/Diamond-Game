// Member home (Steady, docs/design/STEADY.md): the greeting, one next step with this week's habit ring, this week as
// check rows, the points and seals, and the year on the rod; then the Business NPR, council actions and the goal.
// Coaches and Admin see the same body inside the member file, with what needs attention in place of the next step.
import { useState } from 'react';
import * as config from '@diamond/core/config/programme.js';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, fmtShort, fmtDayMonth } from '../../lib/format.js';
import { Load, Pill, Choices, useBusy, greeting } from '../../components/ui.jsx';
import { NextStep, Ring, SegBar, CheckRows, CheckRow, Rod, StatPair } from '../../components/steady.jsx';
import { icons } from '../../components/icons.jsx';

export function MemberHome() {
  const q = useCall('home', {});
  return <Load q={q} what="your home">{d => <HomeBody d={d} reload={q.reload} viewer="member" />}</Load>;
}

const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const stepOf = id => config.STEPS.find(s => s.id === id) || {};
const screensOf = id => config.SCREENS.filter(s => s.step === id);
// A step opens at its first screen. What its seal needs is on its gate's own screen, or its last one: every screen of
// a step shows the step's gate and its checklist.
const stepHref = id => '#/screen/' + screensOf(id)[0].id;
const gateHref = g => { const sc = screensOf(g.step); return '#/screen/' + (sc.find(s => s.gateScreen === g.type) || sc.filter(s => s.id !== 'npr').at(-1) || sc[0]).id; };
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
// "Decision cards: Not Yet. Limits need a number." reads as a heading and a line under it.
const sentences = text => { const i = text.indexOf('. '); return i > 0 ? [text.slice(0, i + 1), text.slice(i + 2)] : [text, null]; };

// The next step: the first thing that needs the member, or else the next seal and when it opens.
function nextStep(d) {
  const g = d.nextGate, first = d.attention[0];
  const second = g && { label: 'What the seal needs', href: gateHref(g) };
  if (first) { const [title, why] = sentences(first.text); return { title, why, main: first.go && { label: first.act || 'Open', href: '#/' + first.go }, second }; }
  if (!g) return { title: 'Every seal this year', why: 'Nothing needs you right now. Keep this week’s habit going.' };
  const st = stepOf(g.step);
  return {
    title: g.notBefore ? `${g.seal} opens on ${fmtDayMonth(g.earliestDate)}` : `Next seal: ${g.seal}`,
    why: g.systemReady ? 'Every condition is met. Your coach decides.' : `${st.name}: ${lower(st.blurb)}`,
    main: { label: 'Open ' + st.name, href: stepHref(g.step) }, second,
  };
}

const DAYS = [['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday']];
// The week's five habit points, each with the day it comes from.
function weekTasks(w) {
  const tiny = DAYS.find(([k]) => !w.tiny[k]);
  return [[!!w.bandwidth, 'Monday'], [!!w.plan, 'Monday'], [!tiny, tiny ? tiny[1] : ''], [!!w.evidence, 'Friday'],
    [w.questions.length > 0 && w.questions.every(q => q.answer), 'Friday']];
}
function WeekRing({ w }) {
  const left = weekTasks(w).filter(([done]) => !done);
  const one = !w.pause && left.length === 1 && w.habitCount === 4;
  return <Ring value={w.habitCount} total={5} label="Habit points" note={'this week.' + (one ? ` One more on ${left[0][1]}.` : '')} />;
}

export function HomeBody({ d, reload, viewer }) {
  const e = d.engagement;
  const me = viewer === 'member';
  const earned = d.path.filter(g => g.status === 'Certified').length;
  const rest = me ? d.attention.slice(1) : d.attention;
  return (
    <div className="home">
      {me && (
        <header className="home-head">
          <h1>{greeting()}, {d.member.name.split(' ')[0]}</h1>
          <p className="sub">{d.member.business} · {e.label} · Month {e.month} of 12</p>
        </header>
      )}
      {me ? <NextStep {...nextStep(d)} aside={d.week && <WeekRing w={d.week} />} /> : <UpNext list={rest} me={false} />}

      <div className="home-cols">
        <div className="hc-main stack">
          {me && rest.length > 0 && <UpNext list={rest} me />}
          {d.week ? <WeekPanel w={d.week} reload={reload} readOnly={!me} /> : <p className="note">This year is closed. The habit loop runs in an active year.</p>}
        </div>
        <div className="hc-side stack">
          <StatPair items={[
            { value: d.points.total, label: 'Points', note: d.points.rank ? `${ordinal(d.points.rank)} of ${d.points.of} in your intake` : 'This year' },
            { value: earned, of: d.path.length, label: 'Seals', note: d.nextGate ? 'Next: ' + d.nextGate.seal : 'Every seal this year' },
          ]} />
          <YearRod d={d} me={me} />
        </div>
        <div className="hc-more stack">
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
    </div>
  );
}

// What needs someone: for the member, the things after the first (the first is the next step); for the coach, all.
function UpNext({ list, me }) {
  return (
    <section className="box upnext" aria-labelledby="upnext">
      <h2 id="upnext">{me ? 'Up next' : 'Needs attention'}</h2>
      {list.length ? list.map((a, i) => (
        <div key={i} className={'todo' + (a.tone === 'flag' ? ' bad' : '')}>
          <span className="tic">{a.tone === 'flag' ? icons.alert : icons.bell}</span>
          <p>{a.text}</p>
          {me && a.go && <a className="btn sm alt" href={'#/' + a.go}>{a.act || 'Open'}</a>}
        </div>
      )) : <p className="allclear">{icons.check}<span>Nothing needs attention.</span></p>}
    </section>
  );
}

// The year's seals on the rod, in date order: earned in coral with the day, the next one ringed, the rest later.
const whenText = g => g.status === 'Certified' ? 'Earned ' + fmtShort(g.earnedOn) : g.status === 'Ready for review' ? 'Ready, coach to decide'
  : g.notBefore ? (g.next ? 'Opens ' : 'From ') + fmtShort(g.earliestDate) : g.recheckOn ? 'Re-check ' + fmtShort(g.recheckOn) : 'Open since ' + fmtShort(g.earliestDate);
function YearRod({ d, me }) {
  const e = d.engagement;
  const stops = [...d.path].sort((a, b) => (a.earliestDate < b.earliestDate ? -1 : 1)).map(g => ({
    title: g.seal, sub: stepOf(g.step).name + (g.carried ? ', carried from last year' : ''), when: whenText(g),
    state: g.status === 'Certified' ? 'done' : g.next ? 'now' : 'later',
  }));
  return (
    <section className="box yearrod" aria-labelledby="yr">
      <h2 id="yr">{me ? 'Your year on the rod' : 'Year progress'}</h2>
      {e.anchor && <p className="anchor">Anchor: <em>{e.anchor}</em></p>}
      <Rod stops={stops} label={`Year path for ${e.label}`} />
    </section>
  );
}

// The habit loop (Stage 6) as check rows: Monday bandwidth and plan, Tuesday to Thursday tiny actions, Friday
// evidence and two questions. Done rows carry a navy tick; the first open one a coral ring.
export function WeekPanel({ w, reload, readOnly }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [bw, setBw] = useState(w.bandwidth ? w.bandwidth.answers : {});
  const [editBw, setEditBw] = useState(!w.bandwidth);
  const [barrier, setBarrier] = useState(w.plan ? w.plan.barrier : '');
  const [plan, setPlan] = useState(w.plan ? w.plan.text : w.pillarPlan);
  const [editPlan, setEditPlan] = useState(!w.plan);
  const [answers, setAnswers] = useState({});
  const [asking, setAsking] = useState(false);
  const [pause, setPause] = useState(null);
  // done: closes the form, only once the save went through, so a failed save leaves the answers there to try again.
  const save = (part, value, ok, done) => run(async () => { if (await act('saveWeek', { part, value }, { ok })) { done?.(); reload(); } });
  const dis = readOnly || busy || !!w.pause;
  const tinyDone = DAYS.filter(([k]) => w.tiny[k]).length;
  const done = [!!w.bandwidth, !!w.plan, tinyDone === 3, !!w.evidence && w.questions.every(q => q.answer)];
  const now = done.indexOf(false);
  const st = i => (done[i] ? 'done' : i === now && !readOnly ? 'now' : 'later');
  const toAnswer = w.questions.filter(q => !q.answer);
  const theme = w.theme.theme ? `Month ${w.theme.month}: ${w.theme.theme}` : `Month ${w.theme.month}`;
  return (
    <section className="box week" aria-labelledby="wk">
      <div className="card-head"><h2 id="wk">This week</h2><span>{theme}</span></div>
      <SegBar done={w.habitCount} total={5} label="habit points this week" />
      {w.pause && <p className="note">Pause week: {w.pause.reason}. It counts as a full week. {w.pausesAllowed - w.pausesUsed} pause weeks left this year.</p>}

      <CheckRows>
        <CheckRow state={st(0)} title="Monday: how much room do you have?">
          {editBw && !readOnly ? (
            <form onSubmit={e => { e.preventDefault(); save('bandwidth', bw, 'Bandwidth saved.', () => setEditBw(false)); }}>
              {w.bandwidthQuestions.map(q => (
                <fieldset key={q.k} className="bare">
                  <legend className="f">{q.q}</legend>
                  <Choices name={'bw' + q.k} value={bw[q.k]} options={q.opts} onChange={v => setBw(Object.assign({}, bw, { [q.k]: v }))} />
                </fieldset>
              ))}
              <button className="btn sm" disabled={dis || w.bandwidthQuestions.some(q => !bw[q.k])}>Save</button>
            </form>
          ) : (
            <p className="cr-line">{w.bandwidth ? <><Pill t={w.bandwidth.result === 'Overloaded' ? 'bad' : w.bandwidth.result === 'Stretched' ? 'wait' : 'good'}>{w.bandwidth.result}</Pill> {!readOnly && <button className="linkish" onClick={() => setEditBw(true)}>Change</button>}</> : <span className="mute">Not answered yet.</span>}</p>
          )}
          {w.bandwidth && w.bandwidth.result === 'Overloaded' && <p className="note bad">An overloaded week: keep this week’s actions to the one-minute version. Two overloaded checks in a row also hold back the readiness check in month 10.</p>}
        </CheckRow>

        <CheckRow state={st(1)} title="Your if-then plan">
          {editPlan && !readOnly ? (
            <form onSubmit={e => { e.preventDefault(); save('plan', { barrier, text: plan }, 'Plan saved.', () => setEditPlan(false)); }}>
              <p className="help">What usually gets in the way? Pick one, then write the plan as “If …, then I …”.</p>
              <Choices name="barrier" value={barrier} options={w.barriers.map(b => b.id)} labels={w.barriers.map(b => b.name)} onChange={id => { setBarrier(id); const b = w.barriers.find(x => x.id === id); if (b && (!plan || plan === w.pillarPlan)) setPlan(b.template); }} />
              <textarea style={{ marginTop: 10 }} aria-label="If-then plan" value={plan} onChange={e => setPlan(e.target.value)} rows={2} />
              <p className="help" style={{ marginTop: 6 }}>This month’s suggestion: {w.pillarPlan}</p>
              <button className="btn sm" disabled={dis || !barrier}>Save plan</button>
            </form>
          ) : (
            <p className="cr-line">{w.plan ? <><q className="plan">{w.plan.text}</q> {!readOnly && <button className="linkish" onClick={() => setEditPlan(true)}>Change</button>}</> : <span className="mute">No plan yet.</span>}</p>
          )}
        </CheckRow>

        <CheckRow state={st(2)} title="Tuesday to Thursday: one tiny action a day">
          <div className="choices daychips">
            {DAYS.map(([k, l]) => (
              <label key={k}><input type="checkbox" checked={!!w.tiny[k]} disabled={dis} onChange={e => save('tiny', { day: k, done: e.target.checked }, e.target.checked ? l + ' done.' : l + ' cleared.')} />{l.slice(0, 3)}{w.tiny[k] && icons.check}</label>
            ))}
          </div>
        </CheckRow>

        <CheckRow state={st(3)} title="Friday: evidence and two questions">
          <label className="check"><input type="checkbox" checked={!!w.evidence} disabled={dis} onChange={e => save('evidence', e.target.checked, 'Saved.')} /> <span>I logged evidence on the platform this week <span className="mute small">(ticked for you when you attach a file)</span></span></label>
          {w.questions.length > 0 && !w.retrievalOpen && <p className="small mute" style={{ marginTop: 10 }}>The questions open on Friday.</p>}
          {w.questions.filter(q => q.answer).map(qq => (
            <div key={qq.id} className="q">
              <p><strong>{qq.q}</strong></p>
              <p className="small"><span className="mute">Your answer:</span> {qq.answer}</p>
              <p className="small" style={{ margin: 0 }}><span className="mute">The programme says:</span> {qq.model}</p>
            </div>
          ))}
          {readOnly && toAnswer.map(qq => <div key={qq.id} className="q"><p><strong>{qq.q}</strong></p></div>)}
          {/* The open questions wait behind one button, so the week reads at a glance; it opens them, the first in focus. */}
          {!readOnly && w.retrievalOpen && toAnswer.length > 0 && (asking ? toAnswer.map((qq, i) => (
            <form key={qq.id} className="q" onSubmit={e => { e.preventDefault(); save('retrieval', { id: qq.id, answer: answers[qq.id] || '' }, 'Answer saved. A wrong answer is fine; it is information.'); }}>
              <p><strong>{qq.q}</strong></p>
              <textarea aria-label={qq.q} rows={2} placeholder="Write it from memory" autoFocus={i === 0} value={answers[qq.id] || ''} onChange={e => setAnswers(Object.assign({}, answers, { [qq.id]: e.target.value }))} />
              <button className="btn sm" style={{ marginTop: 8 }} disabled={dis}>Save answer</button>
            </form>
          )) : <p className="cr-act"><button className="btn" onClick={() => setAsking(true)} disabled={dis}>{toAnswer.length === 1 ? 'Answer the question' : toAnswer.length === 2 ? 'Answer the two questions' : `Answer the ${toAnswer.length} questions`}</button></p>)}
        </CheckRow>
      </CheckRows>

      {!readOnly && !w.pause && (
        <div className="week-foot">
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
