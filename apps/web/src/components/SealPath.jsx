import * as config from '@diamond/core/config/programme.js';
import { fmtShort, fmtDate } from '../lib/format.js';

// The year path: twelve ruled months at true scale, each seal entered as a dated mark at the end of its month.
// Brass = earned. Red outline = the next one. Grey = later. A gate carried from last year sits before month 1.
const W = 1000, PAD = 14, COL = (W - PAD * 2) / 12;
const monthName = (start, i) => { const d = new Date(start + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + i); return d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }); };
const stepName = id => (config.STEPS.find(s => s.id === id) || {}).name;

function Diamond({ x, y, r, g }) {
  const d = `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`;
  if (g.status === 'Certified') return <path d={d} fill="var(--brass)" stroke="var(--brass)" strokeWidth="2" />;
  if (g.status === 'Ready for review') return <path d={d} fill="var(--ochrebg)" stroke="var(--ochre)" strokeWidth="2.5" />;
  if (g.next) return <path d={d} fill="var(--bg)" stroke="var(--red)" strokeWidth="3" />;
  return <path d={d} fill="var(--bg)" stroke="var(--rule2)" strokeWidth="2" />;
}
const xOf = g => (g.carried ? PAD : PAD + g.month * COL);
const todayX = (start, today) => {
  if (!start || !today) return null;
  const days = (Date.parse(today) - Date.parse(start)) / 86400000;
  return Math.max(PAD, Math.min(W - PAD, PAD + (days / 365.25) * 12 * COL));
};
const whenText = g => g.status === 'Certified' ? 'Earned ' + fmtShort(g.earnedOn) : g.status === 'Ready for review' ? 'Ready, coach to decide' : g.notBefore ? 'Not before ' + fmtShort(g.earliestDate) : g.recheckOn ? 'Re-check ' + fmtShort(g.recheckOn) : 'Open since ' + fmtShort(g.earliestDate);

export function SealPath({ path, start, today, label }) {
  const sorted = [...path].sort((a, b) => xOf(a) - xOf(b));
  const tx = todayX(start, today);
  return (
    <figure className="path" style={{ margin: 0 }}>
      <svg className="path-svg path-wide" viewBox={`0 0 ${W} 192`} role="img" aria-label={label || 'The year path'}>
        <line x1={PAD} y1="122" x2={W - PAD} y2="122" stroke="var(--rule2)" strokeWidth="2" />
        {tx != null && <line x1={PAD} y1="122" x2={tx} y2="122" stroke="var(--ink)" strokeWidth="3.5" />}
        {Array.from({ length: 13 }, (_, i) => <line key={i} x1={PAD + i * COL} y1="112" x2={PAD + i * COL} y2="132" stroke="var(--rule2)" strokeWidth="1" />)}
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} fontSize="13" textAnchor="middle">
            <text x={PAD + (i + .5) * COL} y="152" fill="var(--ink)" style={{ fontSize: 14, fontWeight: 600 }}>{i + 1}</text>
            <text x={PAD + (i + .5) * COL} y="168" fill="var(--mute)">{monthName(start, i)}</text>
          </g>
        ))}
        {tx != null && (
          <g>
            <path d={`M${tx} 132l-6 10h12z`} fill="var(--red)" />
            <text x={Math.min(Math.max(tx, 40), W - 40)} y="188" textAnchor="middle" fontSize="13" fill="var(--red)" fontWeight="600">Today, {fmtShort(today)}</text>
          </g>
        )}
        {sorted.map((g, i) => {
          const x = xOf(g), top = i % 2 ? 54 : 22;
          const anchor = x > W - 90 ? 'end' : x < 90 ? 'start' : 'middle';
          const lx = anchor === 'end' ? x + 6 : anchor === 'start' ? x - 6 : x;
          return (
            <g key={g.id}>
              <line x1={x} y1={top + 22} x2={x} y2="110" stroke={g.status === 'Certified' ? 'var(--brassln)' : 'var(--rule)'} strokeDasharray={g.status === 'Certified' ? '' : '3 3'} />
              <text x={lx} y={top} textAnchor={anchor} fontSize="15" fill={g.status === 'Certified' ? 'var(--brass)' : g.next ? 'var(--red)' : 'var(--ink)'} style={{ fontFamily: 'Marcellus, serif', fontSize: 16 }}>{g.seal}</text>
              <text x={lx} y={top + 16} textAnchor={anchor} fontSize="12.5" fill="var(--mute)">{g.carried ? 'Carried over' : whenText(g)}</text>
              <Diamond x={x} y={122} r={g.next || g.status === 'Certified' ? 11 : 9} g={g} />
            </g>
          );
        })}
      </svg>
      <svg className="path-svg path-narrow" viewBox="0 0 360 74" role="img" aria-label={label || 'The year path'}>
        <line x1="10" y1="30" x2="350" y2="30" stroke="var(--rule2)" strokeWidth="2" />
        {tx != null && <line x1="10" y1="30" x2={10 + (tx - PAD) * 340 / (W - PAD * 2)} y2="30" stroke="var(--ink)" strokeWidth="3.5" />}
        {Array.from({ length: 12 }, (_, i) => <text key={i} x={10 + (i + .5) * 340 / 12} y="60" textAnchor="middle" fontSize="12" fill="var(--mute)">{i + 1}</text>)}
        {Array.from({ length: 13 }, (_, i) => <line key={'t' + i} x1={10 + i * 340 / 12} y1="24" x2={10 + i * 340 / 12} y2="36" stroke="var(--rule2)" />)}
        {sorted.map(g => <Diamond key={g.id} x={g.carried ? 10 : 10 + g.month * 340 / 12} y={30} r={g.next || g.status === 'Certified' ? 8 : 6.5} g={g} />)}
        {tx != null && <path d={`M${10 + (tx - PAD) * 340 / (W - PAD * 2)} 38l-5 8h10z`} fill="var(--red)" />}
      </svg>
      <ol className="path-list">
        {[...path].sort((a, b) => (a.earliestDate < b.earliestDate ? -1 : 1)).map(g => (
          <li key={g.id} className={g.status === 'Certified' ? 'earned' : g.next ? 'next' : ''}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><Diamond x={12} y={12} r={8} g={g} /></svg>
            <div>
              <span className="seal">{g.seal}</span>
              <span className="mute small stepname"> {stepName(g.step)}{g.carried ? ', carried from last year' : ''}</span>
            </div>
            <span className="when">{g.status === 'Certified' ? 'Earned ' + fmtDate(g.earnedOn) : whenText(g)}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

// The mark used in the brand and on certificates: a diamond, cut as a ledger rule.
export const Mark = ({ size = 22 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M12 2l10 10-10 10L2 12z" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M2 12h20" stroke="currentColor" strokeWidth="1.4" /></svg>
);
