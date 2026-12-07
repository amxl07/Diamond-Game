// Small pieces every Hackathon screen shares: state words, flags, gap lists, links to records, and the Rod.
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

// The Rod, the Hackathon's signature: nine missions on one vertical line in three month groups, with Checkpoints 1,
// 2 and 3 as rings on the line. Confirmed stations are solid, the current one is highlighted with its state, the
// rest are outlined. Every station has its words beside it.
export const GROUPS = [['Month 1: seeing what is real', ['M1', 'M2', 'M3']], ['Month 2: building what holds', ['M4', 'M5', 'M6']], ['Month 3: knowing, keeping and growing', ['M7', 'M8', 'M9']]];
export const monthOf = missionId => (GROUPS.find(([, ids]) => ids.includes(missionId)) || [])[0] || null;
export function Rod({ missions, ownerName }) {
  const byId = Object.fromEntries(missions.map(m => [m.missionId, m]));
  const current = missions.find(m => m.state !== 'Confirmed' && m.state !== 'Locked') || null;
  const kind = m => (m.state === 'Confirmed' ? 'done' : m === current ? 'now' : m.state === 'Locked' ? 'locked' : 'open');
  return (
    <figure className="rod" aria-label={(ownerName ? ownerName + ': ' : '') + 'the Rod, nine missions'}>
      {GROUPS.map(([title, ids]) => (
        <section key={title} className="rod-group">
          <h3>{title}</h3>
          <ol>
            {ids.flatMap(id => {
              const m = byId[id];
              if (!m) return [];
              const out = [
                <li key={id} className={'rod-st ' + kind(m)} aria-current={m === current ? 'step' : undefined}>
                  <span className="rod-dot" aria-hidden="true">{m.state === 'Confirmed' ? icons.check : m.no}</span>
                  <span className="rod-txt"><b>Mission {m.no}. {m.name}</b><small>{m.step}{!m.inApp && m.state !== 'Locked' ? ', not in the app yet' : ''}</small></span>
                  <span className="rod-state">{m.state}{m.final ? ' (final)' : ''}</span>
                </li>,
              ];
              if (m.checkpoint) out.push(
                <li key={id + 'cp'} className={'rod-cp ' + (m.state === 'Confirmed' ? 'done' : '')}>
                  <span className="rod-ring" aria-hidden="true" />
                  <span className="rod-txt"><b>Checkpoint {m.checkpoint}</b><small>{m.checkpoint === 3 ? 'The final scorecard' : 'Scorecard'}</small></span>
                </li>);
              return out;
            })}
          </ol>
        </section>
      ))}
    </figure>
  );
}

export const On = ({ d }) => (d ? <span className="nowrap">{fmtDate(d)}</span> : null);

// Back to Diamond from the /hackathon page leaves that page (D5-5).
export const diamondHref = () => (onHackathonPage() ? '/#/' : '#/');

// A JSON file the server made (an export), saved through the browser.
export function saveJson({ json, filename }) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Mission 5's handover test at a glance (A11, L19): the card it took, both logs as they grow, the days left and the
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
        <KV rows={[['Seat', c.seat_role], ['Decision it owns', c.decision_owned], ['Limit', c.limit_text], ['Escalation', `${c.escalation_condition ?? '–'}, to ${c.escalates_to ?? '–'}`]]} />
      </div>}
      <div className="g2">
        <div><p className="f">Observed Decisions ({h.observed.length})</p>{log(h.observed, 'obs_date', d => `${d.decision}: ${d.decided_by}`)}
          <p><a className="btn sm alt" href={recordHref('M5-G', null, ownerId)}>Open the Observed Decisions</a></p></div>
        <div><p className="f">Founder Override Log ({h.overrides.length})</p>{log(h.overrides, 'override_date', d => `${d.decision}: ${d.reason}`)}
          <p><a className="btn sm alt" href={recordHref('M5-F', null, ownerId)}>Open the Founder Override Log</a></p></div>
      </div>
      <p className="f" style={{ marginTop: 12 }}>Result</p>
      <KV rows={[['Seat result', r.seat_result ?? 'Worked out once both logs and the answer to stepping in are complete'], ['Decisions observed', r.decisions_observed ?? '–'],
        ['Decisions the seat made without the owner', r.decided_without_owner ?? '–'], ['Overrides logged', r.overrides_logged ?? '–'], ['Day 1 overrides', h.day1Overrides ?? '–'],
        ['The reason that came up most', r.most_common_reason ?? '–']]} />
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
