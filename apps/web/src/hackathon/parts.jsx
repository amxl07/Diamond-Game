// Small pieces every Hackathon screen shares: state words, flags, gap lists, links to records, and the months.
import { cloneElement } from 'react';
import { icons } from '../components/icons.jsx';
import { fmtDate, plural } from '../lib/format.js';
import { isOwnerViewer, onHackathonPage } from '../lib/api.js';
import { useHk } from '../lib/hooks.js';
import { Load, KV, Pill } from '../components/ui.jsx';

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

// Diamond's Field, with its help tied to the input it describes (D5-6). ui.jsx's Field stays as Diamond has it.
export const HkField = ({ label, help, id, wide, children }) => (
  <div className={'field' + (wide ? ' wide' : '')}>
    <label className="f" htmlFor={id}>{label}</label>
    {help && <p className="help" id={id + '-h'}>{help}</p>}
    {help ? cloneElement(children, { 'aria-describedby': id + '-h' }) : children}
  </div>
);
