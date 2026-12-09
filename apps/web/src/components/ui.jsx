import { useEffect, useRef, useState } from 'react';
import { tone, fmtDate } from '../lib/format.js';
import { icons } from './icons.jsx';

export const Pill = ({ children, t }) => <span className={'pill ' + (t ?? tone(children))}>{children}</span>;

export function Head({ title, sub, children, back }) {
  return (
    <div className="head">
      <div className="grow">
        {back && <a className="back" href={'#/' + back[0]}>{icons.back}{back[1]}</a>}
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  );
}

// Loading: the shape of a page, shimmering, with the words for screen readers.
export const Loading = ({ what }) => (
  <div className="skel-wrap" role="status" aria-live="polite">
    <span className="sr">Opening {what || 'the page'}…</span>
    <div className="skel h1" /><div className="skel line" />
    <div className="skel-row"><div className="skel card" /><div className="skel card" /><div className="skel card" /></div>
    <div className="skel card" style={{ height: 220 }} />
  </div>
);

export function Problem({ error, retry }) {
  return (
    <div className="note bad" role="alert">
      <p><strong>{error && error.code === 'auth' ? 'You are signed out.' : 'This could not be opened.'}</strong> {error ? error.message : ''}</p>
      {retry && error?.code !== 'auth' && <p><button className="btn sm quiet" onClick={retry}>Try again</button></p>}
    </div>
  );
}

// Wraps a useCall result: loading, error, or the page.
export function Load({ q, what, children }) {
  if (q.error) return <Problem error={q.error} retry={q.reload} />;
  if (!q.data) return <Loading what={what} />;
  return children(q.data);
}

export function Checks({ list, compact }) {
  if (!list || !list.length) return null;
  return (
    <ul className="checks" style={compact ? { fontSize: 14 } : null}>
      {list.map((c, i) => (
        <li key={i} className={c.ok ? 'yes' : 'no'}><span className={c.ok ? 'y' : 'n'}>{c.ok ? icons.check : icons.circle}</span><span>{c.text}<span className="sr">{c.ok ? ' (met)' : ' (not met)'}</span></span></li>
      ))}
    </ul>
  );
}

// The artefact ladder (Component 5): In progress → Ready for review → Certified. Superseded sits outside it.
export function Ladder({ status, round, result }) {
  const steps = ['In progress', 'Ready for review', 'Certified'];
  const at = steps.indexOf(status);
  return (
    <div className="ladder" aria-label={'Status: ' + status}>
      {steps.map((s, i) => (
        <span key={s} className={i < at ? 'done' : i === at ? (s === 'Certified' ? 'cert' : 'now') : ''}>{s === 'Certified' && result && at === 2 ? result : s}</span>
      )).reduce((acc, el, i) => (i ? acc.concat([<i key={'i' + i} aria-hidden="true">›</i>, el]) : [el]), [])}
      {status === 'Superseded' && <span className="pill gone">Superseded</span>}
      {round > 1 && <span className="mute">Round {round}{round > 2 ? ', in the second queue' : ''}</span>}
    </div>
  );
}

export function Dialog({ title, onClose, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current; if (el) { const f = el.querySelector('input, select, textarea, button:not(.iconbtn)'); if (f) f.focus(); }
    // Escape closes; Tab and Shift+Tab go round the dialog's own controls (a dialog opened inside it traps its own).
    const key = e => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !el || el.querySelector('.dialog')) return;
      const f = [...el.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(x => x.getClientRects().length);
      if (!f.length) return;
      const at = document.activeElement, first = f[0], last = f[f.length - 1];
      if (e.shiftKey ? (at === first || !el.contains(at)) : (at === last || !el.contains(at))) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); };
  }, []);
  return (
    <div className="dialog" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} style={wide ? { width: 'min(820px, 100%)' } : null}>
        <div className="dhead"><h2>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="Close">{icons.x}</button></div>
        {children}
      </div>
    </div>
  );
}

// A button for something that cannot be taken back: it says what will happen and asks first. The way out comes first,
// so the dialog's focus (and Enter) lands on it.
export function Confirm({ label, title, yes, no = 'Cancel', onYes, className = 'btn', disabled, children }) {
  const [open, setOpen] = useState(false);
  const [busy, run] = useBusy();
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          {children}
          <div className="row" style={{ marginTop: 16 }}>
            <button type="button" className="btn quiet" onClick={() => setOpen(false)}>{no}</button>
            <button type="button" className={className.replace(/\bsm\b/, '')} disabled={busy} onClick={() => run(async () => { await onYes(); setOpen(false); })}>{busy ? 'Working…' : yes}</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export function KV({ rows }) {
  const r = rows.filter(x => x && x[1] !== undefined && x[1] !== null && x[1] !== '');
  if (!r.length) return null;
  return <dl className="kv">{r.map(([k, v], i) => [<dt key={'k' + i}>{k}</dt>, <dd key={'v' + i}>{v}</dd>])}</dl>;
}

export function Stat({ label, value, children }) {
  return <div className="stat"><span className="lbl">{label}</span><span className="big">{value}</span>{children}</div>;
}

// A small form whose submit runs an async action; keeps the button busy while it runs.
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async fn => { if (busy) return; setBusy(true); try { return await fn(); } finally { setBusy(false); } };
  return [busy, run];
}

export function Choices({ name, value, options, onChange, labels, labelledBy }) {
  return (
    <div className="choices" role="radiogroup" aria-labelledby={labelledBy}>
      {options.map((o, i) => (
        <label key={o}><input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} />{labels ? labels[i] : o}</label>
      ))}
    </div>
  );
}

export function Field({ label, help, children, wide, id }) {
  return (
    <div className={'field' + (wide ? ' wide' : '')}>
      <label className="f" htmlFor={id}>{label}</label>
      {help && <p className="help">{help}</p>}
      {children}
    </div>
  );
}

export const When = ({ d }) => <span className="nowrap">{fmtDate(d)}</span>;

// Tabs as a segmented control.
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="seg" role="tablist">
      {tabs.map(([k, l, n]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}>
          {l}{n ? <span className="count">{n}</span> : null}
        </button>
      ))}
    </div>
  );
}

// "Ravi Varma" → "RV"
export const initials = name => String(name || '').replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
// Greeting by the time of day in India.
export function greeting() {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
