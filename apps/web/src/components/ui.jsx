import { useEffect, useRef, useState } from 'react';
import { tone, fmtDate } from '../lib/format.js';

export const Pill = ({ children, t }) => <span className={'pill ' + (t ?? tone(children))}>{children}</span>;

export function Head({ title, sub, children, back }) {
  return (
    <div className="head">
      <div className="grow">
        {back && <p className="eyebrowless"><a href={'#/' + back[0]}>{back[1]}</a></p>}
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  );
}

export const Loading = ({ what }) => <p className="mute" role="status">Opening {what || 'the page'}…</p>;

export function Problem({ error, retry }) {
  return (
    <div className="note red" role="alert">
      <p><strong>{error && error.code === 'auth' ? 'You are signed out.' : 'This could not be opened.'}</strong> {error ? error.message : ''}</p>
      {retry && <button className="btn sm quiet" onClick={retry}>Try again</button>}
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
        <li key={i}><span className={c.ok ? 'y' : 'n'} aria-hidden="true">{c.ok ? '✓' : '✗'}</span><span>{c.text}<span className="sr">{c.ok ? ' (met)' : ' (not met)'}</span></span></li>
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
    const el = ref.current; if (el) { const f = el.querySelector('input, select, textarea, button'); if (f) f.focus(); }
    const key = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); };
  }, []);
  return (
    <div className="dialog" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} style={wide ? { width: 'min(820px, 100%)' } : null}>
        <div className="row between" style={{ marginBottom: 12 }}><h2 style={{ margin: 0 }}>{title}</h2><button className="btn sm quiet" onClick={onClose}>Close</button></div>
        {children}
      </div>
    </div>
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

export function Choices({ name, value, options, onChange, labels }) {
  return (
    <div className="choices" role="radiogroup">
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

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="row" role="tablist" style={{ gap: 6, marginBottom: 16 }}>
      {tabs.map(([k, l, n]) => (
        <button key={k} role="tab" aria-selected={value === k} className={'btn sm ' + (value === k ? '' : 'quiet')} onClick={() => onChange(k)}>
          {l}{n ? <span className="count" style={{ marginLeft: 4, background: value === k ? '#fff' : undefined, color: value === k ? 'var(--red)' : undefined }}>{n}</span> : null}
        </button>
      ))}
    </div>
  );
}
