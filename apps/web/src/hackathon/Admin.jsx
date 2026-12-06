// The administrator's screens (D5-4: statuses and counts; content only through a logged view): cohorts and their
// calendar, people (enrol owners, add coaches, assign, sign-in links), owners stuck after a resubmission (D4-2), the
// settings with their decision IDs, the audit and view logs, and erasure (HK-42, HK-43).
import { useState } from 'react';
import { SETTINGS } from '@diamond/hackathon/config/settings.js';
import { useHk, useHkAct } from '../lib/hooks.js';
import { fmtWhen } from '../lib/format.js';
import { Head, Load, Field, Pill, Empty, Dialog, Tabs, useBusy } from '../components/ui.jsx';
import { hkHref, On, HkField } from './parts.jsx';
import { ErasureStatus } from './Privacy.jsx';

/* ---------------- overview: cohorts and stuck owners ---------------- */
export function AdminHome() {
  const cohorts = useHk('cohorts', {}), cases = useHk('resubmissionCases', {});
  return (
    <>
      <Head title="Overview" sub="Cohorts, their calendar, and the owners whose mission cannot move on in the app." />
      <section className="sect" style={{ marginTop: 0 }}>
        <h2>Owners to talk to</h2>
        <Load q={cases} what="the cases">{list => list.length ? (
          <ul className="ruled box">{list.map(c => <li key={c.ownerId + c.missionId}><span className="grow"><a href={hkHref('owner/' + c.ownerId)}>{c.business}</a>, Mission {c.missionId.slice(1)}
            {c.extraAttempt && <div className="tiny mute">Extra attempt used: {c.extraAttempt.reason}</div>}</span>
            <Pill t="bad">{c.rule === 'R4' ? 'A fix remains after the one resubmission' : 'The resubmission window closed'}</Pill>
            {!c.extraAttempt && <ExtraAttempt c={c} reload={cases.reload} />}</li>)}</ul>
        ) : <Empty>No owner is stuck after a resubmission.</Empty>}</Load>
      </section>
      <section className="sect">
        <h2>Cohorts</h2>
        <Load q={cohorts} what="the cohorts">{list => <div className="stack">{list.map(c => <Cohort key={c.id} c={c} />)}<NewCohort reload={cohorts.reload} /></div>}</Load>
      </section>
    </>
  );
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
      <summary>{c.name}: starts <On d={c.startDate} />, {c.owners} {c.owners === 1 ? 'owner' : 'owners'}</summary>
      <p className="small mute">The calendar is a pace guide only. Dates never open or close a mission (P1, HK-7).</p>
      <div className="scroll"><table>
        <thead><tr><th>Mission</th><th>From</th><th>To</th><th>Checkpoint</th></tr></thead>
        <tbody>{(c.calendar || []).map(w => <tr key={w.mission}><td>Mission {w.mission.slice(1)}</td><td><On d={w.from} /></td><td><On d={w.to} /></td><td>{w.checkpoint ? 'Checkpoint ' + w.checkpoint : ''}</td></tr>)}</tbody>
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
      <Head title="People" sub="Enrol owners, add coaches, assign a coach and make sign-in links." />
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

function LinkButton({ userId, name }) {
  const act = useHkAct();
  const [link, setLink] = useState(null);
  return (
    <>
      <button className="btn sm quiet" onClick={() => act('signInLink', { userId }, { ok: 'Made a sign-in link', after: setLink })}>Make a sign-in link</button>
      {link && (
        <Dialog title={'Sign-in link for ' + name} onClose={() => setLink(null)}>
          <p>Send this link to {name} yourself; from Phase 6b the app emails it. It works once, for {link.days} days, and a new link stops this one.</p>
          <p><input type="text" readOnly value={location.origin + '/' + link.path} onFocus={e => e.target.select()} aria-label="The sign-in link" /></p>
        </Dialog>
      )}
    </>
  );
}

function Owners({ p, cohorts, reload }) {
  const act = useHkAct();
  const cohort = id => cohorts.find(c => c.id === id)?.name || '';
  if (!p.owners.length) return <Empty>No owners yet. Enrol one.</Empty>;
  return (
    <div className="scroll"><table className="stack-t">
      <thead><tr><th>Owner</th><th>Cohort</th><th>Coach</th><th /></tr></thead>
      <tbody>{p.owners.map(o => (
        <tr key={o.ownerId}>
          <td data-l="Owner"><a href={hkHref('owner/' + o.ownerId)}>{o.business}</a><div className="tiny mute">{o.name}, {o.email}</div></td>
          <td data-l="Cohort">{cohort(o.cohortId)}<div className="tiny mute">Enrolled <On d={o.enrolledAt} /></div></td>
          <td data-l="Coach"><select aria-label={'Coach for ' + o.business} value={o.coachId} onChange={e => act('assignCoach', { ownerId: o.ownerId, coachId: e.target.value }, { ok: 'Assigned the coach', after: reload })}>
            {p.coaches.map(c => <option key={c.userId} value={c.userId}>{c.name}</option>)}</select></td>
          <td data-l=""><LinkButton userId={o.userId} name={o.name} /></td>
        </tr>
      ))}</tbody>
    </table></div>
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
  const go = e => { e.preventDefault(); run(() => act('enrolOwner', v, { ok: 'Enrolled the owner. Mission 1 is open.', after: done })); };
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
  const go = e => { e.preventDefault(); run(() => act('addCoach', v, { ok: 'Added the coach', after: done })); };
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

/* ---------------- erasure (HK-42, HK-43) ---------------- */
export function ErasurePage() {
  const q = useHk('erasures', {});
  const act = useHkAct();
  const [cancel, setCancel] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, run] = useBusy();
  const after = () => { setCancel(null); setReason(''); q.reload(); };
  return (
    <>
      <Head title="Erasure" sub="Owners who asked to erase their data, and cohorts 12 months after they ended. Erasure redacts every row: it keeps the dates, states and counts, and nothing the owner wrote. The owner is told 48 hours before." />
      <Load q={q} what="the requests">{d => (
        <>
          <section className="sect" style={{ marginTop: 0 }}>
            <h2>Requests</h2>
            {d.requests.length ? (
              <div className="scroll"><table className="stack-t">
                <thead><tr><th>Owner</th><th>Status</th><th>Due by</th><th /></tr></thead>
                <tbody>{d.requests.map(r => (
                  <tr key={r.id}>
                    <td data-l="Owner">{r.business || 'Erased owner'}<div className="tiny mute">{r.source === 'retention' ? 'Retention' : 'Asked'} {fmtWhen(r.requestedAt)}</div></td>
                    <td data-l="Status"><ErasureStatus s={r.status} />{r.status === 'Scheduled' && <div className="tiny mute">Erases {fmtWhen(r.eraseAt)}</div>}{r.erasedAt && <div className="tiny mute">{fmtWhen(r.erasedAt)}</div>}</td>
                    <td data-l="Due by"><On d={r.dueBy} /></td>
                    <td data-l="">{r.status === 'Requested' && <button className="btn sm" disabled={busy} onClick={() => run(() => act('scheduleErasure', { requestId: r.id }, { ok: 'Scheduled the erasure', after }))}>Schedule the erasure</button>}
                      {r.canEraseNow && <button className="btn sm bad" disabled={busy} onClick={() => run(() => act('eraseNow', { requestId: r.id }, { ok: 'Erased the owner\'s data', after }))}>Erase now</button>}
                      {['Requested', 'Scheduled'].includes(r.status) && !r.canEraseNow && <button className="btn sm quiet" onClick={() => setCancel(r)}>Cancel the erasure</button>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <Empty>No one has asked to erase their data.</Empty>}
          </section>
          <section className="sect">
            <h2>Due for erasure</h2>
            {d.dueCohorts.length ? (
              <ul className="ruled box">{d.dueCohorts.map(c => <li key={c.cohortId}><span className="grow"><b>{c.name}</b><div className="tiny mute">Ended <On d={c.endedOn} />; due since <On d={c.dueSince} />. {c.owners} {c.owners === 1 ? 'owner' : 'owners'}.</div></span>
                <button className="btn sm" disabled={busy} onClick={() => run(() => act('eraseCohort', { cohortId: c.cohortId }, { ok: r => `Scheduled ${r.scheduled} erasures`, after }))}>Erase cohort</button></li>)}</ul>
            ) : <Empty>No cohort is due. A cohort is due 12 months after it ends.</Empty>}
          </section>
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
        ) : <Empty>Nothing yet.</Empty>;
      }}</Load>
    </>
  );
}
