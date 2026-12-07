// Computed panels: numbers the system works out from the logged entries, never typed in (Stage 3).
import { fmtRupees, fmtDate, fmtWhen } from '../lib/format.js';
import { Checks, Pill, KV } from './ui.jsx';

const n2 = x => (x == null ? '–' : (Math.round(x * 100) / 100).toFixed(2));

export function FlowPanel({ flow, screen }) {
  if (!flow) return null;
  return (
    <section className="panel">
      <h3>{screen === 'flowmap' ? 'Failure groups' : 'Runs against the baseline'}</h3>
      {screen === 'flowmap' && (flow.groups.length ? (
        <div className="scroll"><table>
          <thead><tr><th>Group</th><th className="r">Events</th><th className="r">Different days</th><th>Enough to map</th></tr></thead>
          <tbody>{flow.groups.map(g => <tr key={g.name}><td>{g.name}</td><td className="r num">{g.events}</td><td className="r num">{g.days}</td><td>{g.ok ? <Pill t="good">Yes</Pill> : <Pill t="wait">Needs 3 events on 2+ days</Pill>}</td></tr>)}</tbody>
        </table></div>
      ) : <p className="mute">Groups appear as you log breakdown events.</p>)}
      <KV rows={[
        ['Live runs', flow.runs], ['Breakdown events', flow.events],
        ['Events per run, before the fix', n2(flow.baselinePerTxn)],
        screen !== 'flowmap' && ['Events per transaction, with the fix', n2(flow.afterPerTxn)],
        screen !== 'flowmap' && ['Fix runs', flow.fixruns],
        screen !== 'flowmap' && ['Cycles', flow.cycles],
        screen !== 'flowmap' && ['Working days covered', flow.span],
        screen !== 'flowmap' && ['Clean window (last 10 working days)', flow.cleanWindow ? 'Yes' : 'Not yet'],
        screen !== 'flowmap' && ['Every run witnessed', flow.allWitnessed ? 'Yes' : 'Not yet'],
        screen !== 'flowmap' && ['Unwitnessed founder rescue', flow.unwitnessedRescue ? 'Yes, this blocks the freeze' : 'None']
      ].filter(Boolean)} />
    </section>
  );
}

export function OrderPanel({ order }) {
  if (!order) return null;
  return (
    <section className="panel">
      <h3>Flow Profit Ratio</h3>
      <div className="row" style={{ alignItems: 'flex-end', gap: 28, marginBottom: 12 }}>
        <div className="stat"><span className="lbl">This order</span><span className="big">{order.fprText}{order.fpr != null && <span style={{ fontSize: '.5em' }}>%</span>}</span></div>
      </div>
      <KV rows={[['Revenue excluding GST', fmtRupees(order.revenue)], ['Costs counted', fmtRupees(order.totalCost)], ['Cost entries', order.costs], ['Hidden costs found', order.hidden], ['Excluded, with reasons', order.excluded]]} />
      <p className="help" style={{ marginTop: 10 }}>Calculated as (revenue − counted costs) ÷ revenue, cut to two decimals. Never rounded up.</p>
    </section>
  );
}

export function ReadinessPanel({ r }) {
  if (!r) return null;
  return (
    <section className="panel">
      <h3>The five conditions</h3>
      <Checks list={r.checks} />
      <p style={{ marginTop: 10 }}>{r.ready ? <Pill t="good">READY if checked now</Pill> : <Pill t="bad">NOT_READY if checked now</Pill>}</p>
      {r.last && <p className="small mute">Last check: {r.last.result}, {fmtWhen(r.last.at)}.</p>}
      {r.recheckFrom && <p className="note">The re-check opens on {fmtDate(r.recheckFrom)}, 14 days after a NOT_READY.</p>}
    </section>
  );
}

export function WeeklyReport({ weekly }) {
  if (!weekly || !weekly.length) return null;
  return (
    <section className="panel">
      <h3>Weekly deviation report</h3>
      {weekly.map(l => (
        <div key={l.loop} style={{ marginBottom: 14 }}>
          <p><strong>{l.signal}</strong> <span className="mute small">{l.deviations} deviations, {l.reviews} reviews, {l.reviewed} reviewed by your Cluster partner</span></p>
          {l.weeks.length ? (
            <div className="hbars">
              {l.weeks.slice(0, 8).map(w => [
                <span key={'a' + w.week} className="mute nowrap">Week of {fmtDate(w.week)}</span>,
                <span key={'b' + w.week} className="meter plain"><i style={{ width: Math.min(100, w.count * 20) + '%' }} /></span>,
                <span key={'c' + w.week} className="num">{w.count}</span>
              ])}
            </div>
          ) : <p className="mute small">No deviations yet.</p>}
        </div>
      ))}
    </section>
  );
}

export function CardCoverage({ steps, cards }) {
  if (!steps || !steps.length) return <section className="note">Flow steps are generated when your flow is frozen (Flow Frozen seal). Decision cards follow them.</section>;
  const seat = s => cards.find(c => c.status !== 'Superseded' && c.data.step === s);
  return (
    <section className="panel">
      <h3>Seats by flow step</h3>
      <ul className="ruled">
        {steps.map(s => { const c = seat(s); return <li key={s}><span className="grow">{s}</span>{c ? <strong>{c.data.seat}</strong> : <Pill t="bad">No card yet</Pill>}</li>; })}
      </ul>
    </section>
  );
}
