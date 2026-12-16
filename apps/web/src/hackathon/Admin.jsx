// The administrator's screens (D5-4: statuses and counts; content only through a logged view): cohorts and their
// calendar, people (enrol owners, add coaches, assign, sign-in links), owners stuck after a resubmission (D4-2), the
// settings with their decision IDs, the audit and view logs, erasure (HK-42, HK-43), the emails (HK-5) and the pilot's
// measures.
import { useState } from 'react';
import { SETTINGS } from '@diamond/hackathon/config/settings.js';
import { useHk, useHkAct } from '../lib/hooks.js';
import { fmtDate, fmtWhen, plural } from '../lib/format.js';
import { Head, Load, Field, Pill, Empty, Dialog, Tabs, Confirm, useBusy } from '../components/ui.jsx';
import { NextStep } from '../components/steady.jsx';
import { hkHref, On, HkField } from './parts.jsx';
import { ErasureStatus } from './Privacy.jsx';

/* ---------------- overview: one next step, what needs someone, stuck owners and cohorts ---------------- */
// The one thing waiting for the admin: erasure requests open (they have a date to meet), then owners stuck after a
// resubmission, then emails that failed. Null while the counts load.
function adminStep(erase, cases, mail) {
  if (!erase || !cases || !mail) return null;
  const open = erase.requests.filter(r => ['Requested', 'Scheduled'].includes(r.status)).sort((a, b) => (a.dueBy < b.dueBy ? -1 : 1));
  if (open.length) return { title: `${plural(open.length, 'erasure request')} open`, why: <>The first is due by <On d={open[0].dueBy} />. Schedule each erasure, or cancel it with a reason.</>, main: { label: 'Open the requests', href: hkHref('erasure') } };
  if (cases.length) { const c = cases[0]; return { title: `${plural(cases.length, 'owner')} stuck after a resubmission`, why: `${c.business}, Mission ${c.missionId.slice(1)}: their mission cannot move on in the app. Talk to them, or grant an extra attempt below.`, main: { label: 'Open the owner file', href: hkHref('owner/' + c.ownerId) } }; }
  if (mail.counts.failed) return { title: `${plural(mail.counts.failed, 'email')} failed`, why: 'Send each again, or pass its link on by hand.', main: { label: 'Open the emails', href: hkHref('emails') } };
  return { title: 'Nothing is waiting', why: 'Erasure requests, owners stuck after a resubmission and emails that failed show here when they need you.' };
}

export function AdminHome() {
  const cohorts = useHk('cohorts', {}), cases = useHk('resubmissionCases', {});
  const owners = useHk('owners', {}), mail = useHk('outbox', { status: 'failed' }), erase = useHk('erasures', {}), interest = useHk('diamondInterest', {});
  const step = adminStep(erase.data, cases.data, mail.data);
  return (
    <div className="home">
      <header className="home-head"><h1>Overview</h1><p className="sub">What needs someone today, the owners whose mission cannot move on in the app, and the cohorts.</p></header>
      {step ? <NextStep {...step} /> : <NextStep title="Checking what is waiting…" />}
      <Headline owners={owners.data} cases={cases.data} mail={mail.data} erase={erase.data} />
      <section className="sect" style={{ marginTop: 0 }}>
        <h2>Owners to talk to</h2>
        <Load q={cases} what="the cases">{list => list.length ? (
          <ul className="ruled box">{list.map(c => <li key={c.ownerId + c.missionId}><span className="grow"><a href={hkHref('owner/' + c.ownerId)}>{c.business}</a>, Mission {c.missionId.slice(1)}
            {c.extraAttempt && <div className="tiny mute">Extra attempt used: {c.extraAttempt.reason}</div>}</span>
            <Pill t="bad">{c.rule === 'R4' ? 'A fix remains after the one resubmission' : 'The resubmission window closed'}</Pill>
            {!c.extraAttempt && <ExtraAttempt c={c} reload={cases.reload} />}</li>)}</ul>
        ) : <Empty>No owner is stuck after a resubmission. An owner shows here when a fix remains after their one resubmission, or its window closes.</Empty>}</Load>
      </section>
      <section className="sect">
        <h2>Diamond Interest</h2>
        <Load q={interest} what="the requests">{list => list.length ? (
          <ul className="ruled box">{list.map(x => <li key={x.ownerId}><span className="grow"><a href={hkHref('owner/' + x.ownerId)}>{x.business}</a>{x.nextStep && <div className="tiny mute">{x.nextStep}</div>}</span>
            <span className="mute small">{fmtDate(x.at.slice(0, 10))}</span></li>)}</ul>
        ) : <Empty>No requests. An owner shows here once they tick contact consent on Diamond Interest, in Mission 9. It is never reviewed or scored.</Empty>}</Load>
      </section>
      <section className="sect">
        <h2>Cohorts</h2>
        <Load q={cohorts} what="the cohorts">{list => <div className="stack">{list.map(c => <Cohort key={c.id} c={c} />)}<NewCohort reload={cohorts.reload} /></div>}</Load>
      </section>
    </div>
  );
}

// The overview's figures: counts of what needs someone, each opening the page where it is handled. Counts only.
function Headline({ owners, cases, mail, erase }) {
  const n =(list, test) => (list ? list.filter(test).length : '–');
  const figs = [
    ['owners', n(owners, o => ['Submitted', 'Resubmitted'].includes(o.current?.state)), 'Reviews waiting'],
    ['owners', n(owners, o => o.current?.calendar?.behind), 'Owners past their calendar window'],
    ...(SETTINGS['checkin.enabled'].value ? [['owners', n(owners, o => o.checkinAlert), 'Owners who missed two check-ins']] : []),
    [null, cases ? cases.length : '–', 'Owners stuck after a resubmission'], // listed just below
    ['emails', mail ? mail.counts.failed : '–', 'Emails that failed'],
    ['erasure', n(erase?.requests, r => ['Requested', 'Scheduled'].includes(r.status)), 'Erasure requests open'],
  ];
  return <div className="figures">{figs.map(([to, v, label]) => to == null
    ? <div key={label} className="fig"><b>{v}</b><span>{label}</span></div>
    : <a key={label} className="fig" href={hkHref(to)}><b>{v}</b><span>{label}</span></a>)}</div>;
}

// D4-2: one extra attempt per mission, with a written reason. The owner gets a new 7-day window and one more
// resubmission; the coach sees the reason.
function ExtraAttempt({ c, reload }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const act = useHkAct();
  const [busy, run] = useBusy();
  const go = e => { e.preventDefault(); run(() => act('grantExtraAttempt', { ownerId: c.ownerId, missionId: c.missionId, reason }, { ok: 'Granted an extra attempt', after: () => { setOpen(false); reload(); } })); };
  return (
    <>
      <button className="btn sm alt" onClick={() => setOpen(true)}>Grant an extra attempt</button>
      {open && (
        <Dialog title={`An extra attempt at Mission ${c.missionId.slice(1)}`} onClose={() => setOpen(false)}>
          <form onSubmit={go}>
            <p>{c.business} gets a new 7-day window and one more resubmission. This is once per mission. The owner and their coach are told, and the coach sees your reason.</p>
            <Field label="Reason" id="xa-r" wide><textarea id="xa-r" value={reason} onChange={e => setReason(e.target.value)} required minLength={3} /></Field>
            <button className="btn" disabled={busy}>{busy ? 'Granting…' : 'Grant an extra attempt'}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}

function Cohort({ c }) {
  return (
    <details className="item">
      <summary><span>{c.name}: starts <On d={c.startDate} />, {c.owners} {c.owners === 1 ? 'owner' : 'owners'}</span></summary>
      <p className="small mute">The calendar is a pace guide only. Dates never open or close a mission (P1, HK-7).</p>
      <div className="scroll"><table>
        <thead><tr><th>Mission</th><th>From</th><th>To</th><th>Checkpoint</th></tr></thead>
        <tbody>{(c.calendar || []).map(w => <tr key={w.mission}><td>Mission {w.mission.slice(1)}</td><td><On d={w.from} /></td><td><On d={w.to} /></td><td>{w.checkpoint === 1 ? 'Checkpoint 1' : ''}</td></tr>)}</tbody>
      </table></div>
    </details>
  );
}

function NewCohort({ reload }) {
  const [v, setV] = useState({ name: '', startDate: '' });
  const act = useHkAct();
  const [busy, run] = useBusy();
  const go = e => { e.preventDefault(); run(() => act('createCohort', v, { ok: 'Created the cohort', after: () => { setV({ name: '', startDate: '' }); reload(); } })); };
  return (
    <form className="formcard" onSubmit={go}>
      <h3>Create a cohort</h3>
      <div className="formgrid">
        <Field label="Name" id="co-n"><input id="co-n" type="text" value={v.name} onChange={e => setV(Object.assign({}, v, { name: e.target.value }))} required /></Field>
        <HkField label="Start date" id="co-d" help="The default 13-week calendar is set from it."><input id="co-d" type="date" value={v.startDate} onChange={e => setV(Object.assign({}, v, { startDate: e.target.value }))} required /></HkField>
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create the cohort'}</button>
    </form>
  );
}

/* ---------------- people ---------------- */
export function PeoplePage() {
  const people = useHk('people', {}), cohorts = useHk('cohorts', {});
  const [tab, setTab] = useState('owners');
  return (
    <>
      <Head title="People" sub="Enrol owners, add coaches, assign a coach and send invites." />
      <Tabs tabs={[['owners', 'Owners'], ['coaches', 'Coaches'], ['enrol', 'Enrol an owner'], ['coach', 'Add a coach']]} value={tab} onChange={setTab} />
      <Load q={people} what="the people">{p => (
        <Load q={cohorts} what="the cohorts">{cs => (
          tab === 'owners' ? <Owners p={p} cohorts={cs} reload={people.reload} />
            : tab === 'coaches' ? <Coaches p={p} />
              : tab === 'enrol' ? <Enrol p={p} cohorts={cs} done={() => { people.reload(); setTab('owners'); }} />
                : <AddCoach done={() => { people.reload(); setTab('coaches'); }} />
        )}</Load>
      )}</Load>
    </>
  );
}

// HK-5: what happened to an invite, in the toast after enrolling or adding a coach.
const invited = (done, r) => `${done} ${r.invite === 'sent' ? 'The invite is on its way.' : r.invite === 'held' ? 'The invite is held: see Emails.' : 'The invite was not sent: see Emails.'}`;

// The invite again: a new 7-day link, emailed (HK-5). The link is shown too, to pass on by hand if the email does not
// arrive or emails are held.
function LinkButton({ userId, name }) {
  const act = useHkAct();
  const [link, setLink] = useState(null);
  const [busy, run] = useBusy(); // each invite makes a new link and stops the last one, so one at a time
  return (
    <>
      <button className="btn sm quiet nowrap" disabled={busy} onClick={() => run(() => act('signInLink', { userId }, { ok: 'Sent the invite', after: setLink }))}>{busy ? 'Sending…' : 'Send the invite'}</button>
      {link && (
        <Dialog title={'Invite for ' + name} onClose={() => setLink(null)}>
          <p>{link.email === 'sent' ? `We emailed the invite to ${name}.` : link.email === 'held' ? 'Emails are held on this site, so nothing was sent. Send this link yourself.' : 'The email did not go (see Emails). Send this link yourself.'} It works once, for {link.days} days, and a new invite stops this link.</p>
          <p><input type="text" readOnly value={location.origin + '/' + link.path} onFocus={e => e.target.select()} aria-label="The invite link" /></p>
        </Dialog>
      )}
    </>
  );
}

function Owners({ p, cohorts, reload }) {
  const act = useHkAct();
  const [change, setChange] = useState(null); // { o, coach }: a coach picked in the list, waiting to be confirmed
  const [busy, run] = useBusy();
  const cohort = id => cohorts.find(c => c.id === id)?.name || '';
  if (!p.owners.length) return <Empty>No owners yet. Enrol one.</Empty>;
  return (
    <div className="scroll"><table className="stack-t">
      <thead><tr><th>Owner</th><th>Cohort</th><th>Coach</th><th /></tr></thead>
      <tbody>{p.owners.map(o => (
        <tr key={o.ownerId}>
          <td data-l="Owner"><a href={hkHref('owner/' + o.ownerId)}>{o.business}</a><div className="tiny mute">{o.name}, {o.email}</div></td>
          <td data-l="Cohort">{cohort(o.cohortId)}<div className="tiny mute">Enrolled <On d={o.enrolledAt} /></div></td>
          <td data-l="Coach"><select aria-label={'Coach for ' + o.business} value={o.coachId} onChange={e => setChange({ o, coach: p.coaches.find(c => c.userId === e.target.value) })}>
            {p.coaches.map(c => <option key={c.userId} value={c.userId}>{c.name}</option>)}</select></td>
          <td data-l=""><LinkButton userId={o.userId} name={o.name} /></td>
        </tr>
      ))}</tbody>
    </table>
    {change && (
      <Dialog title={`Make ${change.coach.name} the coach for ${change.o.business}?`} onClose={() => setChange(null)}>
        <p>From now on {change.coach.name} sees this owner's work and reviews it. The change is kept in the owner's history.</p>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn quiet" onClick={() => setChange(null)}>Keep the current coach</button>
          <button className="btn" disabled={busy} onClick={() => run(() => act('assignCoach', { ownerId: change.o.ownerId, coachId: change.coach.userId }, { ok: 'Assigned the coach', after: () => { setChange(null); reload(); } }))}>{busy ? 'Assigning…' : 'Assign the coach'}</button>
        </div>
      </Dialog>
    )}</div>
  );
}

function Coaches({ p }) {
  if (!p.coaches.length) return <Empty>No coaches yet. Add one.</Empty>;
  return (
    <ul className="ruled box">{p.coaches.map(c => <li key={c.userId}><span className="grow"><b>{c.name}</b><div className="tiny mute">{c.email}, {c.owners} {c.owners === 1 ? 'owner' : 'owners'}</div></span><LinkButton userId={c.userId} name={c.name} /></li>)}</ul>
  );
}

function Enrol({ p, cohorts, done }) {
  const [v, setV] = useState({ name: '', email: '', business: '', city: '', cohortId: cohorts[0]?.id || '', coachId: p.coaches[0]?.userId || '' });
  const act = useHkAct();
  const [busy, run] = useBusy();
  const set = k => e => setV(Object.assign({}, v, { [k]: e.target.value }));
  const go = e => { e.preventDefault(); run(() => act('enrolOwner', v, { ok: r => invited('Enrolled the owner. Mission 1 is open.', r), after: done })); };
  if (!cohorts.length || !p.coaches.length) return <Empty>Create a cohort and add a coach first.</Empty>;
  return (
    <form className="box" onSubmit={go}>
      <p className="help">One account per person: an email already in use (for example a Diamond member's) is used, not duplicated.</p>
      <div className="formgrid">
        <Field label="Owner's name" id="en-n"><input id="en-n" type="text" value={v.name} onChange={set('name')} required /></Field>
        <Field label="Email" id="en-e"><input id="en-e" type="email" value={v.email} onChange={set('email')} required /></Field>
        <Field label="Business" id="en-b"><input id="en-b" type="text" value={v.business} onChange={set('business')} required /></Field>
        <Field label="City" id="en-c"><input id="en-c" type="text" value={v.city} onChange={set('city')} /></Field>
        <Field label="Cohort" id="en-co"><select id="en-co" value={v.cohortId} onChange={set('cohortId')}>{cohorts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Coach" id="en-ch"><select id="en-ch" value={v.coachId} onChange={set('coachId')}>{p.coaches.map(c => <option key={c.userId} value={c.userId}>{c.name}</option>)}</select></Field>
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Enrolling…' : 'Enrol the owner'}</button>
    </form>
  );
}

function AddCoach({ done }) {
  const [v, setV] = useState({ name: '', email: '' });
  const act = useHkAct();
  const [busy, run] = useBusy();
  const go = e => { e.preventDefault(); run(() => act('addCoach', v, { ok: r => invited('Added the coach.', r), after: done })); };
  return (
    <form className="box" onSubmit={go}>
      <div className="formgrid">
        <Field label="Coach's name" id="ac-n"><input id="ac-n" type="text" value={v.name} onChange={e => setV(Object.assign({}, v, { name: e.target.value }))} required /></Field>
        <Field label="Email" id="ac-e"><input id="ac-e" type="email" value={v.email} onChange={e => setV(Object.assign({}, v, { email: e.target.value }))} required /></Field>
      </div>
      <button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add the coach'}</button>
    </form>
  );
}

/* ---------------- erasure (HK-42, HK-43, HK-66) ---------------- */
// HK-66: owners email to ask (their own button is switched off), so the admin starts an erasure here. It also clears
// the test people before the first cohort (HK-39). The list of cohorts due for erasure shows only while it is on.
const cohortsDue = () => SETTINGS['retention.cohorts'].value;
export function ErasurePage() {
  const q = useHk('erasures', {});
  const act = useHkAct();
  const [cancel, setCancel] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, run] = useBusy();
  const after = () => { setCancel(null); setReason(''); q.reload(); };
  return (
    <>
      <Head title="Erasure" sub="Erase an owner's data when they email to ask, or a test person before the first cohort. Erasure redacts every row: it keeps the dates, states and counts, and nothing the owner wrote. The owner is told 48 hours before." />
      <StartErasure after={() => q.reload()} />
      <Load q={q} what="the requests">{d => (
        <>
          <section className="sect" style={{ marginTop: 0 }}>
            <h2>Requests</h2>
            {d.requests.length ? (
              <div className="scroll"><table className="stack-t">
                <thead><tr><th>Owner</th><th>Status</th><th>Due by</th><th /></tr></thead>
                <tbody>{d.requests.map(r => (
                  <tr key={r.id}>
                    <td data-l="Owner">{r.business || 'Erased owner'}<div className="tiny mute">{r.source === 'retention' ? 'Retention' : r.source === 'admin' ? 'Started by the admin' : 'Asked'} {fmtWhen(r.requestedAt)}</div></td>
                    <td data-l="Status"><ErasureStatus s={r.status} />{r.status === 'Scheduled' && <div className="tiny mute">Erases {fmtWhen(r.eraseAt)}</div>}{r.erasedAt && <div className="tiny mute">{fmtWhen(r.erasedAt)}</div>}</td>
                    <td data-l="Due by"><On d={r.dueBy} /></td>
                    <td data-l="">{r.status === 'Requested' && <button className="btn sm" disabled={busy} onClick={() => run(() => act('scheduleErasure', { requestId: r.id }, { ok: 'Scheduled the erasure', after }))}>Schedule the erasure</button>}
                      {r.canEraseNow && <Confirm className="btn sm bad" disabled={busy} label="Erase now" title={`Erase ${r.business || 'this owner'}'s data now?`} yes="Erase now" no="Keep it for now"
                        onYes={() => act('eraseNow', { requestId: r.id }, { ok: 'Erased the owner\'s data', after })}>
                        <p>Everything the owner wrote in the Hackathon is removed for good, and they leave it. Dates, states and counts stay. This can't be undone.</p>
                      </Confirm>}
                      {['Requested', 'Scheduled'].includes(r.status) && !r.canEraseNow && <button className="btn sm quiet" onClick={() => setCancel(r)}>Cancel the erasure</button>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <Empty>No erasures yet. Each one shows here with the date it is due by.</Empty>}
          </section>
          {cohortsDue() && <section className="sect">
            <h2>Due for erasure</h2>
            {d.dueCohorts.length ? (
              <ul className="ruled box">{d.dueCohorts.map(c => <li key={c.cohortId}><span className="grow"><b>{c.name}</b><div className="tiny mute">Ended <On d={c.endedOn} />; due since <On d={c.dueSince} />. {c.owners} {c.owners === 1 ? 'owner' : 'owners'}.</div></span>
                <Confirm className="btn sm" disabled={busy} label="Erase cohort" title={`Erase ${c.name}?`} yes="Schedule the erasures" no="Not now"
                  onYes={() => act('eraseCohort', { cohortId: c.cohortId }, { ok: r => `Scheduled ${r.scheduled} erasures`, after })}>
                  <p>An erasure is scheduled for each of its {c.owners} {c.owners === 1 ? 'owner' : 'owners'}. Each is told 48 hours before, and each can be cancelled until then.</p>
                </Confirm></li>)}</ul>
            ) : <Empty>No cohort is due. A cohort is due 12 months after it ends.</Empty>}
          </section>}
          {cancel && (
            <Dialog title="Cancel the erasure" onClose={() => setCancel(null)}>
              <form onSubmit={e => { e.preventDefault(); run(() => act('cancelErasure', { requestId: cancel.id, reason }, { ok: 'Cancelled the erasure', after })); }}>
                <Field label="Why it is cancelled" id="ce-r" wide><textarea id="ce-r" value={reason} onChange={e => setReason(e.target.value)} required minLength={3} /></Field>
                <button className="btn" disabled={busy}>Cancel the erasure</button>
              </form>
            </Dialog>
          )}
        </>
      )}</Load>
    </>
  );
}

// The admin starts an erasure for one owner, with the reason. It is scheduled at once and can be cancelled until it runs.
function StartErasure({ after }) {
  const q = useHk('owners', {});
  const act = useHkAct();
  const [v, setV] = useState({ ownerId: '', note: '' });
  const [busy, run] = useBusy();
  const submit = e => { e.preventDefault(); run(() => act('scheduleErasure', v, { ok: 'Scheduled the erasure', after: () => { setV({ ownerId: '', note: '' }); after(); } })); };
  return (
    <section className="box" aria-labelledby="se-h" style={{ marginBottom: 16 }}>
      <h2 id="se-h">Erase an owner's data</h2>
      <Load q={q} what="the owners">{owners => (
        <form onSubmit={submit}>
          <div className="formgrid">
            <Field label="Owner" id="se-o"><select id="se-o" value={v.ownerId} onChange={e => setV(Object.assign({}, v, { ownerId: e.target.value }))} required>
              <option value="">Choose…</option>{owners.map(o => <option key={o.ownerId} value={o.ownerId}>{o.business}{o.cohort ? `, ${o.cohort}` : ''}</option>)}</select></Field>
            <Field label="Why (for the audit log)" id="se-n" wide><textarea id="se-n" value={v.note} onChange={e => setV(Object.assign({}, v, { note: e.target.value }))} required minLength={3} placeholder="The owner emailed to ask, or a test person before the first cohort" /></Field>
          </div>
          <button className="btn" disabled={busy}>{busy ? 'Scheduling…' : 'Schedule the erasure'}</button>
          <p className="help">The owner is emailed at once, and the erasure can run 48 hours later. You can cancel it until then.</p>
        </form>
      )}</Load>
    </section>
  );
}

/* ---------------- settings and audit ---------------- */
export function SettingsPage() {
  return (
    <>
      <Head title="Settings" sub="Every open decision the app depends on, with the default it uses until the client decides. They are changed in the code (settings.js), with the decisions register." />
      <div className="scroll"><table className="stack-t">
        <thead><tr><th>Setting</th><th>Value</th><th>Decision</th><th>Status</th></tr></thead>
        <tbody>{Object.entries(SETTINGS).map(([k, s]) => (
          <tr key={k}><td data-l="Setting"><code>{k}</code></td><td data-l="Value" className="small">{typeof s.value === 'object' ? (Array.isArray(s.value) && s.value.every(x => typeof x === 'string') ? s.value.join(', ') : `${s.value.length} entries`) : String(s.value)}</td>
            <td data-l="Decision">{s.decision}</td><td data-l="Status"><Pill t={s.status === 'Confirmed' ? 'good' : 'wait'}>{s.status}</Pill></td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

export function AuditPage() {
  const q = useHk('auditLog', {});
  const [tab, setTab] = useState('audit');
  return (
    <>
      <Head title="Audit" sub="What was done and refused, and every time someone opened an owner's content. Newest first." />
      <Tabs tabs={[['audit', 'Audit log'], ['views', 'View log']]} value={tab} onChange={setTab} />
      <Load q={q} what="the logs">{d => {
        const list = d[tab];
        return list.length ? (
          <div className="scroll"><table className="stack-t">
            <thead><tr><th>When</th><th>Who</th><th>{tab === 'audit' ? 'What' : 'Opened'}</th><th>Owner</th></tr></thead>
            <tbody>{list.map(x => <tr key={x.id}><td data-l="When" className="nowrap">{fmtWhen(x.at)}</td><td data-l="Who">{x.who}</td><td data-l="What">{tab === 'audit' ? <>{x.action}{x.detail ? <div className="tiny mute">{x.detail}</div> : null}</> : x.what}</td><td data-l="Owner">{x.business}</td></tr>)}</tbody>
          </table></div>
        ) : <Empty>{tab === 'audit' ? 'Nothing yet. Every action and refusal shows here, newest first.' : 'Nothing yet. Every time someone opens an owner’s content shows here.'}</Empty>;
      }}</Load>
    </>
  );
}

/* ---------------- emails (HK-5) ---------------- */
const MAIL_TONE = { sent: 'good', failed: 'bad', queued: 'wait', held: '' };
const MAIL_STATUS = { sent: 'Sent', failed: 'Failed', queued: 'Waiting', held: 'Held' };
export function EmailsPage() {
  const [status, setStatus] = useState('');
  const q = useHk('outbox', status ? { status } : {});
  const act = useHkAct();
  const [busy, run] = useBusy();
  return (
    <>
      <Head title="Emails" sub="Every email the Hackathon sends, newest first. Emails name only the mission; the coach's digest also names the owner." />
      <Load q={q} what="the emails">{d => (
        <>
          {d.held ? <p className="note"><span>No <code>RESEND_API_KEY</code> on this site, so every email is held: nothing leaves the app. Read invites here and pass their links on by hand.</span></p>
            : <p className="mute">Sent through Resend, up to {d.cap} a day. Today: {d.days[0].sent}.</p>}
          {d.warn && <p className="note bad"><span>A day in the last week passed {d.warnAt} emails, close to the daily cap of {d.cap}. Upgrade the Resend plan or switch the provider (HK-5) before emails start to wait a day.</span></p>}
          <div style={{ margin: '16px 0' }}>
            <Tabs tabs={[['', 'All'], ['failed', 'Failed', d.counts.failed], ['queued', 'Waiting', d.counts.queued], ['sent', 'Sent'], ['held', 'Held']]} value={status} onChange={setStatus} />
          </div>
          {d.rows.length ? (
            <div className="scroll"><table className="stack-t">
              <thead><tr><th>When</th><th>To</th><th>Email</th><th>Status</th><th /></tr></thead>
              <tbody>{d.rows.map(r => (
                <tr key={r.id}>
                  <td data-l="When" className="nowrap">{fmtWhen(r.createdAt)}</td>
                  <td data-l="To">{r.to}</td>
                  <td data-l="Email"><details><summary>{r.subject}</summary><pre className="small" style={{ whiteSpace: 'pre-wrap' }}>{r.body}</pre></details></td>
                  <td data-l="Status"><Pill t={MAIL_TONE[r.status]}>{MAIL_STATUS[r.status]}</Pill>
                    {r.status === 'failed' && <div className="tiny mute">{plural(r.attempts, 'attempt')}: {r.lastError}</div>}
                    {r.status === 'queued' && <div className="tiny mute">Today's cap is reached. It goes tomorrow.</div>}</td>
                  <td data-l="">{r.status === 'failed' && <button className="btn sm" disabled={busy} onClick={() => run(() => act('sendAgain', { id: r.id }, { ok: x => (x.status === 'sent' ? 'Sent' : x.status === 'queued' ? 'Waiting: today\'s cap is reached' : 'Failed again: ' + x.lastError), after: q.reload }))}>Send again</button>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <Empty>No emails{status ? ' with this status' : ' yet'}.</Empty>}
        </>
      )}</Load>
    </>
  );
}

/* ---------------- the pilot's measures ---------------- */
const days = n => (n == null ? 'none yet' : n === 1 ? '1 day' : n + ' days');
const pctOf = n => (n == null ? '–' : n + '%');
export function PilotPage() {
  const cohorts = useHk('cohorts', {});
  const [cohortId, setCohort] = useState('');
  const q = useHk('pilotMeasures', cohortId ? { cohortId } : {});
  return (
    <>
      <Head title="Pilot" sub="How the pilot is going, from states, dates and counts. Nothing the owners wrote." />
      <Load q={cohorts} what="the cohorts">{cs => (
        <div className="row" style={{ marginBottom: 16 }}>
          <Field label="Cohort" id="pi-c"><select id="pi-c" value={cohortId} onChange={e => setCohort(e.target.value)}><option value="">Every cohort</option>{cs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        </div>
      )}</Load>
      <Load q={q} what="the measures">{p => (
        <div className="stack">
          <div className="g2">
            <section className="box">
              <h2>Reviews</h2>
              <p>{plural(p.review.decided, 'coach record')} saved. Median from a submission to its coach record: <b>{days(p.review.medianDays)}</b>. Waiting now: {p.review.waiting}.</p>
              <p className="small">Standby weeks used: <b>{p.standby.used}</b>{p.standby.byMission.length ? ` (${p.standby.byMission.map(x => `Mission ${x.missionId.slice(1)}: ${x.count}`).join(', ')})` : ''}. Extra attempts granted: <b>{p.extraAttempts.granted}</b>{p.extraAttempts.byMission.length ? ` (${p.extraAttempts.byMission.map(x => `Mission ${x.missionId.slice(1)}: ${x.count}`).join(', ')})` : ''}.</p>
            </section>
            <section className="box">
              <h2>Emails this week</h2>
              <p>Since <On d={p.emails.since} />: {p.emails.sent} sent, {p.emails.failed} failed, {p.emails.held} held{p.emails.queued ? `, ${p.emails.queued} waiting` : ''}. <a href={hkHref('emails')}>Open the emails</a></p>
            </section>
          </div>
          <section className="box">
            <h2>Missions confirmed per owner</h2>
            {p.confirmed.length ? <ul className="ruled tight">{p.confirmed.map(o => <li key={o.ownerId}><span className="grow"><a href={hkHref('owner/' + o.ownerId)}>{o.business}</a></span><span className="num">{o.confirmed}</span></li>)}</ul> : <Empty>No owners yet.</Empty>}
          </section>
          <section className="box">
            <h2>Resubmissions, per mission and per check</h2>
            <p className="small mute">The share of reviews that asked for a resubmission, and that marked each check “Needs fixing” or “Flag”, cohort-wide.</p>
            {p.reviews.map(r => (
              <details key={r.missionId} className="item">
                <summary>Mission {r.no}, {r.name}: {r.reviews ? `${plural(r.reviews, 'review')}, ${pctOf(r.rate)} asked for a resubmission` : 'no reviews yet'}</summary>
                <div className="scroll"><table className="stack-t">
                  <thead><tr><th>Check</th><th className="r">Needs fixing</th><th className="r">Flag</th><th className="r">Share</th></tr></thead>
                  <tbody>{r.checks.map(c => <tr key={c.name}><td data-l="Check">{c.label}</td><td data-l="Needs fixing" className="r num">{c.fix}</td><td data-l="Flag" className="r num">{c.flag}</td><td data-l="Share" className="r num">{pctOf(c.rate)}</td></tr>)}</tbody>
                </table></div>
              </details>
            ))}
          </section>
          <section className="box">
            <h2>Flags per record</h2>
            <p className="small mute">Open flags on each record when it was submitted, on average.</p>
            {p.flags.length ? <ul className="ruled tight">{p.flags.map(f => <li key={f.recordId}><span className="grow">{f.recordId} {f.title}<div className="tiny mute">{plural(f.submitted, 'submission')}</div></span><span className="num">{f.perRecord}</span></li>)}</ul> : <Empty>Nothing submitted yet.</Empty>}
          </section>
          <section className="box">
            <h2>Where the app stopped people</h2>
            <p className="small mute">Each time the app refused what someone tried, by rule and record. Tries count every attempt, repeats included. Nothing anyone wrote is kept.</p>
            {p.stops.length ? (
              <div className="scroll"><table className="stack-t">
                <thead><tr><th>What they tried</th><th>Rule</th><th className="r">Tries</th><th className="r">People</th><th>Last</th></tr></thead>
                <tbody>{p.stops.map((s, i) => (
                  <tr key={i}>
                    <td data-l="What they tried">{s.what}{s.missionId && !s.recordId ? `, Mission ${s.missionId.slice(1)}` : ''}{s.title ? <div className="tiny mute">{s.recordId} {s.title}{s.fields.length ? `: ${s.fields.join(', ')}` : ''}</div> : null}</td>
                    <td data-l="Rule">{s.rules.length ? s.rules.map(r => <div key={r.id}><b>{r.id}</b>{r.text ? <span className="tiny mute"> {r.text}</span> : null}</div>) : <span className="mute">{s.code === 'input' ? 'An entry it could not take' : '–'}</span>}</td>
                    <td data-l="Tries" className="r num">{s.tries}</td>
                    <td data-l="People" className="r num">{s.people}</td>
                    <td data-l="Last" className="nowrap">{fmtWhen(s.lastAt)}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <Empty>The app has not stopped anyone yet.</Empty>}
          </section>
          <section className="box">
            <h2>What was missing at submission</h2>
            <p className="small mute">From refused submissions: each record and field that was not complete yet.</p>
            {p.missing.length ? <ul className="ruled tight">{p.missing.map((m, i) => <li key={i}><span className="grow">{m.recordId} {m.title}{m.field ? `: ${m.field}` : ''}<div className="tiny mute">{m.rule ? m.rule + ', ' : ''}{plural(m.people, 'person', 'people')}</div></span><span className="num">{m.tries}</span></li>)}</ul> : <Empty>No submission has been refused yet.</Empty>}
          </section>
          {SETTINGS['checkin.enabled'].value && <section className="box">
            <h2>Owner-only fires and overrides, from the weekly check-ins</h2>
            {p.checkins.length ? (
              <div className="scroll"><table className="stack-t">
                <thead><tr><th>Week from</th><th className="r">Check-ins</th><th className="r">Fires each</th><th className="r">Overrides each</th></tr></thead>
                <tbody>{p.checkins.map(w => <tr key={w.weekStart}><td data-l="Week from"><On d={w.weekStart} /></td><td data-l="Check-ins" className="r num">{w.checkins}</td><td data-l="Fires each" className="r num">{w.firesEach}</td><td data-l="Overrides each" className="r num">{w.overridesEach}</td></tr>)}</tbody>
              </table></div>
            ) : <Empty>No check-ins yet.</Empty>}
          </section>}
        </div>
      )}</Load>
    </>
  );
}
