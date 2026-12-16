// Small pieces every Hackathon screen shares: state words, flags, gap lists, links to records, and the months.
import { cloneElement, useState } from 'react';
import { icons } from '../components/icons.jsx';
import { fmtDate, fmtWhen, plural } from '../lib/format.js';
import { isOwnerViewer, onHackathonPage } from '../lib/api.js';
import { useHk, useHkAct } from '../lib/hooks.js';
import { Load, KV, Pill, Field, useBusy } from '../components/ui.jsx';

export const hkHref = path => '#/hk' + (path ? '/' + path : '');
// A record's page: the owner's own, or (for the coach and admin) an owner's.
export const recordHref = (recordId, instance, ownerId) =>
  recordId === 'M3-G' ? hkHref(ownerId ? `scorecard/${ownerId}/checkpoint_1` : 'scorecard/checkpoint_1')
    : hkHref(['record', ownerId, recordId, instance].filter(x => x != null && x !== '').join('/'));

// Mission states in the client's words, with a tone. Colour is never the only signal: the word is always shown.
const TONE = { Confirmed: 'good', Open: 'act', Submitted: 'wait', Resubmitted: 'wait', 'Needs resubmission': 'bad', Locked: '' };
export const StatePill = ({ state, final }) => <span className={'pill ' + (TONE[state] ?? '')}>{state}{final ? ' (final)' : ''}</span>;

// Flags warn and never block (F1). They describe the writing, never the person (F6).
export function Flags({ list, id }) {
  if (!list || !list.length) return null;
  return (
    <ul className="flags" aria-label="Flags" id={id}>
      {list.map((f, i) => <li key={i}>{icons.alert}<span>{f.message}</span></li>)}
    </ul>
  );
}

// What stops a submission, each with a link to the record (P14), and its rule ID for coaches and admins (HK-38).
export function Gaps({ gaps, ownerId, limit }) {
  if (!gaps || !gaps.length) return null;
  const shown = limit ? gaps.slice(0, limit) : gaps;
  return (
    <ul className="checks">
      {shown.map((g, i) => (
        <li key={i} className="no"><span className="n">{icons.circle}</span>
          <span>{g.recordId ? <a href={recordHref(g.recordId, g.instance, ownerId)}>{g.message}</a> : g.message} {!isOwnerViewer() && <span className="mute tiny">{g.rule}</span>}</span></li>
      ))}
      {limit && gaps.length > limit && <li className="no"><span /><span className="mute">And {gaps.length - limit} more.</span></li>}
    </ul>
  );
}

// A gap read on its own record: "Person Register: Register: 8 complete needed, 7 so far." reads "Register: 8 complete
// needed, 7 so far." (place is the record's title, with its scan, slot or order). Gaps about the mission stay whole.
export function gapText(g, place) {
  const t = place && g.message.startsWith(place + ': ') ? g.message.slice(place.length + 2) : g.message;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// The Hackathon's three months, each with its three missions (the Rod, in Owner.jsx).
export const GROUPS = [['Month 1: seeing what is real', ['M1', 'M2', 'M3']], ['Month 2: building what holds', ['M4', 'M5', 'M6']], ['Month 3: knowing, keeping and growing', ['M7', 'M8', 'M9']]];
export const monthOf = missionId => (GROUPS.find(([, ids]) => ids.includes(missionId)) || [])[0] || null;
// A pillar or parameter without its code, for owners: 'P2 Flow' reads 'Flow'. Coaches keep the codes (HK-38).
export const plainCode = s => String(s ?? '').replace(/^P\d+\s+/, '');

export const On = ({ d }) => (d ? <span className="nowrap">{fmtDate(d)}</span> : null);

// Back to Diamond from the /hackathon page leaves that page (D5-5).
export const diamondHref = () => (onHackathonPage() ? '/#/' : '#/');

// A JSON file the server made (an export), saved through the browser.
export function saveJson({ json, filename }) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Mission 5's handover test at a glance (A10, L21): the card it took, both logs as they grow, the days left and the
// result. The owner sees it on the mission; the coach on the owner's file.
export function HandoverTest({ ownerId }) {
  const q = useHk('handoverView', ownerId ? { ownerId } : {});
  return <Load q={q} what="the handover test">{h => <HandoverBody h={h} ownerId={ownerId} />}</Load>;
}
function HandoverBody({ h, ownerId }) {
  const r = h.result, c = h.card?.data;
  const when = !h.start ? 'Your test starts once your Handover Rules give a start date and you log the first decision or override.'
    : h.daysLeft == null ? <>Starts <On d={h.start} />.</> : h.daysLeft > 0 ? <>{plural(h.daysLeft, 'day')} left, until <On d={h.end} />.</> : <>Ended <On d={h.end} />.</>;
  const log = (rows, date, what) => rows.length ? (
    <ul className="ruled tight">{rows.map(o => <li key={o.code} className="small"><span className="grow"><b>{o.code}</b> {what(o.data)}</span><On d={o.data[date]} />{o.backDated && <Pill t="wait">Saved after its date</Pill>}</li>)}</ul>
  ) : <p className="small mute">None yet.</p>;
  return (
    <section className="box sect">
      <div className="card-head"><h2>Handover test</h2><span>{h.testId ? `Test ${h.testId}` : 'Not started'}{h.standbyUsed ? ', standby week used' : ''}</span></div>
      <p>{when}</p>
      {c && <div className="panel" style={{ margin: '12px 0' }}>
        <p className="f">Seat Card {h.card.code}{h.card.versionNo ? `, version ${h.card.versionNo}` : ''}{h.card.pinned ? ', pinned for the test' : ''}</p>
        <KV rows={[['Seat', c.seat_role], ['Decision it owns', c.decision_owned], ['Limit', c.limit_text], ['Escalation', `${c.escalation_condition ?? '–'}, to ${c.escalates_to_seat ?? '–'}`]]} />
      </div>}
      <div className="g2">
        <div><p className="f">Observed Decisions ({h.observed.length})</p>{log(h.observed, 'obs_date', d => `${d.decision}: ${d.decided_by}`)}
          <p><a className="btn sm alt" href={recordHref('M5-G', null, ownerId)}>Open the Observed Decisions</a></p></div>
        <div><p className="f">Founder Override Log ({h.overrides.length})</p>{log(h.overrides, 'override_date', d => `${d.decision}: ${d.reason}`)}
          <p><a className="btn sm alt" href={recordHref('M5-F', null, ownerId)}>Open the Founder Override Log</a></p></div>
      </div>
      <p className="f" style={{ marginTop: 12 }}>Result</p>
      <KV rows={[['Seat result', r.seat_result ?? 'Worked out once your Observed Decisions are complete'], ['Decisions observed', r.decisions_observed ?? '–'],
        ['Decisions the seat made without the owner', r.decided_without_owner ?? '–'], ['Overrides logged', r.overrides_logged ?? '–'], ['Foundation overrides', h.day1Overrides ?? '–'],
        ['The reason that came up most', r.most_common_reason ?? '–']]} />
    </section>
  );
}

// Mission 6: the Revenue Timeline as five dated points, each proven by a document or not (L27), with the moment chosen
// (L28). The owner sees it on the mission; the coach on the owner's file, with any date changed after the day it was
// saved (F14).
export function RevenueTimeline({ ownerId }) {
  const q = useHk('timelineView', ownerId ? { ownerId } : {});
  return <Load q={q} what="the Revenue Timeline">{t => <TimelineBody t={t} ownerId={ownerId} />}</Load>;
}
function TimelineBody({ t, ownerId }) {
  const m = t.moment;
  return (
    <section className="box sect">
      <div className="card-head"><h2>Revenue Timeline</h2><span>{plural(t.onFile, 'instance')} on file; Mission 7 needs {t.needed}</span></div>
      {!t.instances.length && <p className="small mute">No instance yet. Start with the Revenue Timeline Header and its Timeline Points.</p>}
      {t.instances.map(i => (
        <div key={i.instance} style={{ marginTop: 12 }}>
          <p className="f">Instance {i.instance}{i.instanceRef ? `: ${i.instanceRef}` : ''}</p>
          <ol className="ruled tight">{i.points.map(p => (
            <li key={p.point} className="small">
              <span className="grow">{p.point}</span>{p.date ? <On d={p.date} /> : <span className="mute">No date yet</span>}
              {p.proven ? <Pill t="good">Proven</Pill> : <Pill t="wait">Not proven</Pill>}{p.changedLater && <Pill t="bad">Changed after the day it was saved</Pill>}
            </li>
          ))}</ol>
          <p><a className="btn sm alt" href={recordHref('M6-D', i.instance, ownerId)}>Open the points of instance {i.instance}</a></p>
        </div>
      ))}
      {m && <KV rows={[['The moment I count as earned', m.chosen ?? '–'], ['Earned on', m.earned ? <On d={m.earned} /> : 'Not proven'], ['Recorded in my books on', m.books ? <On d={m.books} /> : '–'],
        ['Recorded before it was earned?', m.recordedBeforeEarned ?? '–'], ['Gap in days', m.gapDays ?? '–']]} />}
    </section>
  );
}

// Mission 8: the three loops, each with its deviations as they arrive and the days left in the window (L41). The owner
// sees it on the mission, the coach on the owner's file.
export function Loops({ ownerId }) {
  const q = useHk('loopsView', ownerId ? { ownerId } : {});
  return <Load q={q} what="the loops">{v => <LoopsBody v={v} ownerId={ownerId} />}</Load>;
}
const LOOP_TONE = { Draft: '', Presented: 'act', 'In use': 'good', Revised: 'wait' };
function LoopsBody({ v, ownerId }) {
  const w = v.window;
  const when = !w ? 'No observation window yet' : w.daysLeft == null ? <>The window starts <On d={w.start} /></> : w.daysLeft
    ? <>{plural(w.daysLeft, 'day')} left, to <On d={w.end} /></> : <>The window ended <On d={w.end} /></>;
  return (
    <section className="box sect">
      <div className="card-head"><h2>My loops</h2><span>{when}{w?.standby ? ', with a standby week' : ''}</span></div>
      <p className="small mute">{v.note}</p>
      {!v.loops.length && <p className="small mute">No loops yet. Start with the Loop Control Records.</p>}
      {v.loops.map(l => (
        <div key={l.code} style={{ marginTop: 12 }}>
          <p className="f">{l.code}: {l.activity || 'No activity yet'} <Pill t={LOOP_TONE[l.status]}>{l.status}</Pill></p>
          <p className="small mute">{l.ownerSeat ? `Owned by ${l.ownerSeat}. ` : ''}Version {l.versionNo ?? 1}.</p>
          {l.deviations.length ? (
            <ul className="ruled tight">{l.deviations.map(d => (
              <li key={d.code} className="small"><span className="grow">{d.code}{d.observedAt ? `, ${fmtWhen(d.observedAt)}` : ''}{d.version ? `, against version ${d.version}` : ''}</span>
                {d.closed ? <Pill t="good">Closed on time</Pill> : <Pill t="wait">Not closed</Pill>}{d.backDated && <Pill t="bad">Saved on a later day</Pill>}</li>
            ))}</ul>
          ) : <p className="small mute">No deviations logged. A quiet loop needs checking, not applause.</p>}
        </div>
      ))}
      <p style={{ marginTop: 12 }}><a className="btn sm alt" href={recordHref('M8-E', null, ownerId)}>Open the Deviation Log</a></p>
    </section>
  );
}

// Mission 9: the climb at a glance. The gate, the sheet and card locked together with each number's dated notes, the
// window's days, both logs as they arrive, and the result beside the locked numbers (L45, L46, L50). The owner adds a
// dated note here; owner and coach only (V14).
export function Climb({ ownerId }) {
  const q = useHk('climbView', ownerId ? { ownerId } : {});
  return <Load q={q} what="the initiative">{v => <ClimbBody v={v} mine={!ownerId} reload={q.reload} ownerId={ownerId} />}</Load>;
}
const num = x => (x == null ? '–' : x);
export function ClimbBody({ v, mine, reload, ownerId }) {
  const s = v.sheet, w = v.window, locked = s?.status === 'Locked';
  const when = !w ? 'The window has not started' : w.daysLeft == null ? <>The window starts <On d={w.start} /></> : w.daysLeft
    ? <>Day {w.day} of {w.lengthDays}, to <On d={w.end} /></> : <>The window ended <On d={w.end} /></>;
  return (
    <section className="box sect">
      <div className="card-head"><h2>My initiative</h2><span>{when}{w?.standby ? ', with a standby week' : ''}</span></div>
      <p className="small">{!v.gate?.decision ? 'The gate has not decided yet.' : v.gate.decision === 'Go' ? 'The gate said go.'
        : `The gate said not yet${v.gate.stoppedBy ? `, at question ${v.gate.stoppedBy}` : ''}. The sheet waits: not locked and not rewritten.`}
        {s && <> The sheet is <b>{(s.status || 'Draft').toLowerCase()}</b>{locked && s.lockedAt ? <>, since <On d={s.lockedAt.slice(0, 10)} /></> : ''}.</>}</p>
      {s?.numbers.length > 0 && (
        <div className="scroll"><table className="stack-t">
          <thead><tr><th>Number</th><th>Starting value</th><th>From</th><th>Expected</th><th>First review</th>{v.result && <th>Observed</th>}</tr></thead>
          <tbody>{s.numbers.map(n => { const r = v.result?.rows.find(x => x.kind === n.kind); return (
            <tr key={n.kind}><td data-l="Number"><b>{n.kind}</b>{n.name ? `: ${n.name}` : ''}</td><td data-l="Starting value" className="num">{num(n.start)}</td><td data-l="From">{n.source ?? '–'}</td>
              <td data-l="Expected">{n.direction ?? '–'}</td><td data-l="First review">{n.firstReview ? `Day ${n.firstReview}` : '–'}</td>
              {v.result && <td data-l="Observed">{r?.observed == null ? '–' : <>{r.observed} ({r.observedDirection}) <Pill t={r.asExpected === 'As expected' ? 'good' : 'wait'}>{r.asExpected}</Pill></>}</td>}</tr>
          ); })}</tbody>
        </table></div>
      )}
      {v.card && <p className="small" style={{ marginTop: 8 }}>Rollback trigger: {v.card.condition ?? 'not written yet'}{v.card.number != null ? ` (${v.card.number} ${String(v.card.unit || '').toLowerCase()})` : ''}.{v.card.decider ? ` ${v.card.decider} decides.` : ''}</p>}
      {locked && (
        <><h3 style={{ marginTop: 12 }}>Dated notes</h3>
          {s.numbers.some(n => n.notes.length) ? <ul className="ruled">{s.numbers.flatMap(n => n.notes).map(n => (
            <li key={n.kind + n.no} className="small" style={{ display: 'block' }}><p><b>{n.kind}, note {n.no}</b>, <On d={n.date} />. {n.what}</p><p className="mute">Why: {n.why}</p><Flags list={n.flags} /></li>
          ))}</ul> : <p className="small mute">None. After the lock a number is never edited: a change is a dated note beside it.</p>}
          {mine && <SheetNote kinds={s.numbers.map(n => n.kind)} reload={reload} />}</>
      )}
      {(v.progress.length > 0 || v.strain.length > 0) && (
        <><h3 style={{ marginTop: 12 }}>The logs</h3>
          <ul className="ruled tight">{[...v.progress.map(e => ({ ...e, text: `${e.what ?? ''}${e.number ? ` (${e.number})` : ''}` })),
            ...v.strain.map(e => ({ ...e, text: `${e.category ?? ''}, ${e.count ?? '–'} so far${e.pattern === 'Pattern' ? ', a pattern' : ''}` }))].map(e => (
            <li key={e.code} className="small"><span className="grow">{e.code}{e.at ? `, ${fmtWhen(e.at)}` : ''}: {e.text}</span>
              {e.rollbackMet && <Pill t="bad">Meets the rollback trigger</Pill>}{e.backDated && <Pill t="bad">Saved on a later day</Pill>}</li>
          ))}</ul></>
      )}
      {v.result?.nothingRewritten === false && <p className="note bad"><span>The sheet or card has a version after the lock.</span></p>}
      {mine && s && !locked && v.gate?.decision === 'Go' && <p style={{ marginTop: 12 }}><a className="btn sm alt" href={recordHref('M9-D', null, ownerId)}>Lock my sheet and card</a></p>}
    </section>
  );
}
// L46: after the lock, a dated note on one number: what and why. The server dates it; the value is never edited.
function SheetNote({ kinds, reload }) {
  const [open, setOpen] = useState(false);
  const blank = { kind: kinds[0], what: '', why: '' };
  const [v, setV] = useState(blank);
  const act = useHkAct();
  const [busy, run] = useBusy();
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  if (!open) return <p><button className="btn sm alt" onClick={() => setOpen(true)}>Add a dated note</button></p>;
  const add = e => { e.preventDefault(); run(async () => { if (await act('addSheetNote', v, { ok: 'Added the dated note', after: reload })) { setOpen(false); setV(blank); } }); };
  return (
    <form className="formcard" onSubmit={add}>
      <h3>New dated note</h3>
      <p className="help">No names and no amounts. The number stays as you locked it, and the note stays beside it.</p>
      <Field label="Which number" id="sn-k"><select id="sn-k" value={v.kind} onChange={e => set('kind', e.target.value)}>{kinds.map(k => <option key={k}>{k}</option>)}</select></Field>
      <Field label="What the note says" id="sn-w"><textarea id="sn-w" value={v.what} onChange={e => set('what', e.target.value)} required /></Field>
      <Field label="Why" id="sn-y"><textarea id="sn-y" value={v.why} onChange={e => set('why', e.target.value)} required /></Field>
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Add the dated note'}</button><button type="button" className="btn quiet" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}

// Mission 7: the baseline. Until the freeze, the Net Profit Ratio with each recalculation kept as a version (L31); the
// three figures side by side; once frozen, the number read-only, each version of it with the coach's reason for a
// reissue, and the correction notes beside it (L33, L34). The owner adds a note here. Owner and coach only (V14).
export function Baseline({ ownerId }) {
  const q = useHk('baselineView', ownerId ? { ownerId } : {});
  return <Load q={q} what="the baseline">{b => <BaselineBody b={b} mine={!ownerId} reload={q.reload} ownerId={ownerId} />}</Load>;
}
const pct = x => (x == null ? '–' : x + '%');
const points = x => (x == null ? '–' : x + ' points');
export function BaselineBody({ b, mine, reload, ownerId }) {
  const f = b.figures;
  return (
    <section className="box sect">
      <div className="card-head"><h2>My baseline</h2><span>{b.frozen ? <>Frozen <On d={b.frozen.at.slice(0, 10)} /></> : 'Not frozen yet'}</span></div>
      {b.frozen
        ? <p><b className="num">{pct(b.frozen.npr)}</b> my verified Net Profit Ratio for this flow, baseline version {b.frozen.no}. It is a measurement, not a target.</p>
        : <p className="small">{b.npr?.npr != null ? <>The Net Profit Ratio now: <b className="num">{pct(b.npr.npr)}</b>, from {plural(b.npr.included, 'counted instance')}. Every recalculation is kept until you freeze it.</>
          : 'The Net Profit Ratio is worked out on the NPR Calculation once your baseline set is complete.'}</p>}
      {b.reissue && <p className="note bad"><span>Your coach directed a reissue: {b.reissue.reason} Fix the evidence, then freeze again. Version {b.baselines.length} stays beside the new one.</span></p>}
      {f && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(9rem, 1fr))', gap: 12, marginTop: 12 }}>
          {[['Reported on Day 1', f.reported], ['Expected, from paper', f.expected], ['Verified from evidence', f.verified]].map(([k, v]) => (
            <div key={k} className="box"><p className="small mute">{k}</p><p className="num"><b>{pct(v)}</b></p></div>
          ))}
        </div>
      )}
      {f && <KV rows={[['Gap: reported minus verified', points(f.gapReported)], ['Gap: expected minus verified', points(f.gapExpected)]]} />}
      {b.versions.length > 0 && (
        <details style={{ marginTop: 12 }} open={!b.frozen}>
          <summary>Versions of the number ({b.versions.length})</summary>
          <ul className="ruled tight">{b.versions.map(v => (
            <li key={v.versionNo} className="small"><span className="grow">Version {v.versionNo}: {pct(v.npr)}{v.included != null ? `, ${plural(v.included, 'instance')} counted` : ''}</span>
              {v.frozen && <Pill t="good">Frozen</Pill>}<span className="mute">{fmtDate(v.on)}</span></li>
          ))}</ul>
        </details>
      )}
      {b.baselines.length > 1 && (
        <><h3 style={{ marginTop: 12 }}>Each frozen version</h3>
          <ul className="ruled tight">{b.baselines.map(x => (
            <li key={x.no} className="small"><span className="grow">Baseline version {x.no}: {pct(x.npr)}{x.reissueReason ? `. Reissued by the coach: ${x.reissueReason}` : ''}</span><span className="mute">{fmtDate(x.at.slice(0, 10))}</span></li>
          ))}</ul></>
      )}
      {b.frozen && (
        <><h3 style={{ marginTop: 12 }}>Correction notes</h3>
          {b.corrections.length ? <ul className="ruled">{b.corrections.map(n => (
            <li key={n.no} className="small" style={{ display: 'block' }}>
              <p><b>Note {n.no}</b>, <On d={n.date} />. {n.genuine_error}</p>
              <p className="mute">The evidence: {n.evidence}. Its effect: {n.effect}</p>
              <Flags list={n.flags} />
            </li>
          ))}</ul> : <p className="small mute">None. If you find a genuine error, you do not edit the number: you write a dated note beside it.</p>}
          {mine && <CorrectionNote reload={reload} />}</>
      )}
      {mine && !b.frozen && <p style={{ marginTop: 12 }}><a className="btn sm alt" href={recordHref('M7-H', null, ownerId)}>Freeze my baseline</a></p>}
    </section>
  );
}
// L34: a genuine error found after the freeze: what it is, the evidence and its effect. The server dates it.
function CorrectionNote({ reload }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ genuine_error: '', evidence: '', effect: '' });
  const act = useHkAct();
  const [busy, run] = useBusy();
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  if (!open) return <p><button className="btn sm alt" onClick={() => setOpen(true)}>Add a correction note</button></p>;
  const add = e => { e.preventDefault(); run(async () => { if (await act('addCorrectionNote', v, { ok: 'Added the correction note', after: reload })) { setOpen(false); setV({ genuine_error: '', evidence: '', effect: '' }); } }); };
  return (
    <form className="formcard" onSubmit={add}>
      <h3>New correction note</h3>
      <p className="help">No names and no amounts. The number stays as it was frozen, and the note stays beside it.</p>
      <Field label="The genuine error" id="cn-e"><textarea id="cn-e" value={v.genuine_error} onChange={e => set('genuine_error', e.target.value)} required /></Field>
      <Field label="The evidence" id="cn-v"><textarea id="cn-v" value={v.evidence} onChange={e => set('evidence', e.target.value)} required /></Field>
      <Field label="Its effect on the number" id="cn-f"><textarea id="cn-f" value={v.effect} onChange={e => set('effect', e.target.value)} required /></Field>
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add the correction note'}</button><button type="button" className="btn quiet" onClick={() => setOpen(false)}>Close</button></div>
    </form>
  );
}

// Diamond's Field, with its help tied to the input it describes (D5-6). ui.jsx's Field stays as Diamond has it.
export const HkField = ({ label, help, id, wide, children }) => (
  <div className={'field' + (wide ? ' wide' : '')}>
    <label className="f" htmlFor={id}>{label}</label>
    {help && <p className="help" id={id + '-h'}>{help}</p>}
    {help ? cloneElement(children, { 'aria-describedby': id + '-h' }) : children}
  </div>
);
