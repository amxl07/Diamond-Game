// The coach's screens: the queue (oldest first, against the 3-working-day target), the review (the owner's records
// with flags and prompts on one side, the checks on the other), the owners against the cohort calendar, an owner's
// file with the Rod, and the patterns (counts, no names). The admin opens owners, owner files and patterns too.
import { useRef, useState } from 'react';
import { useHk, useHkAct, useToast } from '../lib/hooks.js';
import { hkCall } from '../lib/api.js';
import { plural, fmtWhen, fmtRupees } from '../lib/format.js';
import { Head, Load, Pill, Empty, KV, Field, Choices, Confirm, useBusy } from '../components/ui.jsx';
import { NextStep } from '../components/steady.jsx';
import { Flags, Gaps, StatePill, hkHref, recordHref, On, saveJson, HkField, HandoverTest, RevenueTimeline, Baseline, BaselineBody, Loops, Climb, ClimbBody } from './parts.jsx';
import { shown } from './Record.jsx';
import { RodCard } from './Owner.jsx';
import { setting } from '@diamond/hackathon/config/settings.js';

const CHECKINS = setting('checkin.enabled'); // HK-1: switched off since 9 December 2026

/* ---------------- queue (Steady: one next step, the oldest submission; the queue under it) ---------------- */
export function Queue() {
  const q = useHk('queue', {});
  return <Load q={q} what="the queue">{list => <QueueBody list={list} />}</Load>;
}

function QueueBody({ list }) {
  const first = list[0], past = list.filter(i => i.overdue).length;
  return (
    <div className="home">
      <header className="home-head"><h1>Review queue</h1><p className="sub">Oldest first. The target is a review within 3 working days; it is shown, never enforced.</p></header>
      {first ? (
        <NextStep title={`Mission ${first.missionId.slice(1)} from ${first.business}`} badge={past ? <Pill t="bad">{past} past the target</Pill> : null}
          why={`${first.missionName}${first.round > 1 ? ', resubmission' : ''}. Waiting ${plural(first.workingDaysWaiting, 'working day')} (target ${first.targetWorkingDays}).`}
          main={{ label: first.started ? 'Continue the review' : 'Review it', href: hkHref('review/' + first.submissionId) }}
          second={{ label: 'Owner file', href: hkHref('owner/' + first.ownerId) }} />
      ) : <NextStep title="Nothing is waiting for you" why="Missions your owners submit show here, oldest first." main={{ label: 'Open your owners', href: hkHref('owners') }} />}
      {list.length > 0 && <QueueTable list={list} />}
    </div>
  );
}

function QueueTable({ list }) {
  return (
    <section aria-labelledby="q-all">
      <h2 id="q-all">Waiting for review</h2>
        <div className="scroll"><table className="stack-t">
          <thead><tr><th>Owner</th><th>Mission</th><th>Submitted</th><th className="r">Working days waiting</th><th /></tr></thead>
          <tbody>{list.map(i => (
            <tr key={i.submissionId}>
              <td data-l="Owner">{i.business}</td>
              <td data-l="Mission">Mission {i.missionId.slice(1)}. {i.missionName}{i.round > 1 ? ', resubmission' : ''}{i.standby ? ', standby week used' : ''}
                {i.extraAttempt && <div className="tiny"><Pill t="wait">Extra attempt granted</Pill> {i.extraAttempt.reason}</div>}</td>
              <td data-l="Submitted">{fmtWhen(i.submittedAt)}</td>
              <td data-l="Waiting" className="r num">{i.workingDaysWaiting} <span className="mute">(target {i.targetWorkingDays})</span>{i.overdue ? <> <Pill t="bad">Past the target</Pill></> : null}</td>
              <td data-l=""><a className="btn sm alt nowrap" href={hkHref('review/' + i.submissionId)}>{i.started ? 'Continue the review' : 'Review it'}</a></td>
            </tr>
          ))}</tbody>
        </table></div>
    </section>
  );
}

/* ---------------- review ---------------- */
export function ReviewPage({ submissionId }) {
  const q = useHk('reviewView', { submissionId });
  return <Load q={q} what="the submission">{d => <Review d={d} reload={q.reload} />}</Load>;
}

// One saved version of a record, read-only, with its open flags under each field (F5).
function Version({ v, def, linked }) {
  const top = def.fields.filter(f => !f.table), flags = (name, rowId) => (v.flagsOpen || []).filter(f => f.field === name && (f.rowId || null) === (rowId || null));
  return (
    <section className="box">
      <div className="card-head"><h3>{def.title}{v.instance ? ` ${v.instance}` : ''}</h3><span>Version {v.versionNo}</span></div>
      {top.length > 0 && <dl className="kv stacked">{top.flatMap(f => [<dt key={'k' + f.name}>{f.label}</dt>, <dd key={'v' + f.name}>{shown(f, v.data[f.name], linked)}<Flags list={flags(f.name)} /></dd>])}</dl>}
      {def.tables.map(t => {
        const cols = def.fields.filter(f => f.table === t.name);
        const gist = r => { const f = cols.find(c => !c.system && ['long_text', 'short_text'].includes(c.kind) && r.data[c.name]); const x = f ? String(r.data[f.name]) : ''; return x.length > 80 ? x.slice(0, 77) + '…' : x; };
        return (
          <div key={t.name} style={{ marginTop: 12 }}>
            <p className="f">{t.label}</p>
            {(v.rows[t.name] || []).map((r, i) => (
              <details key={r.rowId} className={'panel' + (r.withdrawn ? ' strike' : '')} style={{ marginBottom: 8 }}>
                <summary>{t.itemLabel} {r.code ?? i + 1}{gist(r) ? `: ${gist(r)}` : ''}{r.withdrawn ? ', withdrawn' : ''}{r.backDated ? ', saved after its log date' : ''}{r.testId ? `, test ${r.testId}` : ''}{(v.flagsOpen || []).some(f => f.rowId === r.rowId) ? ', flagged' : ''}</summary>
                <dl className="kv stacked">{cols.flatMap(f => [<dt key={'k' + f.name}>{f.label}</dt>, <dd key={'v' + f.name}>{shown(f, r.data[f.name], linked)}<Flags list={flags(f.name, r.rowId)} /></dd>])}</dl>
                {r.withdrawn?.reason && <p className="small mute">Withdrawn: {r.withdrawn.reason}</p>}
                {r.history?.length > 0 && <p className="small mute">Edited {plural(r.history.length, 'time')}; the earlier text is kept.</p>}
              </details>
            ))}
          </div>
        );
      })}
    </section>
  );
}

function Review({ d, reload }) {
  const cr = d.coachRecord, decided = !!cr?.status;
  const [answers, setAnswers] = useState(() => Object.fromEntries(d.checks.map(c => [c.name, c.answer])));
  const [feedback, setFeedback] = useState(cr?.coachFeedback || '');
  const toast = useToast();
  const act = useHkAct();
  const [busy, run] = useBusy();
  // Each answer is kept as a draft as the coach goes. The drafts are saved in order, and a decision waits for them,
  // so a quick Confirm never races an answer still on its way.
  const drafts = useRef(Promise.resolve());
  const answer = (name, value) => {
    setAnswers(a => Object.assign({}, a, { [name]: value })); // functional: quick answers never overwrite each other
    drafts.current = drafts.current.then(() => hkCall('saveCoachRecord', { submissionId: d.submission.id, checks: { [name]: value } }))
      .catch(e => { toast(e.message, true); setAnswers(a => Object.assign({}, a, { [name]: d.checks.find(c => c.name === name).answer })); });
  };
  const all = d.checks.every(c => answers[c.name]);                                  // K1
  const fixes = d.checks.filter(c => answers[c.name] === 'fix'), marked = d.checks.filter(c => ['fix', 'flag'].includes(answers[c.name]));
  const decide = status => run(async () => { await drafts.current; return act('saveCoachRecord', { submissionId: d.submission.id, checks: answers, status, coachFeedback: feedback },
    { ok: status === 'Confirmed' ? `Confirmed Mission ${d.submission.missionId.slice(1)}` : 'Asked for a resubmission', after: reload }); });
  const s = d.submission;
  // On a phone the checks come after the records: one tap takes the coach there, and focus with it.
  const toChecks = () => { const el = document.getElementById('checks'); el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); };
  return (
    <>
      <Head title={`Mission ${s.missionId.slice(1)}. ${s.missionName}`} back={['hk', 'Queue']} sub={<>{d.owner.business}. Submission {s.submissionNo}, {fmtWhen(s.submittedAt)}. <a href={hkHref('owner/' + d.owner.id)}>Owner file</a></>}>
        {decided ? <Pill>{cr.status}</Pill> : <Pill t="wait">Waiting for you</Pill>}
        <button type="button" className="btn sm alt phone-only" onClick={toChecks}>Go to the checks</button>
      </Head>
      {s.ownerNoteToCoach && <div className="note" style={{ marginBottom: 12 }}><p><strong>The owner's note:</strong> {s.ownerNoteToCoach}</p><Flags list={s.noteFlags} /></div>}
      {d.standby && <p className="note" style={{ marginBottom: 12 }}><span>A standby week was used, until <On d={d.standby.until} />: “{d.standby.note}” {d.standby.notice}</span></p>}
      {d.prompts.length > 0 && <div className="box" style={{ marginBottom: 16 }}><h3>System prompts</h3><Flags list={d.prompts} /></div>}
      {d.handover?.length > 0 && <ByDay days={d.handover} />}
      {d.hiddenCosts && <HiddenCosts h={d.hiddenCosts} />}
      {d.baseline && <BaselineBody b={d.baseline} />}
      {d.deviations?.length > 0 && <DeviationsBeside list={d.deviations} />}
      {d.climb && <ClimbBody v={d.climb} />}
      <div className="split">
        <div className="stack">{d.records.map(v => <Version key={v.id} v={v} def={d.defs[v.recordId]} linked={d.linked} />)}</div>
        <aside className="stack" id="checks" tabIndex={-1} aria-label="The checks">
          <section className="box">
            <div className="card-head"><h2>{d.record.title}</h2>{!decided && <span className="num" aria-live="polite">{d.checks.filter(c => answers[c.name]).length} of {d.checks.length} answered</span>}</div>
            {d.checks.map(c => (
              <div key={c.name} className="field" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
                <p className="f" id={'ck-' + c.name}>{c.label}</p>
                <p className="small">{c.criterion}</p>
                {c.hint && <p className="help">{c.hint}</p>}
                {c.evidence.some(e => e.selfCheck) && <p className="help">A self-check answer carries no penalty. The notes decide.</p>}
                <Flags list={[...c.flags, ...c.prompts]} />
                {decided ? <p><Pill>{c.choices.find(x => x.value === cr.checks[c.name])?.label}</Pill></p>
                  : <Choices name={'ck-' + c.name} value={answers[c.name] || ''} options={c.choices.map(x => x.value)} labels={c.choices.map(x => x.label)} onChange={v => answer(c.name, v)} />}
              </div>
            ))}
          </section>
          {!decided ? (
            <section className="box">
              <HkField label="Your feedback to the owner" id="fb" help="Plain facts about the evidence. Needed for a resubmission."><textarea id="fb" value={feedback} onChange={e => setFeedback(e.target.value)} /></HkField>
              {!all && <p className="help">Answer every check to decide (K1).</p>}
              {all && fixes.length > 0 && <p className="help">Confirmed needs no check marked “Needs fixing” (K2).</p>}
              <div className="row">
                <Confirm className="btn" disabled={busy || !all || fixes.length > 0} label={`Confirm Mission ${s.missionId.slice(1)}`} title={`Confirm Mission ${s.missionId.slice(1)} for ${d.owner.business}?`}
                  yes={`Confirm Mission ${s.missionId.slice(1)}`} no="Not yet" onYes={() => decide('Confirmed')}>
                  <p>The owner is told, and the next mission opens for them. A confirmation can't be taken back.</p>
                </Confirm>
                <Confirm className="btn quiet" disabled={busy || !all || !marked.length || !feedback.trim()} label="Ask for a resubmission" title={`Ask ${d.owner.business} for a resubmission?`}
                  yes="Ask for a resubmission" no="Not yet" onYes={() => decide('Needs resubmission')}>
                  <p>{s.submissionNo > 1 ? 'This is their resubmission, so the mission stays as it is and the programme team talks to them about what happens next.'
                    : 'They see your feedback and the checks you marked, and have one resubmission, within 7 days.'} A decision can't be taken back.</p>
                </Confirm>
              </div>
            </section>
          ) : (
            <section className="box">
              <h3>Your decision</h3>
              <KV rows={[['Status', cr.status], ['Decided', fmtWhen(cr.decidedAt)], ['Feedback', cr.coachFeedback]]} />
              {s.missionId === 'M3' && <p style={{ marginTop: 10 }}><a className="btn sm alt" href={hkHref(`scorecard/${d.owner.id}/checkpoint_1`)}>Open the Checkpoint 1 scorecard</a></p>}
            </section>
          )}
          {!decided && s.missionId === 'M3' && <p className="note"><span>“Scorecard confirmed” passes once all six agreed scores are set. <a href={hkHref(`scorecard/${d.owner.id}/checkpoint_1`)}>Agree the scores</a></span></p>}
        </aside>
      </div>
    </>
  );
}

// Mission 5: each day of the handover test, the decisions observed beside any override that day.
function ByDay({ days }) {
  const tag = x => <>{x.testId ? ` (${x.testId})` : ''}{x.backDated ? ', saved after its date' : ''}</>;
  return (
    <section className="box" style={{ marginBottom: 16 }}>
      <h3>The handover test, day by day</h3>
      <p className="small mute">Each observed decision beside any override on the same day.</p>
      <div className="scroll"><table className="stack-t">
        <thead><tr><th>Date</th><th>Observed decisions</th><th>Overrides</th></tr></thead>
        <tbody>{days.map(day => (
          <tr key={day.date}>
            <td data-l="Date"><On d={day.date} /></td>
            <td data-l="Observed">{day.observed.length ? day.observed.map(o => <div key={o.code} className="small"><b>{o.code}</b> {o.decidedBy}: {o.decision}{tag(o)}</div>) : '–'}</td>
            <td data-l="Overrides">{day.overrides.length ? day.overrides.map(o => <div key={o.code} className="small"><b>{o.code}</b> {o.reason}: {o.decision}{tag(o)}</div>) : '–'}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </section>
  );
}

// Mission 8: each deviation beside its loop as it was in the version it was logged against (L39), with whether it was
// closed on time (L40) and saved on a later day (F14).
function DeviationsBeside({ list }) {
  return (
    <section className="box" style={{ marginBottom: 16 }}>
      <h3>Each deviation beside its loop's version</h3>
      <div className="scroll"><table className="stack-t">
        <thead><tr><th>Deviation</th><th>Loop</th><th>Version</th><th>The deviation, as defined then</th><th>Agreed time</th><th>Within it</th><th>Closed</th></tr></thead>
        <tbody>{list.map(d => (
          <tr key={d.code}>
            <td data-l="Deviation"><b>{d.code}</b>{d.backDated && <> <Pill t="bad">Saved on a later day</Pill></>}</td><td data-l="Loop">{d.loop ?? '–'}</td><td data-l="Version">{d.versionNo ?? '–'}</td>
            <td data-l="As defined then">{d.atVersion?.deviation_definition ?? '–'}</td><td data-l="Agreed time">{d.atVersion?.agreed ?? '–'}</td>
            <td data-l="Within it">{d.within == null ? '–' : d.within ? 'Yes' : 'No'}</td><td data-l="Closed">{d.closed ? 'Yes' : 'No'}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </section>
  );
}

// Mission 6: the hidden costs beside the owner's step-in hours (A12). The step-ins are hours, never priced.
function HiddenCosts({ h }) {
  return (
    <section className="box" style={{ marginBottom: 16 }}>
      <h3>Hidden costs beside the step-in hours</h3>
      <p className="small mute">The owner stepped in {plural(h.stepIns.count, 'time')} in Missions 3 to 5{h.stepIns.hours != null ? `, about ${h.stepIns.hours} hours by their own estimate` : ''}. Those are hours, never priced.</p>
      <div className="scroll"><table className="stack-t">
        <thead><tr><th>Cost</th><th>Date</th><th>Kind</th><th>Hours</th><th>Rupees</th><th>Estimate</th><th>In the accounts</th></tr></thead>
        <tbody>{h.costs.map(c => (
          <tr key={c.code}>
            <td data-l="Cost"><b>{c.code}</b></td><td data-l="Date"><On d={c.date} /></td><td data-l="Kind">{c.type}</td><td data-l="Hours">{c.hours ?? '–'}</td>
            <td data-l="Rupees">{c.rupees != null ? fmtRupees(c.rupees) : '–'}</td><td data-l="Estimate">{c.estimate ? 'Yes' : 'No'}</td><td data-l="In the accounts">{c.where ?? '–'}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <p className="small">{plural(h.costs.length, 'hidden cost')}: {h.hours} hours and {fmtRupees(h.rupees)}; {h.notInAccounts} show up nowhere in the accounts.</p>
    </section>
  );
}

/* ---------------- owners ---------------- */
export function OwnersPage({ viewer }) {
  const q = useHk('owners', {});
  return (
    <>
      <Head title="Owners" sub="Each owner against the cohort calendar. The calendar is a pace guide: dates never open or close a mission." />
      <Load q={q} what="the owners">{list => list.length ? (
        <div className="scroll"><table className="stack-t">
          <thead><tr><th>Owner</th><th>Now</th><th>Calendar</th><th>Standby</th><th>Resubmit by</th>{CHECKINS && <th>Check-ins</th>}</tr></thead>
          <tbody>{list.map(o => (
            <tr key={o.ownerId}>
              <td data-l="Owner"><a href={hkHref('owner/' + o.ownerId)}>{o.business}</a>{viewer === 'admin' && o.cohort ? <div className="tiny mute">{o.cohort}</div> : null}</td>
              <td data-l="Now">{o.current ? <>Mission {o.current.missionId.slice(1)} <StatePill state={o.current.state} final={o.current.final} /></> : 'Every mission in the app confirmed'}</td>
              <td data-l="Calendar">{o.current?.calendar ? <><On d={o.current.calendar.from} /> to <On d={o.current.calendar.to} />{o.current.calendar.behind ? <> <Pill t="wait">Past the window</Pill></> : null}</> : '–'}</td>
              <td data-l="Standby">{o.current?.standbyUsed ? <>Used, until <On d={o.current.standbyUntil} /></> : '–'}</td>
              <td data-l="Resubmit by">{o.current?.resubmissionDueOn ? <On d={o.current.resubmissionDueOn} /> : '–'}{o.current?.extraAttempt && <div className="tiny mute">Extra attempt granted</div>}</td>
              {CHECKINS && <td data-l="Check-ins">{o.checkinAlert ? <Pill t="bad">Two missed in a row</Pill> : 'On track'}</td>}
            </tr>
          ))}</tbody>
        </table></div>
      ) : <Empty>{viewer === 'admin' ? 'No owners yet. Enrol them in People.' : 'No owners yet. Owners assigned to you show here.'}</Empty>}</Load>
    </>
  );
}

export function OwnerFilePage({ ownerId, viewer }) {
  const q = useHk('ownerFile', { ownerId });
  return <Load q={q} what="the owner file">{f => <OwnerFile f={f} viewer={viewer} />}</Load>;
}

function OwnerFile({ f, viewer }) {
  const c = f.current;
  const act = useHkAct();
  const download = () => act('exportOwner', { ownerId: f.owner.id }, { ok: 'Exported the owner\'s data', after: saveJson });
  const extra = f.missions.find(m => m.missionId === c.missionId)?.extraAttempt; // D4-2
  return (
    <>
      <Head title={f.owner.business} back={['hk/owners', 'Owners']} sub={<>{f.owner.city}. {f.cohort?.name}. Enrolled <On d={f.owner.enrolledAt} />.</>}>
        {viewer === 'admin' && <button className="btn sm quiet" onClick={download}>Export this owner's data</button>}
      </Head>
      <div className="home-grid">
        <div className="stack">
          <section className="box">
            <div className="card-head"><h2>Mission {c.missionId.slice(1)}. {c.name}</h2><StatePill state={c.state} final={c.final} /></div>
            <p>{c.nextAction}</p>
            {extra && <p className="note"><span><b>Extra attempt granted</b> {fmtWhen(extra.at)}. Resubmit by <On d={extra.dueOn} />. Reason: {extra.reason}</span></p>}
            {c.missing?.length > 0 && <Gaps gaps={c.missing} ownerId={f.owner.id} limit={8} />}
          </section>
          <section className="box">
            <h2>Reviews</h2>
            {f.reviews.length ? <ul className="ruled tight">{f.reviews.map(r => <li key={r.submissionId}><span className="grow">Mission {r.missionId.slice(1)}, submission {r.submissionNo}</span>{r.status ? <Pill>{r.status}</Pill> : <Pill t="wait">Waiting</Pill>}{viewer === 'coach' && <a className="btn sm alt" href={hkHref('review/' + r.submissionId)}>Open</a>}</li>)}</ul> : <p className="mute">Nothing submitted yet.</p>}
          </section>
          <section className="box">
            <h2>{CHECKINS ? 'Scorecard and check-ins' : 'Scorecard'}</h2>
            <ul className="ruled tight">
              <ScorecardRow f={f} viewer={viewer} />
              {CHECKINS && <li><span className="grow">Weekly check-ins: {plural(f.checkins.checkins.length, 'week')} in</span>{f.checkins.alert ? <Pill t="bad">Two missed in a row</Pill> : <Pill t="good">On track</Pill>}</li>}
            </ul>
          </section>
          {f.missions.some(m => m.missionId === 'M5' && m.state !== 'Locked') && <HandoverTest ownerId={f.owner.id} />}
          {f.missions.some(m => m.missionId === 'M6' && m.state !== 'Locked') && <RevenueTimeline ownerId={f.owner.id} />}
          {viewer === 'coach' && f.missions.some(m => m.missionId === 'M7' && m.state !== 'Locked') && <Baseline ownerId={f.owner.id} />}
          {f.missions.some(m => m.missionId === 'M8' && m.state !== 'Locked') && <Loops ownerId={f.owner.id} />}
          {f.missions.some(m => m.missionId === 'M9' && m.state !== 'Locked') && <Climb ownerId={f.owner.id} />}
          <OwnerRecords ownerId={f.owner.id} missions={f.missions.filter(m => m.inApp && m.state !== 'Locked')} />
        </div>
        <aside><RodCard missions={f.missions} codes /></aside>
      </div>
    </>
  );
}
// Checkpoint 1, which the coach scores once the owner reaches Mission 3 (HK-55). It is the only checkpoint: Checkpoints
// 2 and 3 belong to the Diamond Game (HK-65).
function ScorecardRow({ f, viewer }) {
  const card = f.scorecards.find(x => x.stage === 'checkpoint_1');
  const reached = f.missions.some(m => m.missionId === 'M3' && m.state !== 'Locked');
  const status = card?.status === 'Agreed' ? <Pill t="good">Agreed</Pill> : card ? <Pill t="wait">Not finished</Pill> : <Pill>{reached ? 'Not scored yet' : 'Opens with Mission 3'}</Pill>;
  const open = (card || (reached && viewer === 'coach')) && <a className="btn sm alt" href={hkHref(`scorecard/${f.owner.id}/checkpoint_1`)}>{viewer === 'coach' && card?.status !== 'Agreed' ? (card ? 'Continue scoring' : 'Score it') : 'Open'}</a>;
  return <li><span className="grow">Checkpoint 1 (Mission 3)</span>{status}{open}</li>;
}

// The owner's records, mission by mission, as they wrote them (read-only).
function OwnerRecords({ ownerId, missions }) {
  const [missionId, setMission] = useState(missions.at(-1)?.missionId || 'M1');
  const q = useHk('getMission', { missionId, ownerId });
  return (
    <section className="box">
      <h2>Records</h2>
      <div className="seg" role="tablist">{missions.map(m => <button key={m.missionId} role="tab" aria-selected={m.missionId === missionId} onClick={() => setMission(m.missionId)}>Mission {m.no}</button>)}</div>
      <Load q={q} what="the records">{m => (
        <ul className="ruled tight">
          {m.records.filter(r => r.store !== 'coach').map(r => (
            <li key={r.recordId}><span className="grow">{r.title}</span>
              {r.store === 'scorecard' ? <a className="btn sm alt" href={recordHref('M3-G', null, ownerId)}>Open</a>
                : r.saved.length ? r.saved.map(s => <a key={s.id} className="btn sm alt" href={recordHref(r.recordId, s.instance, ownerId)}>{s.instance ? `${r.instance.kind} ${s.instance}` : 'Open'}{s.flags ? ` (${s.flags} flagged)` : ''}</a>)
                  : <span className="mute small">Not started</span>}
            </li>
          ))}
        </ul>
      )}</Load>
    </section>
  );
}

/* ---------------- patterns ---------------- */
export function PatternsPage() {
  const owners = useHk('owners', {});
  return <Load q={owners} what="the cohorts">{list => <Patterns cohorts={[...new Map(list.map(o => [o.cohortId, o.cohort || o.cohortId])).entries()]} />}</Load>;
}
function Patterns({ cohorts }) {
  const [cohortId, setCohort] = useState(cohorts[0]?.[0] || '');
  const [missionId, setMission] = useState('M1');
  const q = useHk('patterns', { cohortId, missionId });
  if (!cohorts.length) return <Empty>No cohorts yet.</Empty>;
  return (
    <>
      <Head title="Patterns" sub="How often each check was marked across the cohort. Counts only: no names and nothing from private fields." />
      <div className="row" style={{ marginBottom: 16 }}>
        <Field label="Cohort" id="pt-c"><select id="pt-c" value={cohortId} onChange={e => setCohort(e.target.value)}>{cohorts.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></Field>
        <Field label="Mission" id="pt-m"><select id="pt-m" value={missionId} onChange={e => setMission(e.target.value)}>{['M1', 'M2', 'M3', 'M4', 'M5'].map(m => <option key={m} value={m}>Mission {m.slice(1)}</option>)}</select></Field>
      </div>
      <Load q={q} what="the patterns">{p => (
        <div className="stack">
          <p className="mute">{plural(p.reviews, 'review')} of {p.recordCode}.</p>
          <div className="scroll"><table className="stack-t">
            <thead><tr><th>Check</th><th className="r">Needs fixing</th><th className="r">Flag</th></tr></thead>
            <tbody>{p.checks.map(c => <tr key={c.name}><td data-l="Check">{c.label}</td><td data-l="Needs fixing" className="r num">{c.fix}</td><td data-l="Flag" className="r num">{c.flag}</td></tr>)}</tbody>
          </table></div>
          {p.flags.length > 0 && <section className="box"><h3>Open flags in the submissions, by kind</h3><ul className="ruled tight">{p.flags.map(f => <li key={f.key}><span className="grow">{f.key.replace(/^custom:/, '').replace(/_/g, ' ')}</span><span className="num">{f.count}</span></li>)}</ul></section>}
        </div>
      )}</Load>
    </>
  );
}
