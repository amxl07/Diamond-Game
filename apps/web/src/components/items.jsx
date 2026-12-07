import { useMemo, useState } from 'react';
import { ITEM_TYPES } from '@diamond/core/config/items.js';
import { ANCHOR_BANNED, DECISION_BANNED } from '@diamond/core/config/reference.js';
import { bannedHits } from '@diamond/core/lib/util.js';
import { call } from '../lib/api.js';
import { useAct, useToast } from '../lib/hooks.js';
import { fmtRupees, parseRupees, paiseToInput, fmtDate, fmtWhen, readFile, b64ToBlob } from '../lib/format.js';
import { Pill, Choices, KV, useBusy } from './ui.jsx';

export const label = type => ITEM_TYPES[type].label;
export const plural = type => ITEM_TYPES[type].plural || ITEM_TYPES[type].label;
export const summaryOf = (type, data) => { try { return ITEM_TYPES[type].summary(data) || ITEM_TYPES[type].label; } catch (e) { return ITEM_TYPES[type].label; } };

// Open a stored file through the backend (every open is checked and logged there).
export async function openStoredFile(fn, args, toast) {
  try {
    const f = await call(fn, args);
    if (!f.data) throw new Error('The file is not in storage.');
    const url = URL.createObjectURL(b64ToBlob(f.data, f.type));
    const a = document.createElement('a'); a.href = url; a.download = f.name; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { toast(e.message, true); }
}

export function FileChips({ files, opener = 'openFile' }) {
  const toast = useToast();
  if (!files || !files.length) return null;
  return (
    <div className="row" style={{ gap: 6, marginTop: 8 }}>
      {files.map(f => <button key={f.id} type="button" className="btn sm quiet" onClick={() => openStoredFile(opener, { id: f.id }, toast)}>Open {f.name || 'file'}</button>)}
    </div>
  );
}

// Upload control: each chosen file is sent at once and checked by the backend (type, real content, 3 MB).
export function Uploader({ files, onChange, screen, required, upload = 'uploadFile' }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async e => {
    const chosen = [...e.target.files]; e.target.value = '';
    setBusy(true);
    const added = [];
    for (const file of chosen) {
      try {
        const data = await readFile(file);
        const r = await call(upload, { name: file.name, type: file.type, size: file.size, data, screen });
        added.push(r);
      } catch (err) { toast(file.name + ': ' + err.message, true); }
    }
    setBusy(false);
    if (added.length) onChange(files.concat(added));
  };
  return (
    <div className="field wide">
      <span className="f">Evidence {required ? '(required)' : '(optional)'}</span>
      <p className="help">PDF, JPG or PNG, up to 3 MB each. A photo of the register or a screenshot is fine.</p>
      {files.length > 0 && (
        <ul className="ruled" style={{ marginBottom: 8 }}>
          {files.map(f => (
            <li key={f.id}><span className="grow">{f.name || f.id}</span><button type="button" className="btn sm quiet" onClick={() => onChange(files.filter(x => x.id !== f.id))}>Remove</button></li>
          ))}
        </ul>
      )}
      <label className="btn alt sm" style={{ position: 'relative' }}>
        {busy ? 'Uploading…' : files.length ? 'Attach another file' : 'Attach a file'}
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple onChange={pick} disabled={busy} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
      </label>
    </div>
  );
}

const initialValue = (f, data) => {
  const v = data ? data[f.k] : undefined;
  if (f.t === 'money') return v == null ? '' : paiseToInput(v);
  if (f.t === 'lines') return Array.isArray(v) ? v.join('\n') : '';
  if (f.t === 'refs') return Array.isArray(v) ? v : [];
  if (f.t === 'check') return !!v;
  if (v === undefined || v === null) return f.dflt !== undefined ? f.dflt : '';
  return v;
};

// The suggested structural absence for a contradiction: the same rule the backend applies.
function suggest(absences, text) {
  const t = String(text || '').toLowerCase();
  let best = absences[0], score = -1;
  for (const a of absences) { const s = (a.keywords || []).filter(k => t.includes(k)).length; if (s > score) { score = s; best = a; } }
  return best;
}

export function ItemForm({ type, item, lists, screen, extra, hide, onDone, onCancel, title }) {
  const def = ITEM_TYPES[type];
  const act = useAct();
  const [busy, run] = useBusy();
  const [v, setV] = useState(() => Object.fromEntries(def.fields.map(f => [f.k, initialValue(f, item && item.data)])));
  const [files, setFiles] = useState(item ? item.files || [] : []);
  const [touched, setTouched] = useState({});
  const [err, setErr] = useState('');
  const set = (k, val) => setV(o => Object.assign({}, o, { [k]: val }));
  const refs = (lists && lists.refs) || {};
  const absences = (lists && lists.absences) || [];
  const sug = type === 'contradiction' && absences.length ? suggest(absences, v.conflict) : null;
  // keep the contradiction defaults in step with the suggestion until the member changes them
  const vv = useMemo(() => {
    if (!sug) return v;
    const o = Object.assign({}, v);
    if (!touched.absence) o.absence = sug.id;
    if (!touched.direction) o.direction = sug.direction;
    return o;
  }, [v, sug && sug.id, touched]);
  const overridden = sug && (vv.absence !== sug.id || vv.direction !== sug.direction);

  const submit = e => {
    e.preventDefault(); setErr('');
    const data = {};
    for (const f of def.fields) {
      let x = vv[f.k];
      if (f.t === 'money') { if (String(x).trim() === '') x = null; else { x = parseRupees(x); if (x == null) { setErr(f.l + ': enter an amount like 25000 or 25,000.50.'); return; } } }
      if (f.t === 'lines') x = String(x || '').split('\n').map(s => s.trim()).filter(Boolean);
      if (f.t === 'number') x = x === '' ? null : Number(x);
      if ((hide || []).includes(f.k) && extra && f.k in extra) continue;
      data[f.k] = x;
    }
    Object.assign(data, extra || {});
    return run(async () => {
      const r = await act('saveItem', { type, id: item ? item.id : undefined, data, files: files.map(f => f.id) }, { ok: r => (r.late ? 'Saved. Logged late, so it is flagged; it still counts.' : 'Saved.') });
      if (r) { if (r.warnings && r.warnings.length) setErr(r.warnings.join(' ')); else onDone && onDone(r); }
    });
  };

  const shown = def.fields.filter(f => !(hide || []).includes(f.k));
  const main = shown.filter(f => !f.strong), strong = shown.filter(f => f.strong);
  // A long form says how far it is: the answers it needs, filled so far.
  const needed = main.filter(f => f.req), filled = needed.filter(f => { const x = vv[f.k]; return Array.isArray(x) ? x.length > 0 : x !== '' && x != null && x !== false; }).length;
  const today = new Date().toISOString().slice(0, 10);
  const renderField = f => {
    const id = 'f-' + type + '-' + f.k;
    const wide = ['textarea', 'lines', 'refs', 'yesno', 'check'].includes(f.t);
    let input;
    const val = vv[f.k];
    switch (f.t) {
      case 'textarea': case 'lines':
        input = <textarea id={id} value={val} onChange={e => set(f.k, e.target.value)} required={f.req} rows={f.t === 'lines' ? 5 : 3} />; break;
      case 'date': input = <input id={id} type="date" value={val} max={f.event ? today : undefined} onChange={e => set(f.k, e.target.value)} required={f.req} />; break;
      case 'number': input = <input id={id} type="number" inputMode="decimal" value={val} min={f.min} max={f.max} step="any" onChange={e => set(f.k, e.target.value)} required={f.req} />; break;
      case 'money': input = <input id={id} type="text" inputMode="decimal" placeholder="₹ 0.00" value={val} onChange={e => set(f.k, e.target.value)} required={f.req} />; break;
      case 'yesno': input = <Choices name={id} value={val} options={['Yes', 'No']} onChange={x => set(f.k, x)} />; break;
      case 'check': return (
        <div className="field wide" key={f.k}><label className="check"><input type="checkbox" checked={!!val} onChange={e => set(f.k, e.target.checked)} /> <span>{f.l}</span></label>{f.help && <p className="help" style={{ marginTop: 4 }}>{f.help}</p>}</div>
      );
      case 'select': {
        const opts = f.list === 'absences' ? absences.map(a => [a.id, a.name]) : f.list === 'flowSteps' ? ((lists && lists.flowSteps) || []).map(s => [s, s]) : f.opts.map(o => [o, o]);
        input = (
          <select id={id} value={val} required={f.req} onChange={e => { setTouched(t => Object.assign({}, t, { [f.k]: true })); set(f.k, e.target.value); }}>
            <option value="">Choose…</option>
            {opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        ); break;
      }
      case 'ref': {
        const opts = (refs[f.ref] || []).filter(o => !f.lockedOnly || o.locked);
        input = opts.length ? (
          <select id={id} value={val} required={f.req} onChange={e => set(f.k, e.target.value)}>
            <option value="">Choose…</option>
            {opts.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        ) : <p className="warn" style={{ margin: 0 }}>Log {f.lockedOnly ? 'and lock ' : ''}a {label(f.ref).toLowerCase()} first.</p>;
        break;
      }
      case 'refs': {
        const opts = refs[f.ref] || [];
        input = opts.length ? (
          <div className="stack" style={{ maxHeight: 260, overflow: 'auto', border: '1px solid var(--line)', borderRadius: 'var(--r-btn)', padding: '8px 12px' }}>
            {opts.map(o => (
              <label key={o.id} className="check" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={val.includes(o.id)} onChange={e => set(f.k, e.target.checked ? val.concat(o.id) : val.filter(x => x !== o.id))} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        ) : <p className="warn" style={{ margin: 0 }}>Nothing to link yet. Log {plural(f.ref).toLowerCase()} first.</p>;
        break;
      }
      default:
        input = <>
          <input id={id} type="text" value={val} required={f.req} list={f.suggest ? id + '-l' : undefined} onChange={e => set(f.k, e.target.value)} />
          {f.suggest && <datalist id={id + '-l'}>{((lists && lists.groups) || []).map(g => <option key={g} value={g} />)}</datalist>}
        </>;
    }
    const hits = f.wordCheck ? bannedHits(val, f.wordCheck === 'anchor' ? ANCHOR_BANNED : DECISION_BANNED) : [];
    return (
      <div className={'field' + (wide ? ' wide' : '')} key={f.k}>
        <label className="f" htmlFor={id}>{f.l}{f.req ? '' : f.strong ? '' : ' (optional)'}</label>
        {f.help && <p className="help">{f.help}</p>}
        {input}
        {f.strike && val && <p className="help" style={{ marginTop: 6 }}>Shown struck through: <span className="strike">{val}</span></p>}
        {hits.length > 0 && <p className="err">The word check will reject {hits.map(h => '“' + h + '”').join(', ')}.</p>}
        {f.t === 'refs' && f.min ? <p className="help" style={{ marginTop: 6 }}>{val.length} linked; at least {f.min} needed.</p> : null}
      </div>
    );
  };

  return (
    <form className="formcard" onSubmit={submit}>
      <div className="card-head">
        <h3>{title || (item ? 'Edit ' : 'Log ') + label(type).toLowerCase()}</h3>
        {needed.length > 3 && <span className="num" aria-live="polite">{filled} of {needed.length} answered</span>}
      </div>
      {sug && (
        <div className="note" style={{ margin: '6px 0 14px' }}>
          The system suggests <strong>{sug.name}</strong>, direction <strong>{sug.direction}</strong>. Keep it, or change either and say why.
        </div>
      )}
      <div className="formgrid">
        {main.filter(f => !(f.k === 'overrideReason' && !overridden)).map(renderField)}
        {def.evidence && <Uploader files={files} onChange={setFiles} screen={screen} required={def.evidence === 'required'} />}
      </div>
      {strong.length > 0 && (
        <details style={{ margin: '4px 0 12px' }}>
          <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>Evidence for a Strong result</summary>
          <div className="formgrid" style={{ marginTop: 12 }}>{strong.map(renderField)}</div>
        </details>
      )}
      {def.lateHours === 0 && <p className="help">Log it the same day. Later entries are flagged Late; they still count.</p>}
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        {onCancel && <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

const fmtValue = (f, v, refs, absences) => {
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return null;
  switch (f.t) {
    case 'money': return <span className="num">{fmtRupees(v)}</span>;
    case 'date': return fmtDate(v);
    case 'check': return v ? 'Yes' : null;
    case 'lines': return <ol style={{ margin: 0, paddingLeft: 20 }}>{v.map((x, i) => <li key={i}>{x}</li>)}</ol>;
    case 'ref': { const o = (refs[f.ref] || []).find(x => x.id === v); return o ? o.label : 'Linked ' + label(f.ref).toLowerCase(); }
    case 'refs': return <ul style={{ margin: 0, paddingLeft: 18 }}>{v.map(id => { const o = (refs[f.ref] || []).find(x => x.id === id); return <li key={id}>{o ? o.label : id}</li>; })}</ul>;
    case 'select': if (f.list === 'absences') { const a = absences.find(x => x.id === v); return a ? a.name : v; } return v;
    default: return f.strike ? <span className="strike">{v}</span> : String(v);
  }
};

export function ItemStatus({ it, sensitivity }) {
  return (
    <span className="row" style={{ gap: 6 }}>
      {it.status === 'Superseded' && <Pill t="gone">Superseded</Pill>}
      {it.locked && <Pill t="ink">Locked</Pill>}
      {it.late && <Pill t="wait">Late{it.lagHours ? ', ' + Math.round(it.lagHours) + ' h' : ''}</Pill>}
      {it.witness && (it.witness.confirmed ? <Pill t="good">Witnessed{it.witness.byName ? ' by ' + it.witness.byName : ''}</Pill> : <Pill t="wait">{it.witness.required === 'partner_review' ? 'Partner review pending' : 'Witness pending'}</Pill>)}
      {sensitivity && <Pill t={sensitivity === 'CRITICAL' || sensitivity === 'HIGH' ? 'bad' : ''}>Sensitivity {sensitivity}</Pill>}
      {it.spotCheck && <Pill t={it.spotCheck.result === 'Concern' ? 'bad' : it.spotCheck.result ? 'good' : 'wait'}>{it.spotCheck.result ? 'Spot-check ' + it.spotCheck.result.toLowerCase() : 'Picked for spot-check'}</Pill>}
      {it.integrity && it.integrity !== 'None' && <Pill t="bad">{it.integrity}</Pill>}
      {it.reviewResult && <Pill>{it.reviewResult}</Pill>}
    </span>
  );
}

// One logged entry. Members edit, lock and replace their own; coaches and members add correction notes.
export function ItemCard({ it, viewer, editable, lists, onChanged, sensitivity, children, onEdit }) {
  const def = ITEM_TYPES[it.type];
  const act = useAct();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // note | replace | lock | witness
  const [text, setText] = useState('');
  const [busy, run] = useBusy();
  const refs = (lists && lists.refs) || {};
  const absences = (lists && lists.absences) || [];
  const done = () => { setMode(null); setText(''); onChanged && onChanged(); };
  const rows = def.fields.map(f => [f.l, fmtValue(f, it.data[f.k], refs, absences)]);
  const canWitness = it.witness && !it.witness.confirmed && ((viewer === 'coach' && it.witness.required !== 'partner_review') || viewer === 'partner');
  return (
    <article className={'item' + (it.status === 'Superseded' ? ' superseded' : '')}>
      <div className="top-line">
        <span className="title">{summaryOf(it.type, it.data)}</span>
        <ItemStatus it={it} sensitivity={sensitivity} />
      </div>
      <p className="tiny mute" style={{ margin: '4px 0 0' }}>
        {label(it.type)}{it.eventDate ? ', for ' + fmtDate(it.eventDate) : ''}. Logged {fmtWhen(it.loggedAt)}{it.lockedAt ? ', locked ' + fmtWhen(it.lockedAt) : ''}.
      </p>
      {children}
      <div className="row" style={{ gap: 6, marginTop: 10 }}>
        <button type="button" className="btn sm quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide details' : 'Details'}</button>
        {viewer === 'member' && editable && it.status !== 'Superseded' && !it.locked && <button type="button" className="btn sm quiet" onClick={onEdit}>Edit</button>}
        {viewer === 'member' && editable && def.lockable && !it.locked && it.status !== 'Superseded' && <button type="button" className="btn sm alt" onClick={() => setMode('lock')}>Lock</button>}
        {viewer === 'member' && editable && it.status !== 'Superseded' && !def.single && <button type="button" className="btn sm quiet" onClick={() => setMode('replace')}>Replace</button>}
        {(viewer === 'member' || viewer === 'coach') && it.status !== 'Superseded' && <button type="button" className="btn sm quiet" onClick={() => setMode('note')}>Add correction note</button>}
        {canWitness && <button type="button" className="btn sm" onClick={() => setMode('witness')}>{it.witness.required === 'partner_review' ? 'Mark reviewed' : 'Confirm I witnessed this'}</button>}
      </div>
      {open && <div style={{ marginTop: 12 }}><KV rows={rows} />{it.spotCheck && it.spotCheck.note ? <p className="small" style={{ marginTop: 8 }}>Spot-check note: {it.spotCheck.note}</p> : null}</div>}
      <FileChips files={it.files} />
      {it.notes && it.notes.length > 0 && (
        <ul className="ruled" style={{ marginTop: 10 }}>
          {it.notes.map((n, i) => <li key={i} className="small"><span className="grow"><strong>Correction note.</strong> {n.text}</span><span className="mute tiny">{n.by}, {fmtWhen(n.at)}</span></li>)}
        </ul>
      )}
      {mode === 'lock' && (
        <div className="note bad" style={{ marginTop: 12 }}>
          <p>Locking is final. After this, changes are correction notes, or a replacement entry.</p>
          <div className="row"><button className="btn" disabled={busy} onClick={() => run(async () => { if (await act('lockItem', { id: it.id }, { ok: 'Locked.' })) done(); })}>Lock it</button><button className="btn quiet" onClick={() => setMode(null)}>Cancel</button></div>
        </div>
      )}
      {(mode === 'note' || mode === 'replace' || mode === 'witness') && (
        <form style={{ marginTop: 12 }} onSubmit={e => { e.preventDefault(); run(async () => {
          const r = mode === 'note' ? await act('addNote', { itemId: it.id, text }, { ok: 'Note added. The entry itself is unchanged.' })
            : mode === 'replace' ? await act('replaceItem', { id: it.id, reason: text }, { ok: 'Marked as replaced. Log the corrected entry now.' })
              : await act('confirmWitness', { id: it.id, note: text }, { ok: 'Confirmed.' });
          if (r) done();
        }); }}>
          <label className="f" htmlFor={'n' + it.id}>{mode === 'note' ? 'Correction note' : mode === 'replace' ? 'Why is this being replaced?' : 'Note (optional)'}</label>
          {mode === 'note' && <p className="help">Notes are added to the record. Nothing is overwritten.</p>}
          <textarea id={'n' + it.id} value={text} onChange={e => setText(e.target.value)} required={mode !== 'witness'} rows={2} />
          <div className="row" style={{ marginTop: 8 }}><button className="btn sm" disabled={busy}>{mode === 'note' ? 'Add note' : mode === 'replace' ? 'Replace' : 'Confirm'}</button><button type="button" className="btn sm quiet" onClick={() => setMode(null)}>Cancel</button></div>
        </form>
      )}
    </article>
  );
}
