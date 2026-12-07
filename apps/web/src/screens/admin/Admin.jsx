// Admin (Component 6): sees everything with an audit trail, but cannot set a status, add a review or delete.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, fmtWhen, plural } from '../../lib/format.js';
import { Head, Load, Pill, Tabs, Empty, useBusy, Dialog, Field, KV, Choices } from '../../components/ui.jsx';
import { NextStep } from '../../components/steady.jsx';
import { openStoredFile } from '../../components/items.jsx';
import { useToast } from '../../lib/hooks.js';
import { ReasonDialog } from '../Npr.jsx';

// The one thing waiting for the admin: a Falsified finding to decide, then CA statements to attach, then overdue ones.
function adminStep(d) {
  if (d.falsified) return { title: `${plural(d.falsified, 'Falsified finding')} for you`, why: 'Decide about the NPR chain, then close the case.', main: { label: 'Open integrity cases', href: '#/integrity' } };
  if (d.holding) return { title: `${plural(d.holding, 'unmatched CA statement')} to attach`, why: 'Its code did not match an open reading. Check with the member, then attach it to the right reading.', main: { label: 'Open CA statements', href: '#/holding' } };
  if (d.overdue) return { title: `${plural(d.overdue, 'CA statement')} overdue`, why: 'Readings whose CA statement is past its due date. Their coaches have an alert too.', main: { label: 'Open CA statements', href: '#/holding' } };
  return { title: 'Nothing is waiting', why: 'Unmatched CA statements and Falsified findings show here when they need you.' };
}

export function AdminHome() {
  const q = useCall('adminHome', {});
  const act = useAct();
  const [busy, run] = useBusy();
  return (
    <Load q={q} what="the overview">{d => (
      <div className="home">
        <header className="home-head"><h1>Community administration</h1><p className="sub">Enrolment, assignments, CA statements, integrity cases and the rule settings.</p></header>
          <NextStep {...adminStep(d)} />
          <div className="figures">
            <a className="fig" href="#/people"><b>{d.active}<small> of {d.members}</small></b><span>Members active</span><em>of those enrolled</em></a>
            <a className="fig" href="#/holding"><b className={d.holding ? 'ink-bad' : undefined}>{d.holding}</b><span>Unmatched CA statements</span><em>{d.overdue} CA statements overdue</em></a>
            <a className="fig" href="#/integrity"><b className={d.falsified ? 'ink-bad' : undefined}>{d.falsified}</b><span>Falsified findings for you</span><em>Decide about the NPR chain</em></a>
          </div>
          <section className="box">
            <h2>Witness Leader</h2>
            <p className="small mute">A completed chain: baseline plus three credited improvements, three Cycle Closed seals, no skipped renewal.</p>
            {d.eligible.length ? (
              <ul className="ruled tight">
                {d.eligible.map(e => (
                  <li key={e.chainId}>
                    <span className="grow"><strong>{e.name}</strong><div className="small mute">{e.cycles} Cycle Closed seals, {e.consecutive ? 'consecutive years' : 'a renewal was skipped'}</div></span>
                    <button className="btn sm" disabled={busy || !e.ok} onClick={() => run(async () => { if (await act('issueWitnessLeader', { chainId: e.chainId }, { ok: 'Certificate issued.' })) q.reload(); })}>Issue certificate</button>
                  </li>
                ))}
              </ul>
            ) : <Empty>No completed chain is waiting for a certificate. A member shows here once their NPR chain is complete.</Empty>}
          </section>
      </div>
    )}</Load>
  );
}

export function People() {
  const q = useCall('people', {});
  const act = useAct();
  const [busy, run] = useBusy();
  const [dlg, setDlg] = useState(null);
  const [link, setLink] = useState(null);
  const [all, setAll] = useState(false); // HK-37: accounts with no Diamond role (Hackathon-only people) only on request
  const toast = useToast();
  const makeLink = (userId, name) => run(async () => {
    const r = await act('passwordLink', { userId }, { ok: 'Link made.' });
    if (r) setLink({ name, days: r.days, url: location.origin + location.pathname + r.path });
  });
  const copy = () => navigator.clipboard.writeText(link.url).then(() => toast('Copied.'), () => toast('Select the link and copy it.', true));
  return (
    <>
      <Head title="People">
        <button className="btn" onClick={() => setDlg({ kind: 'enrol' })}>Enrol a member</button>
        <button className="btn alt" onClick={() => setDlg({ kind: 'staff' })}>Add staff</button>
        <button className="btn quiet" onClick={() => setDlg({ kind: 'cohort' })}>New cohort</button>
      </Head>
      <Load q={q} what="people">{d => (
        <>
          <div className="scroll">
            <table className="stack-t">
              <thead><tr><th>Member</th><th>Year</th><th>Coach and partner</th><th>Board</th><th>Chain</th><th /></tr></thead>
              <tbody>
                {d.members.map(m => (
                  <tr key={m.id}>
                    <td data-l="Member" className="col-name"><a href={'#/member/' + m.id} className="strong">{m.name}</a><div className="tiny mute">{m.business}{m.city ? ', ' + m.city : ''}</div></td>
                    <td data-l="Year" className="small">{m.label}{m.status !== 'Active' ? <div><Pill t="gone">{m.status}</Pill></div> : null}</td>
                    <td data-l="Coach and partner" className="small">{m.coach}<div className="mute">{m.partner}</div></td>
                    <td data-l="Board" className="small">{m.consent === 'Yes' ? 'Named' : 'Member ' + m.displayNo}</td>
                    <td data-l="Chain"><a href={'#/npr/' + m.id}><Pill>{m.chain || 'None'}</Pill></a></td>
                    <td>{m.status === 'Active' && m.engStatus === 'Active' && (
                      <select aria-label={'Action for ' + m.name} value="" onChange={e => (e.target.value === 'link' ? makeLink(m.userId, m.name) : setDlg({ kind: e.target.value, m }))} style={{ width: 'auto', minHeight: 36 }}>
                        <option value="">Actions…</option><option value="link">Make sign-in link</option><option value="reassign">Reassign</option>{m.year < 3 && <option value="renew">Renew for next year</option>}<option value="notRenewed">Record not renewed</option>
                      </select>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="head sect"><h2 className="grow" style={{ margin: 0 }}>{all ? 'All accounts' : 'Staff'}</h2><label className="check"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /><span>Show all accounts</span></label></div>
          <ul className="ruled">{d.users.filter(u => (all ? true : u.role && u.role !== 'member')).map(u => <li key={u.id}><span className="grow">{u.name}<div className="tiny mute">{u.email}</div></span><Pill>{u.role === 'partner' ? 'Cluster partner' : u.role === 'coach' ? 'Coach' : u.role === 'member' ? 'Member' : u.role === 'admin' ? 'Admin' : 'No Diamond role'}</Pill>{u.active && u.role && <button className="btn sm quiet" disabled={busy} onClick={() => makeLink(u.id, u.name)}>Make sign-in link</button>}</li>)}</ul>
          <h2 className="sect">Cohorts</h2>
          <ul className="ruled">{d.cohorts.map(c => <li key={c.id}><span className="grow">{c.name}</span><span className="small mute">Intake {c.intakeYear}{c.pilot ? ', pilot' : ''}</span></li>)}</ul>
          {dlg && <PeopleDialog dlg={dlg} d={d} busy={busy} onClose={() => setDlg(null)} submit={(fn, args, ok) => run(async () => { if (await act(fn, args, { ok })) { setDlg(null); q.reload(); } })} />}
          {link && (
            <Dialog title={'Sign-in link for ' + link.name} onClose={() => setLink(null)}>
              <p>Send this link to {link.name}. They open it to choose a password. It works once, for {link.days} days, and making a new link stops this one.</p>
              <input type="text" readOnly value={link.url} onFocus={e => e.target.select()} aria-label="Sign-in link" />
              <div className="row" style={{ marginTop: 12 }}><button className="btn" onClick={copy}>Copy link</button><button className="btn quiet" onClick={() => setLink(null)}>Close</button></div>
            </Dialog>
          )}
        </>
      )}</Load>
    </>
  );
}

function PeopleDialog({ dlg, d, busy, onClose, submit }) {
  const [v, setV] = useState(() => ({ cohortId: (d.cohorts[d.cohorts.length - 1] || {}).id || '', coachId: dlg.m ? dlg.m.coachId : (d.coaches[0] || {}).id, partnerId: dlg.m ? dlg.m.partnerId : (d.partners[0] || {}).id, role: 'coach', intakeYear: new Date().getFullYear(), startDate: new Date().toISOString().slice(0, 10) }));
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const inp = (k, l, type = 'text', extra = {}) => <Field label={l} id={'p' + k}><input id={'p' + k} type={type} value={v[k] || ''} onChange={e => set(k, e.target.value)} {...extra} /></Field>;
  const sel = (k, l, opts) => <Field label={l} id={'p' + k}><select id={'p' + k} value={v[k] || ''} onChange={e => set(k, e.target.value)} required><option value="">Choose…</option>{opts.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>;
  const m = dlg.m;
  const forms = {
    enrol: ['Enrol a member', () => submit('enrol', v, r => 'Enrolled. Baseline is FY ' + r.baselineFy + '.' + (r.warning ? ' ' + r.warning : '')), <>
      <div className="formgrid">{inp('name', 'Name', 'text', { required: true })}{inp('email', 'Email (their sign-in)', 'email', { required: true })}{inp('business', 'Business')}{inp('city', 'City')}
        {sel('cohortId', 'Cohort', d.cohorts)}{inp('startDate', 'Start date', 'date', { required: true })}{sel('coachId', 'Coach', d.coaches)}{sel('partnerId', 'Cluster partner', d.partners)}</div>
      <p className="help">The programme year starts on this date. The NPR baseline is the last completed financial year; its CA statement is due by the end of month 3.</p></>],
    staff: ['Add staff', () => submit('addStaff', v, 'Added.'), <div className="formgrid">{inp('name', 'Name', 'text', { required: true })}{inp('email', 'Email (their sign-in)', 'email', { required: true })}
      <Field label="Role" id="prole"><select id="prole" value={v.role} onChange={e => set('role', e.target.value)}><option value="coach">Coach</option><option value="partner">Cluster partner</option><option value="admin">Admin</option></select></Field></div>],
    cohort: ['New cohort', () => submit('createCohort', v, 'Cohort created.'), <div className="formgrid">{inp('name', 'Name', 'text', { required: true })}{inp('intakeYear', 'Intake year', 'number', { required: true })}
      <div className="field wide"><label className="check"><input type="checkbox" checked={!!v.pilot} onChange={e => set('pilot', e.target.checked)} /><span>Pilot cohort</span></label></div></div>],
    reassign: ['Reassign ' + (m && m.name), () => submit('reassign', Object.assign({ memberId: m.id }, v), 'Reassigned. Recorded in the assignment log.'), <div className="formgrid">{sel('coachId', 'Coach', d.coaches)}{sel('partnerId', 'Cluster partner', d.partners)}<div className="wide">{inp('reason', 'Reason', 'text', { required: true })}</div></div>],
    renew: ['Renew ' + (m && m.name), () => submit('renew', { memberId: m.id, startDate: v.renewDate }, r => 'Renewed.' + (r.carried.length ? ' Carried over: ' + r.carried.join(', ') + '.' : '')), <>
      <p>This closes {m && m.label} and opens the next year with six gates. Gates not yet certified carry into the new year with their original dates.</p>
      {inp('renewDate', 'Next year starts (leave empty for 12 months after this year’s start)', 'date')}</>],
    notRenewed: ['Record not renewed: ' + (m && m.name), () => submit('notRenewed', { memberId: m.id, reason: v.reason }, 'Recorded.'), <>
      <p>This closes the year, marks the member as left and ends a running NPR chain. Nothing is deleted.</p>{inp('reason', 'Reason', 'text', { required: true })}</>]
  };
  const [title, go, body] = forms[dlg.kind];
  return (
    <Dialog title={title} onClose={onClose} wide>
      <form onSubmit={e => { e.preventDefault(); go(); }}>{body}<div className="row" style={{ marginTop: 12 }}><button className="btn" disabled={busy}>Confirm</button><button type="button" className="btn quiet" onClick={onClose}>Cancel</button></div></form>
    </Dialog>
  );
}

export function Holding() {
  const q = useCall('holdingList', {});
  const act = useAct();
  const toast = useToast();
  const [busy, run] = useBusy();
  const [attach, setAttach] = useState({});
  return (
    <>
      <Head title="CA statements" sub="Statements whose code did not match an open reading are kept here. Check with the member, then attach each to the right reading." />
      <Load q={q} what="the holding list">{d => (
        <div className="stack">
          <section>
            <h2>Unmatched statements</h2>
            {d.statements.length ? (
              <ul className="ruled box">
                {d.statements.map(s => (
                  <li key={s.id}>
                    <div className="grow"><strong>Code entered: {s.codeEntered || '(none)'}</strong><div className="small mute">{s.caName || 'CA'}, ICAI {s.membershipNo}. {s.basis}, dated {fmtDate(s.statementDate)}. Received {fmtWhen(s.receivedAt)}.</div></div>
                    <button className="btn sm quiet" onClick={() => openStoredFile('openHoldingFile', { statementId: s.id }, toast)}>Open</button>
                    <select aria-label="Attach to reading" value={attach[s.id] || ''} onChange={e => setAttach(Object.assign({}, attach, { [s.id]: e.target.value }))} style={{ width: 'auto', minHeight: 36 }}>
                      <option value="">Attach to…</option>{d.readings.map(r => <option key={r.id} value={r.id}>{r.member}, FY {r.fy}</option>)}
                    </select>
                    <button className="btn sm" disabled={busy || !attach[s.id]} onClick={() => run(async () => { if (await act('attachStatement', { statementId: s.id, readingId: attach[s.id] }, { ok: 'Attached.' })) q.reload(); })}>Attach</button>
                  </li>
                ))}
              </ul>
            ) : <Empty>No unmatched statements. A statement whose code matches no open reading shows here.</Empty>}
          </section>
          <section>
            <h2>Readings waiting for a CA statement</h2>
            {d.readings.length ? (
              <table className="stack-t">
                <thead><tr><th>Member</th><th>Reading</th><th>Code</th><th>Due</th></tr></thead>
                <tbody>{d.readings.map(r => <tr key={r.id}><td data-l="Member"><a href={'#/npr/' + r.memberId}>{r.member}</a></td><td data-l="Reading">FY {r.fy}, {r.role}</td><td data-l="Code" className="num">{r.code || '–'}</td><td data-l="Due">{r.overdue ? <Pill t="bad">Overdue since {fmtDate(r.due)}</Pill> : fmtDate(r.due)}</td></tr>)}</tbody>
              </table>
            ) : <Empty>No reading is waiting for a CA statement.</Empty>}
          </section>
        </div>
      )}</Load>
    </>
  );
}

export function IntegrityCases() {
  const q = useCall('integrityCases', {});
  const act = useAct();
  const [busy, run] = useBusy();
  const [dlg, setDlg] = useState(null);
  return (
    <>
      <Head title="Integrity cases" sub="Every concern, open or settled. A Falsified finding comes to you to decide what happens to the NPR chain." />
      <Load q={q} what="cases">{list => list.length ? (
        <ul className="ruled box">
          {list.map(c => (
            <li key={c.id}>
              <div className="grow"><strong><a href={'#/member/' + c.memberId}>{c.member}</a></strong>: {c.reason}<div className="small mute">Raised {fmtWhen(c.at)}</div></div>
              <Pill>{c.status}</Pill>
              {c.status === 'Falsified (pending Admin)' && <>
                <a className="btn sm alt" href={'#/npr/' + c.memberId}>NPR chain</a>
                <button className="btn sm quiet" onClick={() => setDlg(c)}>Close the case</button>
              </>}
            </li>
          ))}
        </ul>
      ) : <Empty>No integrity cases. A concern a coach raises shows here, open or settled.</Empty>}</Load>
      {dlg && <ReasonDialog title="Close the case as Falsified" label="Your decision and what follows" help="Points on the lineage stay withdrawn. End the NPR chain from the member’s NPR page if the finding touches the figures." busy={busy} onClose={() => setDlg(null)}
        onSubmit={note => run(async () => { if (await act('settleConcern', { id: dlg.id, outcome: 'Falsified', note }, { ok: 'Closed.' })) { setDlg(null); q.reload(); } })} />}
    </>
  );
}

export function Settings({ demoClock }) {
  const q = useCall('settings', {});
  const act = useAct();
  const [busy, run] = useBusy();
  const [reason, setReason] = useState('');
  const [cap, setCap] = useState('');
  const [abs, setAbs] = useState(null);
  const [days, setDays] = useState('');
  return (
    <>
      <Head title="Settings" sub="Only a few settings can change mid-cohort. Everything else is the locked rule set; change the Specification first." />
      <Load q={q} what="settings">{s => {
        const list = abs || s.absences.map(a => Object.assign({}, a, { keywords: (a.keywords || []).join(', ') }));
        return (
          <div className="stack">
            <section className="box">
              <h2>Pilot settings</h2>
              <div className="field"><label className="f" htmlFor="rs">Reason for the change log</label><input id="rs" type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="Required for any change" /></div>
              <div className="row between" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
                <span className="grow"><strong>Blind call before gate checklists</strong><div className="small mute">Coaches record their own call before they see the system’s.</div></span>
                <Choices name="bc" value={s.blindCall ? 'On' : 'Off'} options={['On', 'Off']} onChange={x => run(async () => { if (await act('setSetting', { key: 'blindCall', value: x === 'On', reason }, { ok: 'Saved.' })) q.reload(); })} />
              </div>
              <form className="row between" style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginTop: 12 }} onSubmit={e => { e.preventDefault(); run(async () => { if (await act('setSetting', { key: 'capacityHours', value: Number(cap), reason }, { ok: 'Saved.' })) { setCap(''); q.reload(); } }); }}>
                <span className="grow"><strong>Coach capacity, hours a week</strong><div className="small mute">Now {s.capacityHours}. Used by the load meter.</div></span>
                <input type="number" aria-label="Capacity hours" min="1" max="80" value={cap} onChange={e => setCap(e.target.value)} style={{ width: 110 }} />
                <button className="btn sm" disabled={busy || !cap}>Save</button>
              </form>
            </section>
            <section className="box">
              <h2>The six structural absences</h2>
              <p className="warn">Placeholder list. The P1 manual defines these and was not supplied. Replace them before the pilot. The keywords drive the suggested default on each contradiction.</p>
              <div className="stack" style={{ marginTop: 12 }}>
                {list.map((a, i) => (
                  <div key={a.id} className="formgrid panel" style={{ padding: 12 }}>
                    <Field label={'Absence ' + (i + 1)} id={'an' + i}><input id={'an' + i} type="text" value={a.name} onChange={e => setAbs(list.map((x, j) => (j === i ? Object.assign({}, x, { name: e.target.value }) : x)))} /></Field>
                    <Field label="Default NPR direction" id={'ad' + i}><select id={'ad' + i} value={a.direction} onChange={e => setAbs(list.map((x, j) => (j === i ? Object.assign({}, x, { direction: e.target.value }) : x)))}>{s.directions.map(dd => <option key={dd}>{dd}</option>)}</select></Field>
                    <div className="wide"><Field label="Keywords, separated by commas" id={'ak' + i}><input id={'ak' + i} type="text" value={a.keywords} onChange={e => setAbs(list.map((x, j) => (j === i ? Object.assign({}, x, { keywords: e.target.value }) : x)))} /></Field></div>
                  </div>
                ))}
              </div>
              <button className="btn" style={{ marginTop: 12 }} disabled={busy || !abs} onClick={() => run(async () => { if (await act('setAbsences', { values: list }, { ok: 'Saved. New contradictions use this list.' })) { setAbs(null); q.reload(); } })}>Save the list</button>
            </section>
            {demoClock && (
              <section className="box">
                <h2>Demo clock</h2>
                <p className="small">Demo build only. Move today forward to see gates open and weeks close. It resets when the page reloads.</p>
                <form className="row" onSubmit={e => { e.preventDefault(); run(async () => { if (await act('setClock', { offsetDays: Number(days) }, { ok: x => 'Today is now ' + fmtDate(x.today) + '.' })) q.reload(); }); }}>
                  <input type="number" aria-label="Days ahead" min="0" max="400" value={days} onChange={e => setDays(e.target.value)} style={{ width: 120 }} placeholder="Days" />
                  <button className="btn sm" disabled={busy || days === ''}>Move the clock</button>
                </form>
              </section>
            )}
          </div>
        );
      }}</Load>
    </>
  );
}

export function Audit() {
  const q = useCall('auditLog', {});
  const act = useAct();
  const [tab, setTab] = useState('audit');
  const [busy, run] = useBusy();
  const exportAll = () => run(async () => {
    const r = await act('exportData', {}, { ok: 'Export ready.' });
    if (!r) return;
    const url = URL.createObjectURL(new Blob([r.json], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = r.filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  return (
    <>
      <Head title="Audit" sub="Who did what, who opened what, and every change of coach or partner.">
        <button className="btn alt" onClick={exportAll} disabled={busy}>Export all data (JSON)</button>
      </Head>
      <Tabs value={tab} onChange={setTab} tabs={[['audit', 'Actions'], ['views', 'Views'], ['assignments', 'Assignments']]} />
      <Load q={q} what="the log">{d => {
        const rows = d[tab];
        if (!rows.length) return <Empty>Nothing recorded.</Empty>;
        return (
          <table className="stack-t">
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>Member</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}>
                <td data-l="When" className="nowrap small">{fmtWhen(r.at)}</td>
                <td data-l="Who" className="small">{tab === 'assignments' ? r.coach + ', ' + r.partner : r.who}</td>
                <td data-l="What">{tab === 'audit' ? <><strong>{r.action}</strong>{r.detail ? <div className="small mute">{r.detail}</div> : null}</> : tab === 'views' ? r.what : r.reason}</td>
                <td data-l="Member" className="small">{r.member}</td>
              </tr>
            ))}</tbody>
          </table>
        );
      }}</Load>
    </>
  );
}
