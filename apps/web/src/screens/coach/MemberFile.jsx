// The member file for a coach (or Admin): what the member sees, their work, the Evidence Ledger, habit weeks,
// points, council actions and integrity concerns. Opening it is logged.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, fmtWhen } from '../../lib/format.js';
import { Head, Load, Pill, Tabs, KV, Empty, useBusy, Choices } from '../../components/ui.jsx';
import { HomeBody } from '../member/Home.jsx';
import { ReasonDialog } from '../Npr.jsx';
import * as P from '@diamond/core/config/programme.js';

export function MemberFile({ memberId, viewer }) {
  const q = useCall('memberFile', { memberId });
  const [tab, setTab] = useState('overview');
  return (
    <Load q={q} what="the member file">{d => (
      <>
        <Head title={d.member.name} back={viewer === 'admin' ? ['people', 'People'] : ['readiness', 'Members']}
          sub={<>{d.member.business}{d.member.city ? ', ' + d.member.city : ''}. {d.engagement.label}. Coach {d.engagement.coach}, Cluster partner {d.engagement.partner}.</>}>
          <a className="btn sm alt" href={'#/npr/' + d.member.id}>Business NPR</a>
        </Head>
        <Tabs value={tab} onChange={setTab} tabs={[['overview', 'Overview'], ['work', 'Work'], ['ledger', 'Evidence Ledger'], ['habit', 'Habit'], ['points', 'Points'], ['council', 'Council'], ['integrity', 'Integrity', d.concerns.filter(c => c.status === 'Concern raised').length]]} />
        {tab === 'overview' && <HomeBody d={d.home} reload={q.reload} viewer={viewer} />}
        {tab === 'work' && <Work d={d} viewer={viewer} reload={q.reload} />}
        {tab === 'ledger' && <Ledger d={d} viewer={viewer} reload={q.reload} />}
        {tab === 'habit' && <Habit d={d} />}
        {tab === 'points' && <Points d={d} />}
        {tab === 'council' && <Council d={d} viewer={viewer} reload={q.reload} />}
        {tab === 'integrity' && <Integrity d={d} reload={q.reload} />}
      </>
    )}</Load>
  );
}

function Work({ d, viewer, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [replace, setReplace] = useState(null);
  const steps = P.STEPS;
  return (
    <>
      <p className="help">Open a screen to read the entries, add correction notes and confirm runs you witnessed.</p>
      {steps.map(st => {
        const screens = P.SCREENS.filter(s => s.step === st.id);
        return (
          <section key={st.id} style={{ marginBottom: 22 }}>
            <h2>{st.name}</h2>
            <ul className="ruled">
              {screens.map(sc => {
                const arts = d.artefacts.filter(a => a.screen === sc.id);
                return (
                  <li key={sc.id}>
                    <a className="grow" href={sc.id === 'npr' ? '#/npr/' + d.member.id : '#/screen/' + sc.id + '/' + d.member.id} style={{ fontWeight: 600 }}>{sc.title}</a>
                    {arts.filter(a => a.status !== 'Superseded').map(a => (
                      <span key={a.id} className="row" style={{ gap: 6 }}>
                        {arts.length > 1 && <span className="tiny mute">Year {a.year}{a.version > 1 ? ', v' + a.version : ''}</span>}
                        <Pill>{a.status === 'Certified' ? a.result : a.status}</Pill>
                        {a.status === 'Ready for review' && viewer === 'coach' && <a className="btn sm" href={'#/review/' + a.id}>Review</a>}
                        {a.status === 'Certified' && a.type !== 'npr_reading' && <button className="btn sm quiet" onClick={() => setReplace(a)}>Replace</button>}
                      </span>
                    ))}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {replace && <ReasonDialog title={'Replace ' + replace.name} label="Why is the certified version being replaced?" help="The certified version stays on record as Superseded. A new version opens In progress for the member." busy={busy} onClose={() => setReplace(null)}
        onSubmit={why => run(async () => { if (await act('replaceArtefact', { id: replace.id, why }, { ok: 'Replaced. A new version is open.' })) { setReplace(null); reload(); } })} />}
    </>
  );
}

function Ledger({ d, viewer, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [raise, setRaise] = useState(null);
  const [filter, setFilter] = useState('All');
  const rows = d.ledger.filter(r => filter === 'All' || (filter === 'Late' && r.late) || (filter === 'Flags' && (r.integrity !== 'None' || (r.spotCheck && r.spotCheck.result === 'Concern'))) || (filter === 'Spot-checks' && r.spotCheck));
  return (
    <>
      <p className="help">One row per entry, written when it was logged. Rows are never deleted; corrections are notes and replacements.</p>
      <div style={{ marginBottom: 12 }}><Choices name="lf" value={filter} options={['All', 'Late', 'Spot-checks', 'Flags']} onChange={setFilter} /></div>
      {!rows.length ? <Empty>No rows.</Empty> : (
        <div className="scroll">
          <table className="stack-t">
            <thead><tr><th>Logged</th><th>Entry</th><th>Step</th><th>Flags</th>{viewer === 'coach' && <th />}</tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td data-l="Logged" className="nowrap small">{fmtWhen(r.loggedAt)}{r.eventDate ? <div className="tiny mute">for {fmtDate(r.eventDate)}</div> : null}</td>
                  <td data-l="Entry"><strong>{r.label}</strong>{r.summary ? <div className="small">{r.summary}</div> : null}</td>
                  <td data-l="Step" className="small">{(P.STEPS.find(s => s.id === r.step) || {}).name}{d.engagement && r.year ? <div className="tiny mute">Year {r.year}</div> : null}</td>
                  <td data-l="Flags"><span className="row" style={{ gap: 4 }}>
                    {r.status === 'Superseded' && <Pill t="gone">Superseded</Pill>}
                    {r.locked && <Pill t="ink">Locked</Pill>}
                    {r.late && <Pill t="ochre">Late</Pill>}
                    {r.witnessRequired && <Pill t={r.witnessConfirmed ? 'brass' : 'ochre'}>{r.witnessConfirmed ? 'Witnessed' : 'Witness pending'}</Pill>}
                    {r.spotCheck && <Pill t={r.spotCheck.result === 'Concern' ? 'red' : r.spotCheck.result ? 'brass' : 'ochre'}>{r.spotCheck.result ? 'Spot-check ' + r.spotCheck.result.toLowerCase() : 'Spot-check'}</Pill>}
                    {r.integrity && r.integrity !== 'None' && <Pill t="red">{r.integrity}</Pill>}
                    {r.reviewResult && <Pill>{r.reviewResult}</Pill>}
                  </span></td>
                  {viewer === 'coach' && <td>{(!r.integrity || r.integrity === 'None') && <button className="btn sm quiet" onClick={() => setRaise(r)}>Raise concern</button>}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {raise && <ReasonDialog title="Raise an integrity concern" label={'What is wrong with “' + raise.label + '”?'} help="Points on this lineage are held until the concern is settled. The member is not blamed while you check." busy={busy} onClose={() => setRaise(null)}
        onSubmit={reason => run(async () => { if (await act('raiseConcern', { ledgerId: raise.id, reason }, { ok: 'Concern raised.' })) { setRaise(null); reload(); } })} />}
    </>
  );
}

function Habit({ d }) {
  if (!d.weeks.length) return <Empty>No weeks yet.</Empty>;
  return (
    <table>
      <thead><tr><th>Week of</th><th>Bandwidth</th><th className="r">Habit points</th><th>Status</th></tr></thead>
      <tbody>{d.weeks.map(w => <tr key={w.weekStart}><td>{fmtDate(w.weekStart)}</td><td>{w.bandwidth ? <Pill t={w.bandwidth === 'Overloaded' ? 'red' : w.bandwidth === 'Stretched' ? 'ochre' : ''}>{w.bandwidth}</Pill> : <span className="mute">–</span>}</td><td className="r num">{w.habitCount}</td><td className="small">{w.pause ? 'Pause week' : w.closed ? (w.habitCount ? 'Closed' : 'Missed') : 'This week'}</td></tr>)}</tbody>
    </table>
  );
}

function Points({ d }) {
  const total = d.points.reduce((s, p) => s + p.points, 0);
  return (
    <>
      <p><span className="big">{total}</span> <span className="mute">points this year</span></p>
      <p className="help">Points are only ever added. A hold appears as its own line and is released or withdrawn when the concern is settled.</p>
      <table>
        <thead><tr><th>When</th><th>What</th><th>Kind</th><th className="r">Points</th></tr></thead>
        <tbody>{d.points.map(p => <tr key={p.id}><td className="nowrap small">{fmtWhen(p.at)}</td><td>{p.label}</td><td className="small mute">{p.type}</td><td className="r num">{p.points > 0 ? '+' : ''}{p.points}</td></tr>)}</tbody>
      </table>
    </>
  );
}

function Council({ d, viewer, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [actions, setActions] = useState('');
  return (
    <div className="split">
      <div>
        {!d.council.length ? <Empty>No council sessions recorded.</Empty> : d.council.map(c => (
          <section key={c.id} className="box" style={{ marginBottom: 12 }}>
            <h3>{fmtDate(c.sessionDate)}</h3>
            <ul style={{ margin: 0, paddingLeft: 18 }}>{c.actions.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </section>
        ))}
      </div>
      {viewer === 'coach' && (
        <form className="formcard" onSubmit={e => { e.preventDefault(); run(async () => { if (await act('saveCouncil', { memberId: d.member.id, sessionDate: date, actions }, { ok: 'Council actions saved. The member sees them on their home.' })) { setActions(''); reload(); } }); }}>
          <h3>Record a council session</h3>
          <div className="field"><label className="f" htmlFor="cd">Session date</label><input id="cd" type="date" value={date} onChange={e => setDate(e.target.value)} required /></div>
          <div className="field"><label className="f" htmlFor="ca">Actions, one per line</label><textarea id="ca" rows={4} value={actions} onChange={e => setActions(e.target.value)} required /></div>
          <button className="btn" disabled={busy}>Save</button>
        </form>
      )}
    </div>
  );
}

function Integrity({ d, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [settle, setSettle] = useState(null);
  const [outcome, setOutcome] = useState('');
  const [note, setNote] = useState('');
  if (!d.concerns.length) return <Empty>No integrity concerns.</Empty>;
  return (
    <>
      <ul className="ruled">
        {d.concerns.map(c => (
          <li key={c.id}>
            <div className="grow"><strong>{(P.STEPS.find(s => s.id === c.step) || {}).name}</strong>: {c.reason}<div className="small mute">Raised {fmtWhen(c.at)}</div></div>
            <Pill>{c.status}</Pill>
            {c.status === 'Concern raised' && <button className="btn sm alt" onClick={() => { setSettle(c); setOutcome(''); setNote(''); }}>Settle</button>}
          </li>
        ))}
      </ul>
      {settle && (
        <form className="formcard" style={{ marginTop: 16 }} onSubmit={e => { e.preventDefault(); run(async () => { if (await act('settleConcern', { id: settle.id, outcome, note }, { ok: x => 'Settled: ' + x.status + '.' })) { setSettle(null); reload(); } }); }}>
          <h3>Settle the concern</h3>
          <p className="help">Cleared releases the held points. Falsified withdraws them and goes to Admin, who decides about the NPR chain.</p>
          <Choices name="so" value={outcome} options={['Cleared', 'Falsified']} onChange={setOutcome} />
          <div className="field" style={{ marginTop: 12 }}><label className="f" htmlFor="sn">What you found</label><textarea id="sn" value={note} onChange={e => setNote(e.target.value)} required rows={3} /></div>
          <div className="row"><button className="btn" disabled={busy || !outcome}>Settle</button><button type="button" className="btn quiet" onClick={() => setSettle(null)}>Cancel</button></div>
        </form>
      )}
    </>
  );
}

export function Reports() {
  const q = useCall('reports', {});
  return (
    <>
      <Head title="Pilot measures" sub="The Stage 8 measures, worked out from the records. Nothing here is typed in." />
      <Load q={q} what="the report">{r => {
        const nyMax = Math.max(1, ...Object.values(r.notYetByCheck));
        return (
          <div className="stack">
            <div className="g3">
              <div className="box stat"><span className="lbl">Members</span><span className="big">{r.members}</span></div>
              <div className="box stat"><span className="lbl">Median review time</span><span className="big">{r.medianReviewMinutes ?? '–'}<span className="mute" style={{ fontSize: '.45em' }}> min</span></span><span className="small mute">{r.reviews} reviews</span></div>
              <div className="box stat"><span className="lbl">Coach hours per member per week</span><span className="big">{r.coachHoursPerMemberWeek ?? '–'}</span></div>
              <div className="box stat"><span className="lbl">Blind calls agreeing with the system</span><span className="big">{r.readinessAgreement == null ? '–' : r.readinessAgreement + '%'}</span><span className="small mute">{r.blindCalls} blind calls</span></div>
              <div className="box stat"><span className="lbl">Habit completion</span><span className="big">{r.habitCompletion == null ? '–' : r.habitCompletion + '%'}</span><span className="small mute">{r.pauseWeeks} pause weeks</span></div>
              <div className="box stat"><span className="lbl">Integrity concerns</span><span className="big">{r.integrity}</span></div>
            </div>
            <section className="box">
              <h3>Not Yet results by failed check</h3>
              {Object.keys(r.notYetByCheck).length ? (
                <div className="hbars">{Object.entries(r.notYetByCheck).map(([k, n]) => [
                  <span key={'a' + k}>{k}</span>, <span key={'b' + k} className="meter" title={`${k}: failed in ${n} Not Yet reviews`}><i style={{ width: n / nyMax * 100 + '%' }} /></span>, <span key={'c' + k} className="num">{n}</span>])}</div>
              ) : <p className="small mute">No Not Yet results yet.</p>}
            </section>
            <section className="box">
              <h3>Timing</h3>
              <KV rows={[['Weeks to Anchor Locked', r.anchorWeeks.length ? r.anchorWeeks.join(', ') + ' (median ' + median(r.anchorWeeks) + ')' : 'None yet'], ['CA statements: days late', r.caLateDays.length ? r.caLateDays.join(', ') : 'None received']]} />
            </section>
          </div>
        );
      }}</Load>
    </>
  );
}
const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length / 2; return s.length % 2 ? s[Math.floor(m)] : (s[m - 1] + s[m]) / 2; };
