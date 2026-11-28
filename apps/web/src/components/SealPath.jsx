import * as config from '@diamond/core/config/programme.js';
import { fmtShort, fmtDate } from '../lib/format.js';
import { icons } from './icons.jsx';
export { Mark } from './icons.jsx';

// The year path: twelve months at true scale, each seal marked at the end of its month.
// Gold = earned. Blue ring = the next one. Amber = ready, the coach decides. Grey = later.
// A gate carried from last year sits at the start of the track.
const monthDate = (start, i) => { const d = new Date(start + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + i); return d; };
const monthName = (start, i) => monthDate(start, i).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }).slice(0, 3);
const stepName = id => (config.STEPS.find(s => s.id === id) || {}).name;
const kind = g => (g.status === 'Certified' ? 'earned' : g.status === 'Ready for review' ? 'ready' : g.next ? 'next' : '');
const pos = g => (g.carried ? 0 : g.month) / 12 * 100;
const whenText = g => g.status === 'Certified' ? 'Earned ' + fmtShort(g.earnedOn) : g.status === 'Ready for review' ? 'Ready, coach to decide' : g.notBefore ? 'From ' + fmtShort(g.earliestDate) : g.recheckOn ? 'Re-check ' + fmtShort(g.recheckOn) : 'Open since ' + fmtShort(g.earliestDate);
const MarkIcon = ({ g }) => <span className={'yp-mark ' + kind(g)}>{g.status === 'Certified' ? icons.check : g.status === 'Ready for review' ? icons.clock : null}</span>;

export function SealPath({ path, start, today, label }) {
  const elapsed = start && today ? Math.max(0, Math.min(100, (Date.parse(today) - Date.parse(start)) / 86400000 / 365.25 * 100)) : 0;
  const curMonth = Math.min(11, Math.floor(elapsed / 100 * 12));
  const sorted = [...path].sort((a, b) => pos(a) - pos(b));
  const seen = {};
  return (
    <figure className="yp" aria-label={label || 'The year path'}>
      <div className="yp-track" aria-hidden="true">
        <div className="yp-rail"><div className="yp-fill" style={{ width: elapsed + '%' }} /></div>
        {Array.from({ length: 11 }, (_, i) => <span key={i} className="yp-tick" style={{ left: ((i + 1) / 12 * 100) + '%' }} />)}
        {start && today && <span className="yp-today" style={{ left: elapsed + '%' }} />}
        {sorted.map(g => {
          const p = pos(g); const up = seen[p]; seen[p] = true;
          return <span key={g.id} className={'yp-mark ' + kind(g) + (up ? ' up' : '')} style={{ left: p + '%' }} title={g.seal}>{g.status === 'Certified' ? icons.check : g.status === 'Ready for review' ? icons.clock : null}</span>;
        })}
      </div>
      <div className="yp-months" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => <span key={i} className={i === curMonth && elapsed < 100 ? 'cur' : ''}><i>{monthName(start, i)}</i><b>{monthName(start, i)[0]}</b></span>)}
      </div>
      <ol className="yp-list">
        {[...path].sort((a, b) => (a.earliestDate < b.earliestDate ? -1 : 1)).map(g => (
          <li key={g.id} className={kind(g)}>
            <MarkIcon g={g} />
            <div><b>{g.seal}</b><span className="step">{stepName(g.step)}{g.carried ? ', carried from last year' : ''}</span></div>
            <span className="when">{g.status === 'Certified' ? 'Earned ' + fmtDate(g.earnedOn) : whenText(g)}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
