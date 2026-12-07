// Leaderboard (Component 9): one board per intake year. Real names only with consent; otherwise "Member NN".
import { useState } from 'react';
import { useCall, useAct } from '../../lib/hooks.js';
import { Head, Load, Choices, useBusy, KV } from '../../components/ui.jsx';
import { fmtDate } from '../../lib/format.js';

export function Board({ viewer }) {
  const [year, setYear] = useState(null);
  const q = useCall('board', { year }, [year]);
  return (
    <>
      <Head title="Points board" sub="One board per intake year. Points come from certified work (Meets 10, Strong 15), seals (25) and the weekly habit (up to 5). Points are only ever added; held points show separately." />
      <Load q={q} what="the board">{d => (
        <>
          <div className="row" style={{ marginBottom: 14 }}>
            <label className="f" htmlFor="yr" style={{ margin: 0 }}>Intake year</label>
            <select id="yr" value={d.year} onChange={e => setYear(Number(e.target.value))} style={{ width: 'auto' }}>{d.years.map(y => <option key={y} value={y}>{y}–{String((y + 1) % 100).padStart(2, '0')}</option>)}</select>
          </div>
          <table className="board">
            <thead><tr><th style={{ width: 70 }}>Rank</th><th>Member</th><th className="r">Points</th></tr></thead>
            <tbody>
              {d.rows.map((r, i) => (
                <tr key={i} className={r.me ? 'you' : undefined}>
                  <td className="num">{r.rank}</td>
                  <td>{viewer !== 'member' && r.memberId ? <a href={'#/member/' + r.memberId}>{r.name}</a> : r.name}{r.me ? <span className="mute small"> (you)</span> : null}</td>
                  <td className="r num">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {viewer === 'member' && <p className="small mute" style={{ marginTop: 12 }}>Others see your real name only if you agree. Change it on <a href="#/profile">your profile</a>.</p>}
        </>
      )}</Load>
    </>
  );
}

export function Profile() {
  const q = useCall('profile', {});
  const act = useAct();
  const [busy, run] = useBusy();
  return (
    <>
      <Head title="Profile" />
      <Load q={q} what="your profile">{p => (
        <div className="split">
          <section className="box">
            <h2>{p.name}</h2>
            <KV rows={[['Business', p.business], ['City', p.city], ['Cohort', p.cohort], ['Coach', p.coach], ['Cluster partner', p.partner]]} />
            <h3 className="sect">Your years</h3>
            <ul className="ruled">{p.engagements.map(e => <li key={e.label}><span className="grow">{e.label}<span className="mute small"> from {fmtDate(e.startDate)}</span></span><span className="small mute">{e.display} on the board when unnamed</span><span className="pill">{e.status}</span></li>)}</ul>
          </section>
          <section className="box">
            <h2>Your name on the points board</h2>
            <p>Can other members in your intake see your real name on the board? If not, you appear as your member number. Your coach always sees your name.</p>
            <Choices name="consent" value={p.consent.leaderboard} options={['Yes', 'No']} labels={['Yes, show my name', 'No, show my number']}
              onChange={answer => run(async () => { if (await act('setConsent', { answer }, { ok: 'Saved.' })) q.reload(); })} />
            {p.consent.at && <p className="small mute" style={{ marginTop: 10 }}>Last changed {fmtDate(p.consent.at.slice(0, 10))}.</p>}
            {busy && <p className="small mute">Saving…</p>}
          </section>
        </div>
      )}</Load>
    </>
  );
}
