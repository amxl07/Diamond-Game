// The owner's screens: home (the Rod, the one next step, the coach's feedback, this week's check-in), a mission's
// records and its submission, and the Day 1 inputs.
import { useState } from 'react';
import { useHk, useHkAct, useToast } from '../lib/hooks.js';
import { hkCall, ApiError } from '../lib/api.js';
import { plural, fmtWhen } from '../lib/format.js';
import { Head, Load, Field, Pill, Tabs, Checks, useBusy } from '../components/ui.jsx';
import { icons } from '../components/icons.jsx';
import { setting } from '@diamond/hackathon/config/settings.js';
import { Rod, StatePill, Gaps, recordHref, hkHref, On, HkField, HandoverTest } from './parts.jsx';

/* ---------------- home ---------------- */
export function OwnerHome() {
  const q = useHk('home', {});
  return <Load q={q} what="your home">{d => <HomeBody d={d} reload={q.reload} />}</Load>;
}

function HomeBody({ d, reload }) {
  const c = d.current;
  return (
    <>
      <div className="hello"><h1>{d.business}</h1><p className="sub">Be The Rod Hackathon. One mission at a time; your coach confirms each one before the next opens.</p></div>
      <div className="home-grid">
        <div className="stack">
          <section className="box upnext">
            <div className="card-head"><h2>Mission {c.missionId.slice(1)}. {c.name}</h2><StatePill state={c.state} final={c.final} /></div>
            <p className="goal">{c.nextAction}</p>
            {c.resubmissionDueOn && c.state === 'Needs resubmission' && !c.final && <p className="small mute">Resubmit by <On d={c.resubmissionDueOn} />.</p>}
            {c.standbyUntil && <p className="small mute">Standby week until <On d={c.standbyUntil} />.</p>}
            {c.missing?.length > 0 && <><p className="f" style={{ marginTop: 14 }}>Still to do before you submit</p><Gaps gaps={c.missing} limit={6} /></>}
            {c.marked?.length > 0 && <p className="small" style={{ marginTop: 10 }}>You can change: {c.marked.map(m => <a key={m.recordId} href={recordHref(m.recordId)} style={{ marginRight: 8 }}>{m.title}</a>)}</p>}
            <p style={{ marginTop: 14 }}><a className="btn" href={hkHref('mission/' + c.missionId)}>Open Mission {c.missionId.slice(1)}</a></p>
          </section>
          {d.feedback && <Feedback f={d.feedback} />}
          {d.day1 && <Day1Items p={d.day1} />}
          <CheckinBox status={d.checkins} reload={reload} />
        </div>
        <aside className="box"><div className="card-head"><h2>The Rod</h2><span>Nine missions, three checkpoints</span></div><Rod missions={d.missions} /></aside>
      </div>
    </>
  );
}

// D4-4: the status, the feedback and which checks were marked. The coach's hints stay with the coach.
function Feedback({ f }) {
  return (
    <section className="box">
      <div className="card-head"><h2>Your coach's decision</h2><span>{f.recordCode}, submission {f.submissionNo}</span></div>
      <p><Pill>{f.status}</Pill></p>
      {f.feedback && <blockquote>{f.feedback}</blockquote>}
      {f.marked?.length > 0 && <><p className="f">Checks to work on</p><ul className="ruled tight">{f.marked.map(m => <li key={m.name}><span className="grow">{m.label}</span><span className="pill bad">{m.outcomeLabel}</span></li>)}</ul></>}
    </section>
  );
}

// P2: which Day 1 items exist. Shown, never a block.
function Day1Items({ p }) {
  return (
    <section className="box">
      <div className="card-head"><h2>Your Day 1 items</h2><span>{p.missing.length ? p.note : 'All four are here'}</span></div>
      <Checks list={p.items.map(i => ({ ok: i.present, text: i.label }))} />
      {p.missing.length > 0 && <p style={{ marginTop: 10 }}><a className="btn sm alt" href={hkHref(p.missing.includes('scores') && p.missing.length === 1 ? 'scorecard/baseline' : 'day1')}>Add them now</a></p>}
    </section>
  );
}

// HK-1: this week's check-in. A second save for the same week corrects it.
function CheckinBox({ status, reload }) {
  const week = status.currentWeek, saved = status.checkins.find(c => c.weekStart === week);
  const [v, setV] = useState({ firesThisWeek: saved?.firesThisWeek ?? '', overridesThisWeek: saved?.overridesThisWeek ?? '', slotDaysKept: saved?.slotDaysKept ?? '', needFromCoach: saved?.needFromCoach ?? '' });
  const act = useHkAct();
  const [busy, run] = useBusy();
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const num = x => (x === '' ? null : Number(x));
  const save = e => { e.preventDefault(); run(() => act('saveCheckin', { weekStart: week, firesThisWeek: num(v.firesThisWeek), overridesThisWeek: num(v.overridesThisWeek), slotDaysKept: num(v.slotDaysKept), needFromCoach: v.needFromCoach }, { ok: 'Saved your check-in', after: reload })); };
  return (
    <form className="box" onSubmit={save}>
      <div className="card-head"><h2>This week's check-in</h2><span>Week of <On d={week} />{saved ? ', saved' : ''}</span></div>
      {status.missed.length > 0 && <p className="note bad"><span>{plural(status.missed.length, 'week')} without a check-in.</span></p>}
      <div className="formgrid" style={{ marginTop: 12 }}>
        <Field label="Owner-only fires this week" id="ci-f"><input id="ci-f" type="number" inputMode="numeric" min="0" value={v.firesThisWeek} onChange={e => set('firesThisWeek', e.target.value)} required /></Field>
        <Field label="Owner overrides this week" id="ci-o"><input id="ci-o" type="number" inputMode="numeric" min="0" value={v.overridesThisWeek} onChange={e => set('overridesThisWeek', e.target.value)} required /></Field>
        <Field label="Days I kept my 20-minute slot (0 to 7)" id="ci-s"><input id="ci-s" type="number" inputMode="numeric" min="0" max="7" value={v.slotDaysKept} onChange={e => set('slotDaysKept', e.target.value)} required /></Field>
        <Field label="One thing I need from my coach" id="ci-n" wide><textarea id="ci-n" value={v.needFromCoach} onChange={e => set('needFromCoach', e.target.value)} /></Field>
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save my check-in'}</button>
    </form>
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

function MissionBody({ m, current, reload }) {
  const gaps = current?.missing || [];
  const records = m.records.filter(r => r.store !== 'coach');
  const locked = m.state === 'Locked', review = ['Submitted', 'Resubmitted'].includes(m.state);
  return (
    <>
      <Head title={`Mission ${m.missionId.slice(1)}. ${m.name}`} sub={m.step}><StatePill state={m.state} final={m.final} /></Head>
      {locked && <p className="note"><span>This mission opens when your coach confirms the one before it. Here is what it will ask for.</span></p>}
      {review && <p className="note"><span>Your coach is reviewing this mission. You can read your records; they stay as you sent them until the review is done.</span></p>}
      {m.day1 && <Day1Items p={m.day1} />}
      <div className="g2 sect" style={{ marginTop: m.day1 || locked || review ? 20 : 0 }}>
        {records.map(r => <RecordCard key={r.recordId} r={r} gaps={gaps.filter(g => g.recordId === r.recordId)} locked={locked} view={review} />)}
      </div>
      {m.missionId === 'M5' && m.state !== 'Locked' && <HandoverTest />}
      {['Open', 'Needs resubmission'].includes(m.state) && current && <SubmitBox m={m} current={current} reload={reload} />}
      {setting('standby.missions').includes(m.missionId) && ['Open', 'Needs resubmission'].includes(m.state) && <StandbyBox m={m} reload={reload} />}
    </>
  );
}

// A record as a card: complete, how much is missing, how many flags; a link to each scan, order or slot. A Locked
// mission's cards have no links (nothing can be written yet); under review they read "View".
function RecordCard({ r, gaps, locked, view }) {
  const flags = r.saved.reduce((n, s) => n + s.flags, 0);
  const status = gaps.length ? <Pill t="wait">{plural(gaps.length, 'thing')} to do</Pill> : r.saved.length ? <Pill t="good">Complete</Pill> : null;
  const links = locked ? []
    : r.store === 'scorecard' ? [[recordHref('M3-G'), 'Open the scorecard']]
    : r.instance ? Array.from({ length: r.instance.count }, (_, i) => [recordHref(r.recordId, i + 1), `${r.instance.kind[0].toUpperCase() + r.instance.kind.slice(1)} ${i + 1}${r.saved.some(s => s.instance === i + 1) ? '' : ' (not started)'}`])
      : [[recordHref(r.recordId), view ? 'View' : r.saved.length ? 'Open' : 'Start']];
  return (
    <section className="item">
      <div className="top-line"><span className="title">{r.title}</span>{status}</div>
      <p className="small mute" style={{ margin: '4px 0 10px' }}>{r.recordId}{flags ? `. ${plural(flags, 'flag')}` : ''}{r.saved.some(s => s.locked) ? '. Locked' : ''}{r.saved.some(s => s.pinned) ? '. In a test' : ''}</p>
      {links.length > 0 && <div className="row">{links.map(([href, l]) => <a key={href} className="btn sm alt" href={href}>{l}</a>)}</div>}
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

/* ---------------- Day 1 ---------------- */
export function Day1Page() {
  const q = useHk('getDay1', {});
  return <Load q={q} what="your Day 1 inputs">{d => <Day1Body d={d} reload={q.reload} />}</Load>;
}

function Day1Body({ d, reload }) {
  return (
    <>
      <Head title="Day 1" sub="Bring in the worksheets you filled on Day 1: upload the JSON file each one downloads, or type the items." />
      <Day1Items p={d} />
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
      <div className="top-line"><span className="title">{w.worksheetId}. {w.title}</span>{l ? <Pill t="good">{l.source === 'import' ? 'Uploaded' : 'Typed'} {fmtWhen(l.savedAt)}</Pill> : <Pill>Not here yet</Pill>}</div>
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
