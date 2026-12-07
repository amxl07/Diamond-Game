// Gate decision (Stage 5 §3): the coach records a blind call before seeing the checklist, Pass is blocked before
// the earliest date and unless every condition is met, and a Not yet opens a 14-day re-check.
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, fmtWhen } from '../../lib/format.js';
import { Head, Load, Checks, Choices, Pill, useBusy, KV } from '../../components/ui.jsx';

export function Gate({ id }) {
  const q = useCall('gateView', { id });
  return <Load q={q} what="the gate">{d => <GateBody d={d} reload={q.reload} />}</Load>;
}

function GateBody({ d, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const g = d.gate;
  const [decision, setDecision] = useState('');
  const [reason, setReason] = useState('');
  const [minutes, setMinutes] = useState('');
  const ready = d.readiness && d.readiness.ready;
  const passBlocked = g.timeLocked ? 'Pass opens on ' + fmtDate(g.earliestDate) + ', the end of programme month for this gate.' : !ready ? 'Pass needs every condition met.' : '';
  return (
    <>
      <Head title={g.seal + ' gate'} back={['', 'Dashboard']} sub={<>{d.member.name}, {d.member.business}. <a href={'#/member/' + d.member.id}>Member file</a></>}>
        <Pill>{g.status}</Pill>
      </Head>
      <div className="split">
        <div className="stack">
          <section className="box">
            <KV rows={[['Earned by', g.earned], ['Earliest date', fmtDate(g.earliestDate)], g.recheckOn && ['Re-check on', fmtDate(g.recheckOn)], g.blindCall && ['Your blind call', g.blindCall]].filter(Boolean)} />
            {g.timeLocked && <p className="note" style={{ marginTop: 12 }}>This gate can’t pass before {fmtDate(g.earliestDate)}, however ready the work is.</p>}
          </section>
          {d.hidden ? (
            <section className="box">
              <h2>Your blind call first</h2>
              <p>From what you know of this member’s work, is the gate READY? Decide before you see the checklist. The pilot compares your calls with the system’s.</p>
              <div className="row">
                <button className="btn" disabled={busy} onClick={() => run(async () => { if (await act('blindCall', { id: g.id, call: 'READY' }, { ok: 'Blind call recorded.' })) reload(); })}>Ready</button>
                <button className="btn alt" disabled={busy} onClick={() => run(async () => { if (await act('blindCall', { id: g.id, call: 'NOT_READY' }, { ok: 'Blind call recorded.' })) reload(); })}>Not ready</button>
              </div>
            </section>
          ) : (
            <section className="box">
              <div className="row between"><h2 style={{ margin: 0 }}>Readiness</h2>{ready ? <Pill t="good">READY</Pill> : <Pill t="bad">NOT_READY</Pill>}</div>
              <Checks list={d.readiness.checks} />
              {g.blindCall && <p className="small mute" style={{ marginTop: 8 }}>Your blind call was {g.blindCall}. {(g.blindCall === 'READY') === ready ? 'It matches the system.' : 'It differs from the system.'}</p>}
            </section>
          )}
          <section className="box">
            <h3>Work behind this gate</h3>
            <ul className="ruled">{d.artefacts.map(a => <li key={a.id}><span className="grow">{a.name}</span><Pill>{a.status === 'Certified' ? a.result : a.status}</Pill></li>)}</ul>
          </section>
        </div>
        <aside className="stack">
          {g.status !== 'Certified' && d.hidden && <p className="note">The decision opens after your blind call. Pass stays blocked until the earliest date and until every condition is met.</p>}
          {g.status !== 'Certified' && !d.hidden && (
            <form className="box" onSubmit={e => { e.preventDefault(); run(async () => { if (await act('decideGate', { id: g.id, decision, reason, minutes: Number(minutes) }, { ok: decision === 'Pass' ? g.seal + ' seal earned. 25 points added.' : 'Not yet recorded. A re-check opens in 14 days.' })) reload(); }); }}>
              <h3>Your decision</h3>
              <Choices name="dec" value={decision} options={['Pass', 'Not yet']} onChange={setDecision} />
              {decision === 'Pass' && passBlocked && <p className="err">{passBlocked}</p>}
              {decision === 'Not yet' && <div className="field" style={{ marginTop: 12 }}><label className="f" htmlFor="gr">Reason</label><textarea id="gr" value={reason} onChange={e => setReason(e.target.value)} required rows={3} /></div>}
              <div className="field" style={{ marginTop: 12 }}><label className="f" htmlFor="gm">Minutes spent</label><input id="gm" type="number" min="1" max="600" value={minutes} onChange={e => setMinutes(e.target.value)} required style={{ maxWidth: 140 }} /></div>
              <button className="btn" disabled={busy || !decision || (decision === 'Pass' && !!passBlocked)}>{decision === 'Pass' ? 'Certify the seal' : 'Record the decision'}</button>
            </form>
          )}
          {d.seal && (
            <section className="note gold">
              <h3>{d.seal.name} seal</h3>
              <p className="small">Earned {fmtDate(d.seal.earnedOn)}. What was checked:</p>
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{d.seal.checked.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </section>
          )}
          {d.decisions.length > 0 && (
            <section className="box">
              <h3>Decisions</h3>
              <ul className="ruled small">{d.decisions.map(x => <li key={x.id}><span className="grow"><strong>{x.decision}</strong>{x.reason ? ': ' + x.reason : ''}<div className="mute">Blind call {x.blindCall || 'not used'}, system {x.systemReady ? 'READY' : 'NOT_READY'}</div></span><span className="mute tiny">{fmtWhen(x.at)}</span></li>)}</ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

export function ReadinessTable() {
  const q = useCall('readinessTable', {});
  return (
    <>
      <Head title="Members and gates" sub="Every assigned member against the seven gates. Open a member for their file, or a ready gate to decide it." />
      <Load q={q} what="the table">{d => (
        <div className="scroll">
          <table>
            <thead><tr><th>Member</th>{d.gates.map(g => <th key={g.id}>{g.seal}</th>)}</tr></thead>
            <tbody>
              {d.rows.map(r => (
                <tr key={r.memberId}>
                  <td className="col-name"><a href={'#/member/' + r.memberId} className="strong">{r.name}</a><div className="tiny mute">Year {r.year}</div></td>
                  {r.cells.map((c, i) => <td key={i}>{!c ? <span className="mute">–</span> : c.status === 'Certified' ? <Pill t="gold">Earned</Pill>
                    : c.status === 'Ready for review' ? <a href={'#/gate/' + c.id}><Pill t="wait">Ready</Pill></a>
                      : <span className="small" title={c.failing.join('\n')}>{c.failing.length} open</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}</Load>
    </>
  );
}
