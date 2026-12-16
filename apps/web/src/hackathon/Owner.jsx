// The owner's screens: home (the mission card, this week's check-in while it is on, the Rod), the check-in, a mission's
// records and its submission, and the Foundation inputs (the Day 1 worksheets, from the Foundation Course).
import { useState } from 'react';
import { useHk, useHkAct, useToast } from '../lib/hooks.js';
import { hkCall, ApiError } from '../lib/api.js';
import { plural, fmtWhen } from '../lib/format.js';
import { Head, Load, Field, Pill, Tabs, Checks, useBusy } from '../components/ui.jsx';
import { icons } from '../components/icons.jsx';
import { NextStep, Rod, RodDots, DoNow } from '../components/steady.jsx';
import { setting } from '@diamond/hackathon/config/settings.js';
import { StatePill, Gaps, recordHref, hkHref, On, HkField, HandoverTest, RevenueTimeline, Baseline, Loops, Climb, GROUPS, monthOf, gapText } from './parts.jsx';
import { COPY } from '@diamond/hackathon/config/copy.js';

/* ---------------- home (Steady: docs/design/STEADY.md, the Hackathon owner home) ---------------- */
export function OwnerHome() {
  const q = useHk('home', {});
  return <Load q={q} what="your home">{d => <HomeBody d={d} />}</Load>;
}

function HomeBody({ d }) {
  const c = d.current, month = monthOf(c.missionId);
  // The coach's decision sits in the mission card while the mission needs resubmission; on its own card otherwise.
  const feedback = d.feedback && c.state !== 'Needs resubmission' ? d.feedback : null;
  const checkin = setting('checkin.enabled'); // HK-1, switched off since 9 December 2026
  // The check-in and the coach's decision beside the Rod; with neither, the Rod takes the main column ("one").
  return (
    <div className="home">
      <header className="home-head"><h1>{d.business}</h1>{month && <p className="sub">{month}</p>}</header>
      <MissionCard d={d} />
      <div className={'home-cols' + (checkin || feedback ? '' : ' one')}>
        {(checkin || feedback) && <div className="hc-main stack">{checkin && <CheckinNow status={d.checkins} />}{feedback && <Feedback f={feedback} />}</div>}
        <div className="hc-side"><RodCard missions={d.missions} /></div>
      </div>
    </div>
  );
}

// The current mission: what is left before you submit and the way back in; under review, the coach's target; when it
// needs resubmission, what to fix and by when. A white card over the navy header on a phone, a navy panel from 960 px.
function MissionCard({ d }) {
  const c = d.current, n = c.missionId.slice(1), f = d.feedback;
  const inApp = d.missions.find(m => m.missionId === c.missionId)?.inApp;
  const go = { label: `Continue Mission ${n}`, href: hkHref('mission/' + c.missionId) }, look = { label: `Open Mission ${n}`, href: go.href };
  const review = ['Submitted', 'Resubmitted'].includes(c.state), again = c.state === 'Needs resubmission';
  // The window to resubmit is open while the next step names its date (the server words it).
  const canResubmit = again && !c.final && !!c.resubmissionDueOn && c.nextAction.includes(c.resubmissionDueOn);
  const standby = c.standbyUntil && <>Standby week until <On d={c.standbyUntil} /></>;
  const card = { title: `Mission ${n}. ${c.name}`, badge: <StatePill state={c.state} final={c.final} />, className: 'lift' };
  if (!inApp) return <NextStep {...card} why={c.nextAction} />;
  if (c.state === 'Confirmed') return <NextStep {...card} why={c.nextAction} second={look} />; // M9-N Confirmed: the programme window has ended
  if (review) return <NextStep {...card} why={c.nextAction} second={look} foot={`Your coach reviews within ${plural(setting('coach.reviewTargetWorkingDays'), 'working day')}.`} />;
  if (again) return (
    <NextStep {...card} why={canResubmit ? null : c.nextAction} main={canResubmit ? go : null} second={canResubmit ? null : look} foot={canResubmit ? <>Resubmit by <On d={c.resubmissionDueOn} />.</> : standby}>
      {f?.feedback && <blockquote>{f.feedback}</blockquote>}
      {f?.marked?.length > 0 && <><p className="f">Checks to work on</p>
        <ul className="ms-rows">{f.marked.map(m => <li key={m.name} className="ms-row"><span className="ms-st" aria-hidden="true" /><span><b>{m.label}</b><small>{m.outcomeLabel}</small></span></li>)}</ul></>}
      {c.marked?.length > 0 && <p className="ms-links">You can change: {c.marked.map(m => <a key={m.recordId} href={recordHref(m.recordId)}>{m.title}</a>)}</p>}
      {c.missing?.length > 0 && <ToDo missionId={c.missionId} gaps={c.missing} />}
    </NextStep>
  );
  return (
    <NextStep {...card} why={c.missing?.length ? null : c.nextAction} main={go} foot={standby}>
      {c.missing?.length > 0 && <ToDo missionId={c.missionId} gaps={c.missing} />}
    </NextStep>
  );
}

// What stops a submission, one row per record with a link to it (P14). The titles come from the mission's records.
function ToDo({ missionId, gaps }) {
  const q = useHk('getMission', { missionId });
  const recs = q.data?.records;
  if (!recs) return q.error ? <Gaps gaps={gaps} limit={6} /> : <p className="ms-wait"><span className="skel line" /></p>;
  const rows = [];
  for (const g of gaps) {
    const key = g.recordId ? g.recordId + '/' + (g.instance ?? '') : 'gap' + rows.length;
    const row = rows.find(r => r.key === key);
    if (row) row.gaps.push(g); else rows.push({ key, g, gaps: [g] });
  }
  const shown = rows.slice(0, 6);
  return (
    <>
      <p className="ms-left">{rows.length === 1 ? 'One thing' : plural(rows.length, 'thing')} left before you submit:</p>
      <ul className="ms-rows">
        {shown.map(({ key, g, gaps: list }) => {
          const r = g.recordId && recs.find(x => x.recordId === g.recordId);
          const started = r && r.saved.some(s => (s.instance ?? null) === (g.instance ?? null));
          const title = r ? r.title + (g.instance && r.instance ? ` (${r.instance.kind} ${g.instance})` : '') : g.message;
          const sub = r ? (!started ? 'Not started' : list.length === 1 ? gapText(list[0], title) : plural(list.length, 'thing') + ' to do') : null;
          const inner = <><span className="ms-st" aria-hidden="true" /><span><b>{title}</b>{sub && <small>{sub}</small>}</span>{g.recordId && icons.next}</>;
          return <li key={key}>{g.recordId ? <a className="ms-row" href={recordHref(g.recordId, g.instance)}>{inner}</a> : <span className="ms-row">{inner}</span>}</li>;
        })}
      </ul>
      {rows.length > shown.length && <p className="ms-more">And {rows.length - shown.length} more.</p>}
    </>
  );
}

// This week's check-in (HK-1) lives on its own screen; the home says when it is missing, and the gap in words.
function CheckinNow({ status }) {
  const done = status.checkins.some(c => c.weekStart === status.currentWeek);
  if (done) return <p className="quietline">{icons.check}<span>Checked in this week</span></p>;
  const gap = status.missed.length;
  return <DoNow title={gap ? `${plural(gap, 'week')} without a check-in` : "This week's check-in"} why="Four quick answers about this week." action={{ label: 'Check in', href: hkHref('checkin') }} />;
}

// The Rod: nine numbered dots on a phone, with what comes next; from 960 px the vertical rod with the three months and
// the checkpoints between the missions. Confirmed is coral, the current mission ringed, the rest later. The coach's
// copy (codes) names each mission's step and the scorecard checkpoints; the owner's shows the missions alone while
// the scorecard is the coach's (HK-55).
const CP = { 1: 'your scorecard' }; // HK-65: Checkpoint 1 only
export function RodCard({ missions, codes }) {
  const byId = Object.fromEntries(missions.map(m => [m.missionId, m]));
  const current = missions.find(m => m.state !== 'Confirmed' && m.state !== 'Locked') || null;
  const kind = m => (m.state === 'Confirmed' ? 'done' : m === current ? 'now' : 'later');
  const checkpoints = codes || setting('scorecard.ownerSees');
  const after = current && (current.checkpoint && checkpoints ? `Checkpoint ${current.checkpoint}, ${CP[current.checkpoint]}` : (m => m && `Mission ${m.no}. ${m.name}`)(missions[missions.indexOf(current) + 1]));
  const stops = GROUPS.flatMap(([heading, ids]) => [{ heading }, ...ids.filter(id => byId[id]).flatMap(id => {
    const m = byId[id], later = !m.inApp && m.state !== 'Locked';
    const sub = codes ? m.step + (later ? ', not in the app yet' : '') : later ? 'Not in the app yet' : undefined;
    const st = { title: `Mission ${m.no}. ${m.name}`, sub, when: m.state + (m.final ? ' (final)' : ''), state: kind(m) };
    return m.checkpoint && checkpoints ? [st, { title: `Checkpoint ${m.checkpoint}`, sub: 'Scorecard', state: m.state === 'Confirmed' ? 'done' : 'later', cp: true }] : [st];
  })]);
  return (
    <section className="box rodcard" aria-labelledby="rod-h">
      <div className="card-head"><h2 id="rod-h">The Rod</h2><span>{missions.filter(m => m.state === 'Confirmed').length} of {missions.length} confirmed</span></div>
      <div className="rod-phone">
        <RodDots label="The Rod, nine missions" stops={missions.map(m => ({ n: m.no, title: `Mission ${m.no}. ${m.name}`, state: kind(m) }))} />
        {after && <p className="rod-next">Next: {after}.</p>}
      </div>
      <div className="rod-laptop"><Rod label={checkpoints ? 'The Rod, nine missions and three checkpoints' : 'The Rod, nine missions'} stops={stops} /></div>
    </section>
  );
}

// D4-4: the status, the feedback and which checks were marked. The coach's hints stay with the coach.
function Feedback({ f }) {
  return (
    <section className="box">
      <div className="card-head"><h2>Your coach's decision</h2><span>{/^M\d+/.test(f.recordCode) ? `Mission ${f.recordCode.match(/^M(\d+)/)[1]}` : f.recordCode}, submission {f.submissionNo}</span></div>
      <p><Pill>{f.status}</Pill></p>
      {f.feedback && <blockquote>{f.feedback}</blockquote>}
      {f.marked?.length > 0 && <><p className="f">Checks to work on</p><ul className="ruled tight">{f.marked.map(m => <li key={m.name}><span className="grow">{m.label}</span><span className="pill bad">{m.outcomeLabel}</span></li>)}</ul></>}
    </section>
  );
}

// P2: which Foundation items exist, from the Baseline Profile. Shown, never a block.
function FoundationItems({ p }) {
  return (
    <section className="box">
      <div className="card-head"><h2>Your Foundation items</h2><span>{p.missing.length ? p.note : 'All of them are here'}</span></div>
      <Checks list={p.items.map(i => ({ ok: i.present, text: i.label }))} />
    </section>
  );
}

/* ---------------- the weekly check-in (HK-1) ---------------- */
export function CheckinPage() {
  const q = useHk('getCheckins', {});
  return <Load q={q} what="your check-in">{s => <CheckinForm status={s} reload={q.reload} />}</Load>;
}

// This week's check-in. A second save for the same week corrects it.
function CheckinForm({ status, reload }) {
  const week = status.currentWeek, saved = status.checkins.find(c => c.weekStart === week);
  const [v, setV] = useState({ firesThisWeek: saved?.firesThisWeek ?? '', overridesThisWeek: saved?.overridesThisWeek ?? '', slotDaysKept: saved?.slotDaysKept ?? '', needFromCoach: saved?.needFromCoach ?? '' });
  const act = useHkAct();
  const [busy, run] = useBusy();
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const num = x => (x === '' ? null : Number(x));
  const save = e => { e.preventDefault(); run(() => act('saveCheckin', { weekStart: week, firesThisWeek: num(v.firesThisWeek), overridesThisWeek: num(v.overridesThisWeek), slotDaysKept: num(v.slotDaysKept), needFromCoach: v.needFromCoach }, { ok: 'Saved your check-in', after: reload })); };
  return (
    <>
      <Head title="This week's check-in" sub={<>Week of <On d={week} />{saved ? ', saved' : ''}</>} back={['hk', 'Home']} />
      <form className="box checkin" onSubmit={save}>
        {status.missed.length > 0 && <p className="note bad"><span>{plural(status.missed.length, 'week')} without a check-in.</span></p>}
        <div className="formgrid" style={{ marginTop: status.missed.length ? 16 : 0 }}>
          <Field label="Owner-only fires this week" id="ci-f"><input id="ci-f" type="number" inputMode="numeric" min="0" value={v.firesThisWeek} onChange={e => set('firesThisWeek', e.target.value)} required /></Field>
          <Field label="Owner overrides this week" id="ci-o"><input id="ci-o" type="number" inputMode="numeric" min="0" value={v.overridesThisWeek} onChange={e => set('overridesThisWeek', e.target.value)} required /></Field>
          <Field label="Days I kept my 20-minute slot (0 to 7)" id="ci-s"><input id="ci-s" type="number" inputMode="numeric" min="0" max="7" value={v.slotDaysKept} onChange={e => set('slotDaysKept', e.target.value)} required /></Field>
          <Field label="One thing I need from my coach" id="ci-n" wide><textarea id="ci-n" value={v.needFromCoach} onChange={e => set('needFromCoach', e.target.value)} /></Field>
        </div>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save my check-in'}</button>
      </form>
    </>
  );
}

/* ---------------- a mission ---------------- */
export function MissionPage({ missionId }) {
  const home = useHk('home', {});
  return <Load q={home} what="the mission">{h => <Mission h={h} missionId={missionId || h.current.missionId} reloadHome={home.reload} />}</Load>;
}

function Mission({ h, missionId, reloadHome }) {
  const q = useHk('getMission', { missionId });
  const reload = () => { q.reload(); reloadHome(); };
  const tabs = h.missions.filter(m => m.inApp).map(m => [m.missionId, `Mission ${m.no}`]);
  return (
    <>
      <Tabs tabs={tabs} value={missionId} onChange={id => { location.hash = hkHref('mission/' + id).slice(1); }} />
      <Load q={q} what="the mission">{m => <MissionBody m={m} current={h.current.missionId === missionId ? h.current : null} reload={reload} />}</Load>
    </>
  );
}

// The mission's records as cards. The coach's own records stay with the coach, and so does the scorecard while
// owners do not see it (HK-55).
function MissionBody({ m, current, reload }) {
  const gaps = current?.missing || [];
  const records = m.records.filter(r => r.store !== 'coach' && (r.store !== 'scorecard' || setting('scorecard.ownerSees')));
  const locked = m.state === 'Locked', review = ['Submitted', 'Resubmitted'].includes(m.state);
  return (
    <>
      <Head title={`Mission ${m.missionId.slice(1)}. ${m.name}`}><StatePill state={m.state} final={m.final} /></Head>
      {locked && <p className="note"><span>This mission opens when your coach confirms the one before it. Here is what it will ask for.</span></p>}
      {review && <p className="note"><span>Your coach is reviewing this mission. You can read your records; they stay as you sent them until the review is done.</span></p>}
      <div className="g2 sect" style={{ marginTop: locked || review ? 20 : 0 }}>
        {records.map(r => <RecordCard key={r.recordId} r={r} gaps={gaps.filter(g => g.recordId === r.recordId)} locked={locked} view={review} />)}
      </div>
      {m.missionId === 'M5' && m.state !== 'Locked' && <HandoverTest />}
      {m.missionId === 'M6' && m.state !== 'Locked' && <>
        <RevenueTimeline />
        <section className="box sect"><h2>What I quietly expect, kept on paper</h2><p>{COPY.expectedOnPaper}</p></section>
      </>}
      {m.missionId === 'M7' && m.state !== 'Locked' && <Baseline />}
      {m.missionId === 'M8' && m.state !== 'Locked' && <Loops />}
      {m.missionId === 'M9' && m.state !== 'Locked' && <Climb />}
      {['Open', 'Needs resubmission'].includes(m.state) && current && <SubmitBox m={m} current={current} reload={reload} />}
      {setting('standby.missions').includes(m.missionId) && m.standbyOffered !== false && ['Open', 'Needs resubmission'].includes(m.state) && <StandbyBox m={m} reload={reload} />}
    </>
  );
}

// A record as a card: complete, how much is missing, how many flags; a link to each scan, order or slot. A Locked
// mission's cards have no links (nothing can be written yet); under review they read "View". No record codes.
function RecordCard({ r, gaps, locked, view }) {
  const flags = r.saved.reduce((n, s) => n + s.flags, 0);
  const notes = [flags && plural(flags, 'flag'), r.saved.some(s => s.locked) && 'Locked', r.saved.some(s => s.pinned) && 'In a test'].filter(Boolean);
  const status = gaps.length ? <Pill t="wait">{plural(gaps.length, 'thing')} to do</Pill> : r.saved.length ? <Pill t="good">Complete</Pill> : null;
  const links = locked ? []
    : r.store === 'scorecard' ? [[recordHref('M3-G'), 'Open the scorecard']]
    : r.instance ? Array.from({ length: r.instance.count }, (_, i) => [recordHref(r.recordId, i + 1), `${r.instance.kind[0].toUpperCase() + r.instance.kind.slice(1)} ${i + 1}${r.saved.some(s => s.instance === i + 1) ? '' : ' (not started)'}`])
      : [[recordHref(r.recordId), view ? 'View' : r.saved.length ? 'Open' : 'Start']];
  return (
    <section className="item">
      <div className="top-line"><span className="title">{r.title}</span>{status}</div>
      {notes.length > 0 && <p className="small mute" style={{ margin: '4px 0 0' }}>{notes.join('. ')}</p>}
      {links.length > 0 && <div className="row" style={{ marginTop: 10 }}>{links.map(([href, l]) => <a key={href} className="btn sm alt" href={href}>{l}</a>)}</div>}
    </section>
  );
}

function SubmitBox({ m, current, reload }) {
  const [note, setNote] = useState('');
  const [gaps, setGaps] = useState(null);
  const toast = useToast();
  const [busy, run] = useBusy();
  const again = m.state === 'Needs resubmission';
  const fn = again ? 'resubmitMission' : 'submitMission', verb = again ? 'Resubmit' : 'Submit';
  const submit = e => {
    e.preventDefault(); setGaps(null);
    run(async () => {
      try { await hkCall(fn, { missionId: m.missionId, ownerNote: note }); toast(`${again ? 'Resubmitted' : 'Submitted'} Mission ${m.missionId.slice(1)}`); reload(); }
      catch (err) { if (err instanceof ApiError && err.details?.gaps) setGaps(err.details.gaps); toast(err.message, true); }
    });
  };
  return (
    <form className="box sect" onSubmit={submit}>
      <h2>{verb} Mission {m.missionId.slice(1)} for review</h2>
      <p className="sub" style={{ marginTop: 0 }}>Your coach reviews exactly what you send. It stays as it is until the review is done.</p>
      <HkField label="A note to your coach (optional)" id="sub-n" help="Say why, if something is short: fewer than three contradictions or orders, too few runs or decisions, or a case you think was misclassified."><textarea id="sub-n" value={note} onChange={e => setNote(e.target.value)} /></HkField>
      {gaps && <div className="panel" style={{ marginBottom: 14 }}><p className="f">Not ready yet</p><Gaps gaps={gaps} /></div>}
      <button className="btn" disabled={busy}>{busy ? `${verb === 'Submit' ? 'Submitting' : 'Resubmitting'}…` : `${verb} Mission ${m.missionId.slice(1)}`}</button>
    </form>
  );
}

// S1 to S9: one extra 7-day period, asked for with a note. Never a penalty.
function StandbyBox({ m, reload }) {
  const [note, setNote] = useState('');
  const act = useHkAct();
  const [busy, run] = useBusy();
  if (m.standbyUntil) return <p className="note sect"><span>Your standby week runs until <On d={m.standbyUntil} />. Standby weeks are there for this.</span></p>;
  const ask = e => { e.preventDefault(); run(() => act('requestStandby', { missionId: m.missionId, note }, { ok: 'Asked for a standby week', after: reload })); };
  return (
    <form className="box sect" onSubmit={ask}>
      <h2>Ask for a standby week</h2>
      <p className="sub" style={{ marginTop: 0 }}>One extra 7-day period, once in this mission, if your orders, runs or decisions are thin. It is never a penalty. Orders, runs and decisions must be real.</p>
      <Field label="A short note to your coach saying why" id="sb-n"><textarea id="sb-n" value={note} onChange={e => setNote(e.target.value)} required /></Field>
      <button className="btn alt" disabled={busy}>{busy ? 'Asking…' : 'Ask for a standby week'}</button>
    </form>
  );
}

/* ---------------- Foundation (the Day 1 worksheets, HK-4) ---------------- */
export function FoundationPage() {
  const q = useHk('getDay1', {});
  return <Load q={q} what="your Foundation inputs">{d => <FoundationBody d={d} reload={q.reload} />}</Load>;
}

function FoundationBody({ d, reload }) {
  return (
    <>
      <Head title="Foundation" sub="Bring in the worksheets you filled in the Foundation Course: upload the JSON file each one downloads, or type the items." />
      <FoundationItems p={d} />
      <div className="stack sect">{d.worksheets.map(w => <Worksheet key={w.worksheetId} w={w} reload={reload} />)}</div>
    </>
  );
}

function Worksheet({ w, reload }) {
  const [typing, setTyping] = useState(false);
  const act = useHkAct();
  const toast = useToast();
  const upload = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    if (file.size > 1048576) { toast('That file is too big for a worksheet file.', true); return; }
    await act('importDay1', { file: await file.text() }, { ok: `Uploaded ${w.title}`, after: reload });
  };
  const l = w.latest;
  return (
    <section className="item">
      <div className="top-line"><span className="title">{w.title}</span>{l ? <Pill t="good">{l.source === 'import' ? 'Uploaded' : 'Typed'} {fmtWhen(l.savedAt)}</Pill> : <Pill>Not here yet</Pill>}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <label className="btn sm alt" style={{ position: 'relative' }}>{icons.upload} Upload the worksheet file
          <input type="file" accept=".json,application/json" onChange={upload} aria-label={'Upload the ' + w.title + ' file'} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} /></label>
        <button className="btn sm quiet" onClick={() => setTyping(!typing)} aria-expanded={typing}>{typing ? 'Close' : 'Type the items'}</button>
      </div>
      {typing && <TypeItems w={w} reload={() => { setTyping(false); reload(); }} />}
    </section>
  );
}

function TypeItems({ w, reload }) {
  const latest = w.latest?.data || {};
  const [v, setV] = useState({});
  const act = useHkAct();
  const [busy, run] = useBusy();
  const value = f => (f.name in v ? v[f.name] : f.money && latest[f.name] != null ? String(latest[f.name] / 100) : latest[f.name] ?? (f.kind === 'checkbox' ? false : ''));
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const save = e => {
    e.preventDefault();
    const values = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, w.fields.find(f => f.name === k).kind === 'number' && !w.fields.find(f => f.name === k).money && x !== '' ? Number(x) : x]));
    run(() => act('saveDay1', { worksheetId: w.worksheetId, values }, { ok: `Saved ${w.title}`, after: reload }));
  };
  return (
    <form onSubmit={save} style={{ marginTop: 14 }}>
      <div className="formgrid">
        {w.fields.map(f => {
          const id = w.worksheetId + '-' + f.name, label = f.label + (f.private ? ' (private)' : '');
          if (f.kind === 'checkbox') return <div key={f.name} className="field wide"><label className="check"><input type="checkbox" checked={!!value(f)} onChange={e => set(f.name, e.target.checked)} /><span>{f.label}</span></label></div>;
          if (f.kind === 'select') return <Field key={f.name} label={label} id={id}><select id={id} value={value(f)} onChange={e => set(f.name, e.target.value)}><option value="">Choose…</option>{f.choices.map(c => <option key={c}>{c}</option>)}</select></Field>;
          if (f.kind === 'long_text') return <Field key={f.name} label={label} id={id} wide><textarea id={id} value={value(f)} onChange={e => set(f.name, e.target.value)} /></Field>;
          return <Field key={f.name} label={label + (f.money ? ', in rupees' : '')} id={id}><input id={id} type={f.kind === 'number' && !f.money ? 'number' : 'text'} inputMode={f.kind === 'number' ? 'decimal' : undefined} value={value(f)} onChange={e => set(f.name, e.target.value)} /></Field>;
        })}
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save the items'}</button>
    </form>
  );
}
