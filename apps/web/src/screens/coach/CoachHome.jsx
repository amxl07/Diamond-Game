// Coach dashboard (Component 8, Stage 7 §2): the review queue in two tiers, gates that are READY, alerts,
// spot-checks, CA figures to enter, the load meter and where the cohort is.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate } from '../../lib/format.js';
import { Head, Load, Pill, Tabs, Empty, useBusy, Dialog } from '../../components/ui.jsx';

export function CoachHome() {
  const q = useCall('coachHome', {});
  const [tier, setTier] = useState(1);
  return (
    <Load q={q} what="your dashboard">{d => {
      const over = d.load.hours > d.load.capacity;
      const t1 = d.queue.filter(x => x.tier === 1), t2 = d.queue.filter(x => x.tier === 2);
      const list = tier === 1 ? t1 : t2;
      return (
        <>
          <Head title={d.name} sub={`${d.load.members} members assigned to you.`}>
            <div className="stat" style={{ minWidth: 240 }}>
              <span className="lbl">This week’s load</span>
              <span className="big" style={{ fontSize: 34 }}>{d.load.hours}<span className="mute" style={{ fontSize: '.5em' }}> of {d.load.capacity} h</span></span>
              <span className={'meter' + (over ? ' over' : '')} title={`${d.load.hours} hours estimated, capacity ${d.load.capacity}`}><i style={{ width: Math.min(100, d.load.hours / d.load.capacity * 100) + '%' }} /></span>
              {over && <span className="small" style={{ color: 'var(--red)' }}>Over capacity. Ask Admin to rebalance.</span>}
            </div>
          </Head>

          {d.alerts.length > 0 && (
            <section className="box" style={{ marginBottom: 22 }}>
              <h2>Alerts</h2>
              <ul className="ruled">
                {d.alerts.map((a, i) => <li key={i}><span className={'dot ' + (a.tone === 'flag' ? 'red' : 'ochre')} aria-hidden="true" /><span className="grow">{a.text}</span><a className="btn sm quiet" href={'#/' + a.go}>Open</a></li>)}
              </ul>
            </section>
          )}

          <div className="split">
            <section>
              <h2>Review queue</h2>
              <Tabs value={tier} onChange={setTier} tabs={[[1, 'Rounds 1 and 2', t1.length], [2, 'Round 3 and later', t2.length]]} />
              {tier === 2 && <p className="help">Work back for a third round or more. It waits behind first and second rounds.</p>}
              {list.length ? (
                <ul className="ruled">
                  {list.map(x => (
                    <li key={x.id}>
                      <div className="grow"><a href={'#/review/' + x.id} style={{ fontWeight: 600 }}>{x.name}</a><div className="small mute">{x.member}, round {x.round}</div></div>
                      {x.started ? <Pill t="ochre">Started</Pill> : null}
                      <span className={'small nowrap' + (x.waitingDays > 5 ? '' : ' mute')} style={x.waitingDays > 5 ? { color: 'var(--red)' } : null}>{x.waitingDays ? x.waitingDays + (x.waitingDays === 1 ? ' day' : ' days') + ' waiting' : 'Today'}</span>
                    </li>
                  ))}
                </ul>
              ) : <Empty>Nothing waiting here.</Empty>}

              <h2 className="sect">Gates ready for your decision</h2>
              {d.gates.length ? (
                <ul className="ruled">
                  {d.gates.map(g => <li key={g.id}><div className="grow"><a href={'#/gate/' + g.id} style={{ fontWeight: 600 }}>{g.seal}</a><div className="small mute">{g.member}</div></div>{g.timeLocked ? <Pill t="">Pass opens {fmtDate(g.earliestDate)}</Pill> : <Pill t="ochre">Ready</Pill>}</li>)}
                </ul>
              ) : <Empty>No gate is READY yet.</Empty>}

              <h2 className="sect">Spot-checks</h2>
              <p className="help">Two logs per step are picked for you when work is submitted. Check each against the member’s notes, recording or register.</p>
              <SpotChecks list={d.spot} reload={q.reload} />
            </section>

            <aside className="stack">
              {d.caFigures.length > 0 && (
                <section className="box">
                  <h3>CA figures to enter</h3>
                  <ul className="ruled">{d.caFigures.map(c => <li key={c.readingId}><span className="grow">{c.member}, FY {c.fy}<div className="small mute">Statement in {fmtDate(c.receivedOn)}</div></span><a className="btn sm" href={'#/npr/' + c.memberId}>Enter</a></li>)}</ul>
                </section>
              )}
              <section className="box">
                <h3>Where your members are</h3>
                {d.map.length ? (
                  <div className="hbars" style={{ marginTop: 10 }}>
                    {d.map.map(m => [
                      <span key={'a' + m.stage}>{m.stage}</span>,
                      <span key={'b' + m.stage} className="meter" title={`${m.n} of ${d.load.members} members working on ${m.stage}`}><i style={{ width: (m.n / Math.max(1, d.load.members)) * 100 + '%' }} /></span>,
                      <span key={'c' + m.stage} className="num">{m.n}</span>
                    ])}
                  </div>
                ) : <p className="small mute">No active members.</p>}
                <p className="small" style={{ marginTop: 14 }}><a href="#/readiness">See every gate for every member</a></p>
              </section>
            </aside>
          </div>
        </>
      );
    }}</Load>
  );
}

function SpotChecks({ list, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [concern, setConcern] = useState(null);
  const [note, setNote] = useState('');
  if (!list.length) return <Empty>No spot-checks waiting.</Empty>;
  return (
    <>
      <ul className="ruled">
        {list.map(s => (
          <li key={s.ledgerId}>
            <div className="grow"><strong>{s.item}</strong>: {s.summary}<div className="small mute">{s.member}, {s.step}{s.eventDate ? ', ' + fmtDate(s.eventDate) : ''}. <a href={'#/member/' + s.memberId}>Member file</a></div></div>
            <div className="row" style={{ gap: 6 }}>
              <button className="btn sm brass" disabled={busy} onClick={() => run(async () => { if (await act('spotCheck', { ledgerId: s.ledgerId, result: 'Confirmed' }, { ok: 'Confirmed.' })) reload(); })}>Confirmed</button>
              <button className="btn sm alt" onClick={() => { setConcern(s); setNote(''); }}>Concern</button>
            </div>
          </li>
        ))}
      </ul>
      {concern && (
        <Dialog title="Record a concern" onClose={() => setConcern(null)}>
          <p className="small">{concern.item}: {concern.summary}</p>
          <p className="help">This opens an integrity concern. Points earned on this lineage are held until it is settled.</p>
          <form onSubmit={e => { e.preventDefault(); run(async () => { if (await act('spotCheck', { ledgerId: concern.ledgerId, result: 'Concern', note }, { ok: 'Concern recorded.' })) { setConcern(null); reload(); } }); }}>
            <label className="f" htmlFor="sc">What did not match?</label>
            <textarea id="sc" value={note} onChange={e => setNote(e.target.value)} required />
            <div className="row" style={{ marginTop: 10 }}><button className="btn" disabled={busy}>Record concern</button><button type="button" className="btn quiet" onClick={() => setConcern(null)}>Cancel</button></div>
          </form>
        </Dialog>
      )}
    </>
  );
}
