// One programme screen. The member logs and submits; the coach (or Admin) reads, notes and witnesses.
import { useState } from 'react';
import { ITEM_TYPES } from '@diamond/core/config/items.js';
import { useCall, useAct } from '../lib/hooks.js';
import { fmtDate, fmtWhen } from '../lib/format.js';
import { Head, Load, Checks, Ladder, Pill, useBusy, Empty } from '../components/ui.jsx';
import { ItemForm, ItemCard, plural, label } from '../components/items.jsx';
import { FlowPanel, OrderPanel, ReadinessPanel, WeeklyReport, CardCoverage } from '../components/panels.jsx';

const typesFor = sc => (sc.items && sc.items.length ? sc.items : Object.keys(ITEM_TYPES).filter(t => ITEM_TYPES[t].screen === sc.id)).filter(t => !ITEM_TYPES[t].system);

export function ScreenPage({ screenId, memberId, viewer }) {
  const q = useCall('screen', { screen: screenId, memberId });
  return <Load q={q} what="the screen">{d => <ScreenBody d={d} viewer={viewer} memberId={memberId} reload={q.reload} />}</Load>;
}

export function ScreenBody({ d, viewer, memberId, reload, embedded }) {
  const sc = d.screen;
  const editable = viewer === 'member' && d.editable;
  const items = d.items;
  const sens = d.computed.sensitivity || {};
  const back = viewer === 'member' ? ['steps', 'Steps'] : ['member/' + memberId, 'Member file'];
  const body = (
    <div className="split status-first">
      <div className="stack">
        {sc.id === 'decisions' && <CardCoverage steps={d.lists.flowSteps} cards={items.filter(i => i.type === 'card')} />}
        {sc.id === 'readiness' ? <ReadinessWork d={d} viewer={viewer} reload={reload} /> : null}
        {sc.id === 'freeze' && <FreezeNote d={d} />}
        {typesFor(sc).filter(t => !(sc.id === 'interviews' && t === 'statement')).map(t => (
          <TypeSection key={t} type={t} d={d} items={items} editable={editable} viewer={viewer} sens={sens} reload={reload} />
        ))}
      </div>
      <aside className="stack">
        <ArtefactPanel d={d} viewer={viewer} reload={reload} memberId={memberId} />
        {(d.computed.flow) && <FlowPanel flow={d.computed.flow} screen={sc.id} />}
        {d.computed.order && <OrderPanel order={d.computed.order} />}
        {d.computed.weekly && <WeeklyReport weekly={d.computed.weekly} />}
        {d.gate && <GatePanel gate={d.gate} step={d.step} />}
      </aside>
    </div>
  );
  if (embedded) {
    // Inside the review form: the work only, in one column. The review page shows status and the standard.
    return (
      <div className="stack">
        {sc.id === 'decisions' && <CardCoverage steps={d.lists.flowSteps} cards={items.filter(i => i.type === 'card')} />}
        {d.computed.flow && <FlowPanel flow={d.computed.flow} screen={sc.id} />}
        {d.computed.order && <OrderPanel order={d.computed.order} />}
        {d.computed.weekly && <WeeklyReport weekly={d.computed.weekly} />}
        {typesFor(sc).filter(t => !(sc.id === 'interviews' && t === 'statement')).map(t => (
          <TypeSection key={t} type={t} d={d} items={items} editable={false} viewer={viewer} sens={sens} reload={reload} />
        ))}
      </div>
    );
  }
  return (
    <>
      <Head title={sc.title} back={back} sub={<>{d.step.name}, {d.engagement.label}{d.engagement.status !== 'Active' ? ' (carried over)' : ''}</>} />
      <div className="note" style={{ marginBottom: 22, maxWidth: '78ch' }}><strong>What you do.</strong> {sc.does}<br /><strong>Done when.</strong> {sc.done}</div>
      {body}
    </>
  );
}

function TypeSection({ type, d, items, editable, viewer, sens, reload }) {
  const def = ITEM_TYPES[type];
  const mine = items.filter(i => i.type === type);
  const active = mine.filter(i => i.status !== 'Superseded'), old = mine.filter(i => i.status === 'Superseded');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const full = (def.single && active.length >= 1) || (def.max && active.length >= def.max);
  const statements = items.filter(i => i.type === 'statement');
  const done = () => { setAdding(false); setEditing(null); reload(); };
  return (
    <section>
      <div className="row between" style={{ marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>{def.single ? label(type) : plural(type)} <span className="h-note num">{def.single ? '' : active.length + (def.max ? ' of ' + def.max : '')}</span></h2>
        {editable && !full && !adding && <button className="btn sm alt" onClick={() => setAdding(true)}>{def.quick ? 'Log' : 'Add'} {label(type).toLowerCase()}</button>}
      </div>
      {adding && <ItemForm type={type} lists={d.lists} screen={d.screen.id} onDone={done} onCancel={() => setAdding(false)} />}
      {!active.length && !adding && <Empty>{editable ? `No ${plural(type).toLowerCase()} yet. ${def.quick ? 'Log' : 'Add'} the first with the button above.` : `Nothing logged yet.`}</Empty>}
      {active.map(it => editing === it.id
        ? <ItemForm key={it.id} type={type} item={it} lists={d.lists} screen={d.screen.id} onDone={done} onCancel={() => setEditing(null)} />
        : (
          <ItemCard key={it.id} it={it} viewer={viewer} editable={editable} lists={d.lists} onChanged={reload} sensitivity={sens[it.id]} onEdit={() => setEditing(it.id)}>
            {type === 'interview' && <Statements interview={it} list={statements.filter(s => s.data.interview === it.id)} d={d} editable={editable} viewer={viewer} reload={reload} />}
          </ItemCard>
        ))}
      {old.length > 0 && (
        <details style={{ marginTop: 6 }}>
          <summary className="small mute" style={{ cursor: 'pointer' }}>Replaced entries ({old.length}). Kept on the record.</summary>
          <div style={{ marginTop: 10 }}>{old.map(it => <ItemCard key={it.id} it={it} viewer={viewer} lists={d.lists} onChanged={reload} />)}</div>
        </details>
      )}
    </section>
  );
}

function Statements({ interview, list, d, editable, viewer, reload }) {
  const [adding, setAdding] = useState(false);
  const active = list.filter(s => s.status !== 'Superseded');
  return (
    <div style={{ marginTop: 10, paddingLeft: 12, borderLeft: '2px solid var(--line)' }}>
      {active.map(s => <blockquote key={s.id} style={{ margin: '6px 0', fontStyle: 'italic' }}>“{s.data.sentence}” {s.late ? <Pill t="wait">Late</Pill> : null}</blockquote>)}
      {!active.length && <p className="small mute">No verbatim sentence yet. Log at least one before locking.</p>}
      {editable && !interview.locked && (adding
        ? <ItemForm type="statement" lists={d.lists} screen="interviews" extra={{ interview: interview.id }} hide={['interview']} title="Log a verbatim sentence" onDone={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />
        : <button className="btn sm alt" onClick={() => setAdding(true)}>Add a verbatim sentence</button>)}
    </div>
  );
}

function ArtefactPanel({ d, viewer, reload, memberId }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const sc = d.screen, a = d.artefact;
  if (!sc.artefact) return null;
  const allOk = d.checks.every(c => c.ok);
  return (
    <section className="box">
      <h3>{a ? a.name : 'This screen’s work'}</h3>
      {sc.sharesArtefactWith && <p className="small mute">Reviewed together with “Costs, decisions, report gaps”.</p>}
      <Ladder status={a ? a.status : 'In progress'} round={a ? a.round : 1} result={a && a.result} />
      {a && a.result === 'Not Yet' && a.status === 'In progress' && <div className="note bad" style={{ marginTop: 12 }}><strong>Not Yet, from your coach.</strong> {a.coachNote}</div>}
      {a && a.status === 'Certified' && <p className="note gold" style={{ marginTop: 12 }}>Certified {a.result}{a.certifiedAt ? ' on ' + fmtDate(a.certifiedAt.slice(0, 10)) : ''}. Changes now go in as correction notes.</p>}
      {(!a || a.status === 'In progress') && (
        <>
          <p className="f" style={{ marginTop: 14 }}>Before you submit</p>
          <Checks list={d.checks} />
        </>
      )}
      {viewer === 'member' && (!a || a.status === 'In progress') && d.engagement && (
        <button className="btn" style={{ marginTop: 12 }} disabled={busy || !allOk} onClick={() => run(async () => { if (await act('submitArtefact', { id: a ? a.id : undefined, screen: sc.id }, { ok: 'Submitted. It is locked while it waits for review.' })) reload(); })}>
          Submit for review
        </button>
      )}
      {viewer === 'member' && a && a.status === 'Ready for review' && (
        a.openedAt ? <p className="small" style={{ marginTop: 12 }}>Your coach started the review on {fmtWhen(a.openedAt)}. It can no longer be withdrawn.</p>
          : <><p className="small" style={{ marginTop: 12 }}>Waiting for your coach. You can withdraw it until they start the review.</p>
            <button className="btn alt" disabled={busy} onClick={() => run(async () => { if (await act('withdrawArtefact', { id: a.id }, { ok: 'Withdrawn. It is back In progress.' })) reload(); })}>Withdraw</button></>
      )}
      {viewer === 'coach' && a && a.status === 'Ready for review' && <a className="btn" style={{ marginTop: 12 }} href={'#/review/' + a.id}>Open the review</a>}
      {a && a.history && a.history.length > 1 && (
        <details style={{ marginTop: 12 }}>
          <summary className="small" style={{ cursor: 'pointer' }}>History</summary>
          <ul className="ruled small" style={{ marginTop: 8 }}>{a.history.map((h, i) => <li key={i}><span className="grow">{h.status}{h.why ? ': ' + h.why : ''}</span><span className="mute tiny">{fmtWhen(h.at)}</span></li>)}</ul>
        </details>
      )}
    </section>
  );
}

function GatePanel({ gate, step }) {
  return (
    <section className="box">
      <h3>Gate: {step.name}</h3>
      <p className="small mute">Earliest date {fmtDate(gate.earliestDate)}. {gate.status === 'Certified' ? 'Seal earned.' : gate.systemReady ? 'Every condition is met. Your coach decides.' : 'Your coach decides once every condition is met.'}</p>
      <p><Pill>{gate.status}</Pill>{gate.recheckOn ? <span className="small"> Re-check on {fmtDate(gate.recheckOn)}</span> : null}</p>
      <Checks list={gate.checklist} compact />
    </section>
  );
}

function FreezeNote({ d }) {
  return (
    <section className="panel">
      <h2>Review against the baseline</h2>
      <p>Your coach certifies the freeze at the gate. When it passes, your real flow steps become the steps for decision cards.</p>
      {d.lists.flowSteps.length > 0 && <><p className="f">Flow steps</p><ol>{d.lists.flowSteps.map(s => <li key={s}>{s}</li>)}</ol></>}
    </section>
  );
}

function ReadinessWork({ d, viewer, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const r = d.computed.readiness;
  return (
    <section>
      <ReadinessPanel r={r} />
      {viewer === 'member' && d.editable && (
        <button className="btn" style={{ marginTop: 12 }} disabled={busy || !!r.recheckFrom} onClick={() => run(async () => { if (await act('runReadiness', {}, { ok: x => 'Readiness check recorded: ' + x.result + '.' })) reload(); })}>Run the readiness check</button>
      )}
      <p className="help" style={{ marginTop: 8 }}>Each run is recorded. A NOT_READY opens a re-check after 14 days.</p>
    </section>
  );
}
