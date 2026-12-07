// Coach dashboard (Component 8, Stage 7 §2), in Steady: one next step (the oldest review waiting, else a gate that is
// READY), then the alerts, the review queue in two tiers, gates, spot-checks, CA figures to enter, the load and where
// the cohort is.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, sayDates, plural } from '../../lib/format.js';
import { Load, Pill, Tabs, Empty, useBusy, Dialog, greeting } from '../../components/ui.jsx';
import { NextStep, StatPair } from '../../components/steady.jsx';
import { icons } from '../../components/icons.jsx';

const waiting = n => (n ? 'waiting ' + plural(n, 'day') : 'sent today');

// The coach's next step: the review at the front of the queue (oldest first, rounds 1 and 2 before later ones), else
// a gate that is READY and can pass now, else nothing.
function nextStep(d) {
  const x = d.queue[0];
  if (x) {
    const rest = d.queue.length - 1;
    return {
      title: `${x.member}’s ${x.name}, ${waiting(x.waitingDays)}`,
      why: `Round ${x.round}. ${rest ? plural(rest, 'more review') + ' waiting after it.' : 'Nothing else is waiting for review.'}`,
      main: { label: x.started ? 'Continue the review' : 'Review it', href: '#/review/' + x.id },
      second: { label: 'Member file', href: '#/member/' + x.memberId },
    };
  }
  const g = d.gates.find(x => !x.timeLocked);
  if (g) return { title: `${g.member}: ${g.seal} gate is READY`, why: 'Pass certifies the seal. Not yet opens a re-check in 14 days.', main: { label: 'Decide the gate', href: '#/gate/' + g.id } };
  return { title: 'Nothing is waiting for your review', why: 'Work your members send for review, and gates that are READY, show here first.', main: { label: 'Open your members', href: '#/readiness' } };
}

export function CoachHome() {
  const q = useCall('coachHome', {});
  const [tier, setTier] = useState(1);
  return (
    <Load q={q} what="your dashboard">{d => {
      const over = d.load.hours > d.load.capacity;
      const t1 = d.queue.filter(x => x.tier === 1), t2 = d.queue.filter(x => x.tier === 2);
      const list = tier === 1 ? t1 : t2;
      return (
        <div className="home">
          <header className="home-head">
            <h1>{greeting()}, {d.name.split(' ')[0]}</h1>
            <p className="sub">{plural(d.load.members, 'member')} assigned to you.</p>
          </header>
          <NextStep {...nextStep(d)} />

          <div className="home-cols">
            <div className="hc-main stack">
              {d.alerts.length > 0 && (
                <section className="box upnext" aria-labelledby="alerts">
                  <h2 id="alerts">Alerts</h2>
                  {d.alerts.map((a, i) => (
                    <div key={i} className={'todo' + (a.tone === 'flag' ? ' bad' : '')}>
                      <span className="tic">{a.tone === 'flag' ? icons.alert : icons.bell}</span>
                      <p>{sayDates(a.text)}</p>
                      <a className="btn sm alt" href={'#/' + a.go}>Open</a>
                    </div>
                  ))}
                </section>
              )}

              <section className="box" aria-labelledby="queue">
                <h2 id="queue">Review queue</h2>
                <Tabs value={tier} onChange={setTier} tabs={[[1, 'Rounds 1 and 2', t1.length], [2, 'Round 3 and later', t2.length]]} />
                {tier === 2 && <p className="help">Work back for a third round or more. It waits behind first and second rounds.</p>}
                {list.length ? (
                  <ul className="ruled tight">
                    {list.map(x => (
                      <li key={x.id}>
                        <div className="grow"><a href={'#/review/' + x.id} className="strong">{x.name}</a><div className="small mute">{x.member}, round {x.round}</div></div>
                        {x.started ? <Pill t="wait">Started</Pill> : null}
                        <span className={'small nowrap ' + (x.waitingDays > 5 ? 'ink-bad' : 'mute')}>{x.waitingDays ? plural(x.waitingDays, 'day') + ' waiting' : 'Today'}</span>
                      </li>
                    ))}
                  </ul>
                ) : <Empty>{tier === 1 ? 'Nothing waiting here. First and second rounds show here when members send work.' : 'Nothing waiting here. Work back for a third round shows here.'}</Empty>}
              </section>

              <section className="box" aria-labelledby="gates">
                <h2 id="gates">Gates ready for your decision</h2>
                {d.gates.length ? (
                  <ul className="ruled tight">
                    {d.gates.map(g => <li key={g.id}><div className="grow"><a href={'#/gate/' + g.id} className="strong">{g.seal}</a><div className="small mute">{g.member}</div></div>{g.timeLocked ? <Pill t="">Pass opens {fmtDate(g.earliestDate)}</Pill> : <Pill t="wait">Ready</Pill>}</li>)}
                  </ul>
                ) : <Empty>No gate is READY yet. A gate shows here once every condition is met.</Empty>}
              </section>
            </div>

            <div className="hc-side stack">
              <StatPair items={[
                { value: d.queue.length, label: 'Reviews waiting', note: plural(d.gates.length, 'gate') + ' READY' },
                { value: d.load.hours, of: d.load.capacity + ' h', label: 'This week’s load', note: over ? <span className="ink-bad">Over capacity. Ask Admin to rebalance.</span> : 'Estimated hours' },
              ]} />
              {d.caFigures.length > 0 && (
                <section className="box">
                  <h2>CA figures to enter</h2>
                  <ul className="ruled tight">{d.caFigures.map(c => <li key={c.readingId}><span className="grow">{c.member}, FY {c.fy}<div className="small mute">Statement in {fmtDate(c.receivedOn)}</div></span><a className="btn sm alt" href={'#/npr/' + c.memberId}>Enter</a></li>)}</ul>
                </section>
              )}
              <section className="box">
                <h2>Where your members are</h2>
                {d.map.length ? (
                  <div className="hbars">
                    {d.map.map(m => [
                      <span key={'a' + m.stage}>{m.stage}</span>,
                      <span key={'b' + m.stage} className="meter plain" title={`${m.n} of ${d.load.members} members working on ${m.stage}`}><i style={{ width: (m.n / Math.max(1, d.load.members)) * 100 + '%' }} /></span>,
                      <span key={'c' + m.stage} className="num">{m.n}</span>
                    ])}
                  </div>
                ) : <p className="small mute">No active members.</p>}
                <p className="small" style={{ margin: '16px 0 0' }}><a href="#/readiness">See every gate for every member</a></p>
              </section>
            </div>
            <div className="hc-more stack">
              <section className="box" aria-labelledby="spot">
                <h2 id="spot">Spot-checks</h2>
                <p className="help">Two logs per step are picked for you when work is submitted. Check each against the member’s notes, recording or register.</p>
                <SpotChecks list={d.spot} reload={q.reload} />
              </section>
            </div>
          </div>
        </div>
      );
    }}</Load>
  );
}

function SpotChecks({ list, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [concern, setConcern] = useState(null);
  const [note, setNote] = useState('');
  if (!list.length) return <Empty>No spot-checks waiting. New ones are picked when members submit work.</Empty>;
  return (
    <>
      <ul className="ruled tight">
        {list.map(s => (
          <li key={s.ledgerId}>
            <div className="grow"><strong>{s.item}</strong>: {s.summary}<div className="small mute">{s.member}, {s.step}{s.eventDate ? ', ' + fmtDate(s.eventDate) : ''}. <a href={'#/member/' + s.memberId}>Member file</a></div></div>
            <div className="row" style={{ gap: 6 }}>
              <button className="btn sm alt" disabled={busy} onClick={() => run(async () => { if (await act('spotCheck', { ledgerId: s.ledgerId, result: 'Confirmed' }, { ok: 'Confirmed.' })) reload(); })}>Confirm</button>
              <button className="btn sm quiet" onClick={() => { setConcern(s); setNote(''); }}>Concern</button>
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
