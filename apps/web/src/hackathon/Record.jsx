// A Mission record, generated from its definition in the config (the server sends it with the record): its fields,
// its row tables as cards, calculated fields read-only, and flags under each field as the owner types and on save.
// Flags never block (F1). Each field saves on blur; the typed text is kept as a local draft until the server
// confirms it, so a lost connection loses nothing. Versions for the Anchor and Version B; typed declarations for
// the lock and the freeze.
import { useEffect, useRef, useState } from 'react';
import { YES_NO } from '@diamond/hackathon/engine/fields.js';
import { COPY } from '@diamond/hackathon/config/copy.js';
import { ruleIds } from '@diamond/hackathon/config/rule-ids.js';
import { hkCall, ApiError } from '../lib/api.js';
import { useHk, useToast } from '../lib/hooks.js';
import { fmtWhen, fmtDate, fmtRupees, paiseToInput } from '../lib/format.js';
import { Head, Load, Dialog, Pill, Field, useBusy } from '../components/ui.jsx';
import { icons } from '../components/icons.jsx';
import { Flags, hkHref, gapText } from './parts.jsx';

export function RecordPage({ recordId, instance, ownerId, viewer }) {
  const q = useHk('getRecord', { recordId, instance, ownerId });
  return <Load q={q} what="the record">{r => <Editor key={r.id || 'new'} first={r} viewer={viewer} ownerId={ownerId} />}</Load>;
}

/* ---------------- values in and out of inputs ---------------- */
const yesNoWord = (f, v) => (typeof v === 'boolean' ? (f.choices || []).find(c => YES_NO[c] === v) ?? (v ? 'Yes' : 'No') : v ?? '');
// Money (V14) is whole paise: shown and typed as rupees, sent as typed for the server to read (parseRupees).
// A date and time is typed in India time (IST) and kept with its offset, so the server reads the moment it meant.
const IST = 330 * 60000;
const toLocal = v => { const t = Date.parse(v); return Number.isNaN(t) ? '' : new Date(t + IST).toISOString().slice(0, 16); };
const toInput = (f, v) => (f.kind === 'checkbox' ? v === true : f.kind === 'multi_select' || f.kind === 'link_list' ? v || [] : f.kind === 'yes_no' ? yesNoWord(f, v)
  : f.kind === 'datetime' && v ? toLocal(v)
  : f.money && typeof v === 'number' ? paiseToInput(v) : v == null ? '' : String(v));
const fromInput = (f, x) => {
  if (f.kind === 'checkbox' || f.kind === 'multi_select' || f.kind === 'link_list') return x;
  if (x === '' || x == null) return null;
  if (f.money) return x;
  if (f.kind === 'datetime') return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(x) ? x + ':00+05:30' : x;
  if (f.kind === 'number') return Number.isFinite(Number(x)) ? Number(x) : x;
  return x;
};
// A link reads as its target: a version as "Version B, version 2", a record by its title, a row by its code.
const linkText = (linked, x) => { const l = linked?.[x]; return !l ? x : l.code ?? (l.versionNo != null ? `${l.title}, version ${l.versionNo}` : l.title ? l.title + (l.instance ? ' ' + l.instance : '') : x); };
export function shown(f, v, linked) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '–';
  if (linked && (f?.kind === 'link' || f?.kind === 'link_list')) return [].concat(v).map(x => linkText(linked, x)).join(', ');
  if (f?.kind === 'yes_no') return yesNoWord(f, v);
  if (f?.kind === 'note_list') return v.map(n => `${fmtDate(n.date)}: ${n.genuine_error}`).join('; '); // L34 correction notes
  if (f?.money && typeof v === 'number') return fmtRupees(v);
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.join(', ');
  if (f?.kind === 'datetime') return fmtWhen(v);
  if (f?.kind === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return fmtDate(v);
  return String(v);
}

// As-you-type flags: the same pure engine the server runs (shared and the worksheet's own), loaded only when needed.
let engine = null;
const loadEngine = () => (engine ||= Promise.all([import('@diamond/hackathon/engine/flags.js'), import('@diamond/hackathon/engine/flags-custom/index.js')]));
async function typedFlags(specId, f, text) {
  if (!f.scan_for_flags || typeof text !== 'string' || !text.trim()) return [];
  const [{ scan }, { CUSTOM }] = await loadEngine();
  const custom = CUSTOM[specId]?.flags || {};
  const flags = (f.flags || []).filter(k => !k.startsWith('custom:') || custom[k.slice(7)]);
  return scan({ spec_id: specId, fields: [{ ...f, flags }] }, { [f.name]: text });
}

/* ---------------- one field ---------------- */
// a11y: aria-describedby (the help, the save note and the flags) and aria-invalid when a save failed (D5-6).
function Input({ f, id, value, set, commit, options, disabled, a11y = {} }) {
  const choices = options ? options.map(o => [o.value, o.label]) : (f.choices || []).map(c => [c, c]);
  if (f.kind === 'checkbox') return <label className="check"><input id={id} {...a11y} type="checkbox" checked={value} disabled={disabled} onChange={e => { set(e.target.checked); commit(e.target.checked); }} /><span>{f.label}</span></label>;
  // Several links (M7: the records a distortion or a leak ties to, the distortions behind the gap): one box per choice.
  if (f.kind === 'link_list' && options) return (
    <div className="choices" role="group" aria-labelledby={id + '-l'} {...a11y}>
      {choices.map(([c, l]) => <label key={c}><input type="checkbox" disabled={disabled} checked={value.includes(c)} onChange={e => { const next = e.target.checked ? [...value, c] : value.filter(x => x !== c); set(next); commit(next); }} />{l}</label>)}
    </div>
  );
  if (f.kind === 'multi_select') return (
    <div className="choices" role="group" aria-labelledby={id + '-l'} {...a11y}>
      {choices.map(([c, l]) => <label key={c}><input type="checkbox" disabled={disabled} checked={value.includes(c)} onChange={e => { const next = e.target.checked ? [...value, c] : value.filter(x => x !== c); set(next); commit(next); }} />{l}</label>)}
    </div>
  );
  // A yes/no whose only answer is Yes ("The function I almost forgot") is a box to tick and untick: a lone radio
  // button could never be cleared again.
  if (f.kind === 'yes_no' && !options && choices.length === 1) return (
    <label className="check"><input id={id} {...a11y} type="checkbox" disabled={disabled} checked={value === choices[0][0]}
      onChange={e => { const x = e.target.checked ? choices[0][0] : ''; set(x); commit(x); }} /><span>{choices[0][1]}</span></label>
  );
  if ((f.kind === 'select' || f.kind === 'yes_no') && !options && choices.length <= 4 && choices.every(([, l]) => l.length < 48)) return (
    <div className="choices" role="radiogroup" aria-labelledby={id + '-l'} {...a11y}>
      {choices.map(([c, l]) => <label key={c}><input type="radio" name={id} disabled={disabled} checked={value === c} onChange={() => { set(c); commit(c); }} />{l}</label>)}
    </div>
  );
  if (f.kind === 'select' || f.kind === 'yes_no' || f.kind === 'link' || options) return (
    <select id={id} {...a11y} value={value} disabled={disabled} onChange={e => { set(e.target.value); commit(e.target.value); }}>
      <option value="">Choose…</option>
      {choices.map(([c, l]) => <option key={c} value={c}>{l}</option>)}
      {value && !choices.some(([c]) => c === value) && <option value={value}>{value}</option>}
    </select>
  );
  if (f.kind === 'date') {
    const notProven = value === 'not proven';
    return (
      <div className="row">
        <input id={id} {...a11y} type="date" value={notProven ? '' : value} disabled={disabled || notProven} onChange={e => set(e.target.value)} onBlur={e => commit(e.target.value)} style={{ maxWidth: 220 }} />
        {f.not_proven && <label className="check"><input type="checkbox" checked={notProven} disabled={disabled} onChange={e => { const x = e.target.checked ? 'not proven' : ''; set(x); commit(x); }} /><span>Not proven</span></label>}
      </div>
    );
  }
  if (f.kind === 'datetime') return <input id={id} {...a11y} type="datetime-local" value={value} disabled={disabled} onChange={e => set(e.target.value)} onBlur={e => commit(e.target.value)} style={{ maxWidth: 260 }} />;
  if (f.kind === 'long_text') return <textarea id={id} {...a11y} value={value} disabled={disabled} onChange={e => set(e.target.value)} onBlur={e => commit(e.target.value)} />;
  if (f.kind === 'number') return <input id={id} {...a11y} type={f.money ? 'text' : 'number'} inputMode="decimal" value={value} disabled={disabled} onChange={e => set(e.target.value)} onBlur={e => commit(e.target.value)} style={{ maxWidth: 220 }} />;
  return <input id={id} {...a11y} type="text" value={value} disabled={disabled} onChange={e => set(e.target.value)} onBlur={e => commit(e.target.value)} />;
}

function FieldRow({ f, value, flags, options, onSave, readOnly, draftKey, specId, linked }) {
  const id = draftKey.replace(/[^\w-]/g, '_');
  const stored = () => { try { const s = localStorage.getItem(draftKey); return s == null ? null : JSON.parse(s); } catch (e) { return null; } };
  const [draft, setDraft] = useState(() => stored() ?? toInput(f, value));
  const [state, setState] = useState(() => (stored() != null ? 'draft' : ''));
  const [live, setLive] = useState(null);
  const timer = useRef(null);
  useEffect(() => { if (stored() == null) setDraft(toInput(f, value)); }, [JSON.stringify(value)]); // eslint-disable-line react-hooks/exhaustive-deps
  if (readOnly || f.system) {
    if (f.kind === 'checkbox' && !f.system) return <div className="field"><p className="f">{f.label}</p><p>{shown(f, value, linked)}</p><Flags list={flags} /></div>;
    return <div className="field"><p className="f">{f.label}{f.system && <span className="mute tiny"> (worked out by the app)</span>}</p><p className="ro">{shown(f, value, linked)}</p><Flags list={flags} /></div>;
  }
  const set = x => {
    setDraft(x);
    try { localStorage.setItem(draftKey, JSON.stringify(x)); } catch (e) { /* storage blocked: the draft stays in the page */ }
    setState('draft');
    if (typeof x === 'string' && f.scan_for_flags) { clearTimeout(timer.current); timer.current = setTimeout(async () => setLive(await typedFlags(specId, f, x).catch(() => null)), 450); }
  };
  const commit = async x => {
    const next = fromInput(f, x);
    if (JSON.stringify(next) === JSON.stringify(fromInput(f, toInput(f, value)))) { try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ } setState(''); return; }
    setState('saving');
    const ok = await onSave(next);
    if (ok) { try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ } setLive(null); }
    setState(ok ? 'saved' : 'error');
  };
  const note = { draft: 'Not saved yet', saving: 'Saving…', saved: 'Saved', error: 'Not saved. Your words are kept here; change them or try again.' }[state];
  return (
    <div className="field">
      {f.kind !== 'checkbox' && <label className="f" id={id + '-l'} htmlFor={id}>{f.label}{f.required ? '' : <span className="mute tiny"> (optional)</span>}</label>}
      {f.rule_text && <p className="help" id={id + '-h'}>{f.rule_text}</p>}
      <Input f={f} id={id} value={draft} set={set} commit={commit} options={options}
        a11y={{ 'aria-describedby': [f.rule_text && id + '-h', note && id + '-n', (live ?? flags)?.length && id + '-fl'].filter(Boolean).join(' ') || undefined, 'aria-invalid': state === 'error' || undefined }} />
      {note && <p id={id + '-n'} className={'tiny ' + (state === 'error' ? 'err' : 'mute')} role={state === 'error' ? 'alert' : 'status'}>{note}</p>}
      <Flags list={live ?? flags} id={id + '-fl'} />
    </div>
  );
}

/* ---------------- the record ---------------- */
const TEST_LOG = 'test_log';
function Editor({ first, viewer, ownerId }) {
  const [rec, setRec] = useState(first);
  const [restart, setRestart] = useState(null); // L9: a change waiting for the owner to confirm the restart
  const toast = useToast();
  const def = first.def, mine = viewer === 'owner';
  const where = { recordId: def.record, ...(rec.instance ? { instance: rec.instance } : {}) };
  // first.readOnly: the server's reason the owner can't write now (a Locked mission, one under review, or one not
  // marked for the resubmission). Shown instead of fields that would refuse every save.
  const write = mine && !rec.lock && !first.readOnly && !rec.inUse; // L39: loops in use change only by a revision
  const apply = out => {
    const r = out.record || out;
    setRec(Object.assign({}, r, { def }));
    if (r.restartsTest) toast('Saved. The test restarts: your next run starts a new test, and the runs so far stay on record.');
    else if (out.notice) toast(out.notice);
  };
  // Every change goes through here; a change that would restart a running test asks first (L9). Changes go one at a
  // time, in the order made, so each starts from the record the last one returned.
  const queue = useRef(Promise.resolve());
  const send = async (fn, args, confirmed) => {
    try { apply(await hkCall(fn, Object.assign({}, where, args, confirmed ? { confirmRestart: true } : {}))); return true; }
    catch (e) {
      if (e instanceof ApiError && (e.rules.includes('L9') || e.rules.includes('L21')) && /test is running/.test(e.message) && !confirmed) { setRestart({ fn, args, message: e.message }); return false; }
      toast(e.message, true); return false;
    }
  };
  const save = (fn, args, confirmed = false) => (queue.current = queue.current.then(() => send(fn, args, confirmed)));
  const top = def.fields.filter(f => !f.table);
  // How far the record is: its required answers, saved so far (shown on a longer record the owner is writing).
  const asked = top.filter(f => !f.system && f.required), answered = asked.filter(f => { const v = rec.data[f.name]; return Array.isArray(v) ? v.length > 0 : f.kind === 'checkbox' ? v === true : v != null && v !== ''; }).length;
  const flagsFor = (name, rowId) => (rec.flagsOpen || []).filter(x => x.field === name && (x.rowId || null) === (rowId || null));
  const back = mine ? hkHref('mission/' + def.mission) : hkHref('owner/' + ownerId);
  const key = (name, rowId) => `hkdraft:${rec.ownerId}:${def.record}:${rec.instance ?? ''}:${rowId || ''}:${name}`;
  return (
    <>
      <Head title={def.title + (rec.instance ? ` ${rec.instance}` : '')} back={[back.slice(2), mine ? `Mission ${def.mission.slice(1)}` : 'Owner file']}
        sub={mine ? (rec.versionNo ? `Version ${rec.versionNo}` : null) : <>{def.record}{rec.versionNo ? `. Version ${rec.versionNo}` : ''}</>}>
        {rec.lock && <Pill t="good">{LOCKED[rec.lock.kind]}</Pill>}
        {rec.pinnedBy && !rec.lock && <Pill t="wait">In test {rec.pinnedBy}</Pill>}
        {rec.reissue && !rec.lock && <Pill t="bad">Reissue directed</Pill>}
      </Head>
      {mine && first.readOnly && !rec.lock && <p className="note"><span>{ruleIds(first.readOnly).text}</span></p>}
      {rec.reissue && !rec.lock && <p className="note bad"><span>Your coach directed a reissue: {rec.reissue.reason}</span></p>}
      {rec.attempts?.length > 0 && <p className="note"><span>{rec.attempts.length === 1 ? 'One person' : rec.attempts.length + ' people'} declined for this slot. {COPY.declined}</span></p>}
      {mine && write && rec.left?.length > 0 && <LeftToDo left={rec.left} place={def.title + (rec.instance && def.instance ? ` (${def.instance.kind} ${rec.instance})` : '')} />}
      <div className="split">
        <div className="stack">
          {top.length > 0 && (
            <section className="box">
              {write && asked.length > 3 && <p className="h-note form-count num" aria-live="polite">{answered} of {asked.length} answered</p>}
              {top.map(f => <FieldRow key={f.name} f={f} value={rec.data[f.name]} flags={flagsFor(f.name)} options={rec.options?.[f.name]} readOnly={!write} specId={def.specId} linked={rec.linked}
                draftKey={key(f.name)} onSave={v => save('saveRecord', { values: { [f.name]: v } })} />)}
            </section>
          )}
          {def.tables.map(t => <Table key={t.name} t={t} def={def} rec={rec} write={write} save={save} flagsFor={flagsFor} draftKey={key} />)}
        </div>
        <aside className="stack">
          {def.record === 'M2-F' && mine && !rec.lock && <Declare kind="lock" rec={rec} apply={apply} />}
          {def.record === 'M4-G' && mine && !rec.lock && <Declare kind="freeze" rec={rec} apply={apply} />}
          {def.record === 'M5-H' && mine && !rec.lock && <Declare kind="official" rec={rec} apply={apply} />}
          {def.record === 'M7-H' && mine && !rec.lock && <Declare kind="baseline" rec={rec} apply={apply} />}
          {def.record === 'M9-D' && mine && !rec.lock && write && <Declare kind="initiative" rec={rec} apply={apply} />}
          {def.record === 'M5-D' && mine && !rec.lock && <AddPerson reload={async () => apply(await hkCall('getRecord', where))} />}
          {rec.lock && mine && !['baseline', 'initiative'].includes(rec.lock.kind) && <Decision def={def} top={top} rec={rec} save={save} lock={rec.lock} />}
          {rec.inUse && mine && !first.readOnly && <Decision def={def} top={top} rec={rec} save={save} fn="reviseLoops" title="In use: the observation window has started"
            note="A change is a revision: a new version with a dated reason. Each deviation keeps the version it was logged against, and the window does not restart." button="Revise a loop" />}
          {rec.lock?.kind === 'initiative' && <section className="box"><h3>Locked on {fmtDate(rec.lock.at.slice(0, 10))}</h3><p className="small">Locked before you began, with the sheet and card together. A change is a dated note on the number, never an edit. {mine ? <a href={hkHref('mission/M9')}>Add a dated note on Mission 9.</a> : ''}</p></section>}
          {rec.lock?.kind === 'baseline' && <section className="box"><h3>Frozen on {fmtDate(rec.lock.at.slice(0, 10))}</h3><p className="small">{COPY.baselineFrozen} {mine ? <a href={hkHref('mission/M7')}>Add a correction note on Mission 7.</a> : ''}</p></section>}
          {(def.versioned || rec.versionNo != null) && <Versions where={Object.assign({}, where, ownerId ? { ownerId } : {})} def={def} n={rec.versionNo} />}
          {(rec.changeLog || []).length > 0 && <section className="box"><h3>Change log</h3><ul className="ruled tight">{rec.changeLog.map(c => <li key={c.versionNo} className="small"><span className="grow">Version {c.versionNo}: {c.reason}</span><span className="mute">{fmtDate(c.on)}</span></li>)}</ul></section>}
        </aside>
      </div>
      {restart && (
        <Dialog title="Restart the test?" onClose={() => setRestart(null)}>
          <p>{restart.message.replace(/^L(9|19) /, '')}</p>
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn" onClick={async () => { const r = restart; setRestart(null); await save(r.fn, r.args, true); }}>Change it and restart the test</button>
            <button className="btn quiet" onClick={() => setRestart(null)}>Keep the test running</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

// P14: what is left on this record before the mission can be submitted, the same items the home counts. The server
// works it out again after every save, so the list shrinks as the owner writes.
function LeftToDo({ left, place }) {
  return (
    <section className="box" aria-labelledby="ltd-h" style={{ marginBottom: 16 }}>
      <h2 id="ltd-h">Left to do on this record</h2>
      <ul className="checks" aria-live="polite">{left.map((g, i) => <li key={i} className="no"><span className="n">{icons.circle}</span><span>{gapText(g, place)}</span></li>)}</ul>
    </section>
  );
}

// A row table as cards (stacked on a phone): each row's fields, its code, and what can be done with it.
function Table({ t, def, rec, write, save, flagsFor, draftKey }) {
  const cols = def.fields.filter(f => f.table === t.name);
  const rows = rec.rows[t.name] || [];
  const entries = def.record === 'M1-D2' && t.name === 'entries';
  const [withdraw, setWithdraw] = useState(null);
  const live = rows.filter(r => !r.withdrawn).length;
  // F9, shown to the owner too: a run with both a rescue and an escalation asks which it was; a log with no breaks asks
  // whether every rescue was logged. In the worksheet's words.
  const runs = t.name === TEST_LOG ? rows.filter(r => !r.withdrawn) : [];
  const broke = r => ['owner_rescue', 'escalated_by_condition', 'extra_effort', 'workaround_seen', 'bottleneck_reappeared'].some(k => r.data[k] === true);
  return (
    <section>
      <div className="card-head"><h2>{t.label}</h2><span>{live} {t.max ? `of ${t.max} at most` : ''}{t.min ? `, ${t.min} needed` : ''}</span></div>
      {runs.length > 0 && !runs.some(broke) && <Flags list={[{ message: COPY.cleanLog }]} />}
      {rows.map((r, i) => (
        <article key={r.rowId} className={'item' + (r.withdrawn ? ' superseded' : '')}>
          <div className="top-line">
            <span className="title">{`${t.itemLabel} ${r.code ?? (t.nameField && r.data[t.nameField]) ?? i + 1}`.trim()}</span>
            <span className="row" style={{ gap: 6 }}>
              {r.testId && <Pill>Test {r.testId}</Pill>}
              {r.backDated && <Pill t="wait">Saved after its log date</Pill>}
              {entries && (r.data.owner_confirmed ? <Pill t="good">Confirmed</Pill> : !r.withdrawn && <Pill t="wait">Not confirmed</Pill>)}
              {r.withdrawn && <Pill t="gone">Withdrawn</Pill>}
            </span>
          </div>
          {r.withdrawn?.reason && <p className="small mute">{r.withdrawn.reason}</p>}
          {t.name === TEST_LOG && r.data.owner_rescue === true && r.data.escalated_by_condition === true && <Flags list={[{ message: COPY.rescueAndEscalation }]} />}
          <div style={{ marginTop: 10 }}>
            {cols.map(f => <FieldRow key={f.name} f={f} value={r.data[f.name]} flags={flagsFor(f.name, r.rowId)} options={rec.options?.[t.name + '.' + f.name]} specId={def.specId} linked={rec.linked}
              readOnly={!write || !!r.withdrawn || entries} draftKey={draftKey(f.name, r.rowId)} onSave={v => save('editRow', { table: t.name, rowId: r.rowId, values: { [f.name]: v } })} />)}
          </div>
          {r.history?.length > 0 && <details><summary>Earlier text ({r.history.length})</summary><ul className="ruled tight">{r.history.map((h, k) => <li key={k} className="small"><span className="grow">{cols.filter(f => h.data[f.name] !== r.data[f.name] && !f.system).map(f => `${f.label}: ${shown(f, h.data[f.name])}`).join('; ') || 'No visible change'}</span><span className="mute">{fmtWhen(h.at)}</span></li>)}</ul></details>}
          {write && !r.withdrawn && (
            <div className="row" style={{ marginTop: 8 }}>
              {entries && !r.data.owner_confirmed && <button className="btn sm" onClick={() => save('confirmEntry', { rowId: r.rowId })}>Confirm {r.code}</button>}
              {t.name !== TEST_LOG && def.record !== 'M7-G' && <button className="btn sm quiet" onClick={() => setWithdraw(r)}>Withdraw</button>}
            </div>
          )}
        </article>
      ))}
      {write && (t.max == null || live < t.max) && <NewRow t={t} cols={cols.filter(f => !f.system)} rec={rec} save={save} specId={def.specId} />}
      {withdraw && <Withdraw row={withdraw} t={t} save={save} close={() => setWithdraw(null)} />}
    </section>
  );
}

function NewRow({ t, cols, rec, save, specId }) {
  const [v, setV] = useState({});
  const [busy, run] = useBusy();
  const [open, setOpen] = useState(!(rec.rows[t.name] || []).length);
  if (!open) return <p><button className="btn alt" onClick={() => setOpen(true)}>Add {t.itemLabel.toLowerCase()}</button></p>;
  const add = e => {
    e.preventDefault();
    const values = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fromInput(cols.find(f => f.name === k), x)]).filter(([, x]) => x !== null));
    run(async () => { if (await save('addRow', { table: t.name, values })) setV({}); });
  };
  return (
    <form className="formcard" onSubmit={add}>
      <h3>New {t.itemLabel.toLowerCase()}</h3>
      {cols.map(f => {
        const id = `new-${t.name}-${f.name}`;
        const value = f.name in v ? v[f.name] : toInput(f, undefined);
        return (
          <div key={f.name} className="field">
            {f.kind !== 'checkbox' && <label className="f" id={id + '-l'} htmlFor={id}>{f.label}</label>}
            {f.rule_text && <p className="help">{f.rule_text}</p>}
            <Input f={f} id={id} value={value} set={x => setV(Object.assign({}, v, { [f.name]: x }))} commit={() => {}} options={rec.options?.[t.name + '.' + f.name]} />
          </div>
        );
      })}
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Adding…' : `Add ${t.itemLabel.toLowerCase()}`}</button><button type="button" className="btn quiet" onClick={() => setOpen(false)}>Close</button></div>
      <p className="help" style={{ marginTop: 8 }}>{specId ? 'Flags show on each row once it is added. They never stop you.' : ''}</p>
    </form>
  );
}

function Withdraw({ row, t, save, close }) {
  const [reason, setReason] = useState('');
  const [busy, run] = useBusy();
  return (
    <Dialog title={`Withdraw ${t.itemLabel.toLowerCase()} ${row.code ?? ''}`} onClose={close}>
      <p>The row stays, with your reason, for your coach. Nothing is deleted.</p>
      <Field label="Why are you withdrawing it?" id="wd-r"><textarea id="wd-r" value={reason} onChange={e => setReason(e.target.value)} /></Field>
      <button className="btn" disabled={busy} onClick={() => run(async () => { if (await save('withdrawRow', { table: t.name, rowId: row.rowId, reason })) close(); })}>{busy ? 'Withdrawing…' : 'Withdraw it'}</button>
    </Dialog>
  );
}

// DEC-3, HK-17: the owner types the sentence. L5 for the Anchor, L11 for the freeze, L22 for an Official Seat Card.
const DECLARE = {
  lock: { fn: 'lockAnchor', sentence: COPY.anchorDeclaration, title: 'Lock my Anchor', done: 'Locked your Anchor.',
    help: 'Only you can lock it, once your coach\'s four-question test has passed and your own checks are done.' },
  freeze: { fn: 'freezeWorkflow', sentence: COPY.freezeDeclaration, title: 'Freeze my workflow', done: 'Froze your workflow',
    help: 'Only on the result Held, with a complete chain. Once frozen, it changes only by a deliberate decision.' },
  official: { fn: 'makeCardOfficial', sentence: COPY.officialDeclaration, title: 'Make my card Official', done: 'Made your card Official',
    help: `Only on the seat result “Seat decided without me”. ${COPY.officialLocked}` },
  // L32, L33: once everything before it is complete and the evidence stack passes. No signature (DEC-3).
  baseline: { fn: 'freezeBaseline', sentence: COPY.baselineDeclaration, title: 'Freeze my baseline', done: 'Froze your baseline',
    help: 'Only once your records are complete and all six records of your evidence stack pass. The number and the records behind it then become read-only: a genuine error later is a dated correction note, never an edit.' },
  // L45: the sheet and card together, once the baseline is frozen and the gate says go.
  initiative: { fn: 'lockInitiative', sentence: COPY.lockDeclaration, title: 'Lock my sheet and card', done: 'Locked your sheet and card',
    help: 'Only once your baseline is frozen, the gate says go, and your sheet and Rollback Trigger Card are complete. They lock together, with your statement and the gate, before your window starts. After that a change is a dated note, never an edit.' },
};
const LOCKED = { lock: 'Locked', freeze: 'Frozen', official: 'Official', baseline: 'Frozen', initiative: 'Locked' };
function Declare({ kind, rec, apply }) {
  const d = DECLARE[kind];
  const [typed, setTyped] = useState('');
  const toast = useToast();
  const [busy, run] = useBusy();
  const go = e => {
    e.preventDefault();
    run(async () => {
      try { const out = await hkCall(d.fn, { declaration: typed }); apply(out); toast(d.done + (out.notice ? ' ' + out.notice : '')); }
      catch (err) { toast(err.message, true); }
    });
  };
  return (
    <form className="box" onSubmit={go}>
      <h3>{d.title}</h3>
      <p className="small">{d.help}</p>
      <Field label={`Type: “${d.sentence}”`} id={'dc-' + kind}><input id={'dc-' + kind} type="text" value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" /></Field>
      <button className="btn" disabled={busy || !typed.trim()}>{busy ? 'Saving…' : d.title}</button>
      {rec.versionNo && !['official', 'baseline'].includes(kind) && <p className="help" style={{ marginTop: 8 }}>This takes version {rec.versionNo}.</p>}
    </form>
  );
}

// L6, L12, L22: after a lock, a freeze or an Official card, a change is a new, dated decision with a reason. Never a
// quiet edit. A change can be to the record's own fields or to a row's (a Seat Card's limit, for example).
function Decision({ def, top, rec, save, lock, fn = 'recordChange', title, note, button = 'Record a change' }) {
  const editable = [...top.filter(f => !f.system).map(f => ({ key: f.name, f, label: f.label })),
    ...def.tables.flatMap(t => (rec.rows[t.name] || []).filter(r => !r.withdrawn).flatMap(r => def.fields.filter(f => f.table === t.name && !f.system)
      .map(f => ({ key: `${t.name}:${r.rowId}:${f.name}`, f, label: `${t.itemLabel} ${r.code ?? ''}: ${f.label}`, table: t.name, rowId: r.rowId }))))];
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(editable[0]?.key || '');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [busy, run] = useBusy();
  const c = editable.find(x => x.key === key), f = c?.f;
  const values = () => (c.table ? { [c.table]: [{ rowId: c.rowId, [f.name]: fromInput(f, value) }] } : { [f.name]: fromInput(f, value) });
  return (
    <section className="box">
      <h3>{title || `${LOCKED[lock.kind]} on ${fmtDate(lock.at.slice(0, 10))}`}</h3>
      <p className="small">{note || `Version ${lock.versionNo}. A later change is a new, dated decision with a reason, in the change log.`}</p>
      {!open ? <button className="btn sm alt" onClick={() => setOpen(true)}>{button}</button> : (
        <form onSubmit={e => { e.preventDefault(); run(async () => { if (await save(fn, { values: values(), reason })) setOpen(false); }); }}>
          <Field label="What changes" id="dz-f"><select id="dz-f" value={key} onChange={e => { setKey(e.target.value); setValue(''); }}>{editable.map(x => <option key={x.key} value={x.key}>{x.label}</option>)}</select></Field>
          {f && <div className="field"><label className="f" id="dz-v-l" htmlFor="dz-v">New value</label><Input f={f} id="dz-v" value={value} set={setValue} commit={() => {}} /></div>}
          <Field label="Why" id="dz-r"><textarea id="dz-r" value={reason} onChange={e => setReason(e.target.value)} required /></Field>
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : fn === 'reviseLoops' ? 'Save the revision' : 'Record the change'}</button>
        </form>
      )}
    </section>
  );
}

// M5-Q11: the seat holder is picked from the Person Register; someone not in it yet is added there, from here. The
// name goes only into the register's private field (V2).
const STAGES = ['Enquiry', 'Quotation', 'Approval', 'Delivery', 'Invoicing', 'Payment']; // DEC-1
function AddPerson({ reload }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ name_private: '', function: '', step_in_chain: '', what_they_touch: '' });
  const toast = useToast();
  const [busy, run] = useBusy();
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const add = e => {
    e.preventDefault();
    run(async () => {
      try { const out = await hkCall('addRow', { recordId: 'M1-C', table: 'register', values: v }); toast(`Added ${out.row.code} to your Person Register`); setOpen(false); await reload(); }
      catch (err) { toast(err.message, true); }
    });
  };
  if (!open) return <section className="box"><h3>Not in your Person Register?</h3><p className="small">Add the person there, then choose them as the seat holder.</p><button className="btn sm alt" onClick={() => setOpen(true)}>Add a person</button></section>;
  return (
    <form className="box" onSubmit={add}>
      <h3>Add a person</h3>
      <p className="small">They join your Person Register with the next number. Their name stays private.</p>
      <Field label="Name (private)" id="ap-n"><input id="ap-n" type="text" value={v.name_private} onChange={e => set('name_private', e.target.value)} autoComplete="off" required /></Field>
      <Field label="What they do (their seat)" id="ap-f"><input id="ap-f" type="text" value={v.function} onChange={e => set('function', e.target.value)} required /></Field>
      <Field label="Where they sit in the chain" id="ap-s"><select id="ap-s" value={v.step_in_chain} onChange={e => set('step_in_chain', e.target.value)} required><option value="">Choose…</option>{STAGES.map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="What they touch" id="ap-t"><input id="ap-t" type="text" value={v.what_they_touch} onChange={e => set('what_they_touch', e.target.value)} required /></Field>
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Adding…' : 'Add the person'}</button><button type="button" className="btn quiet" onClick={() => setOpen(false)}>Close</button></div>
    </form>
  );
}

function Versions({ where, def, n }) {
  const q = useHk('listVersions', where, [n]);
  return (
    <section className="box">
      <h3>Versions</h3>
      <Load q={q} what="the versions">{list => list.length ? (
        <ul className="ruled tight">
          {list.map(v => <li key={v.id} className="small"><span className="grow"><b>Version {v.versionNo}</b>{v.reason ? `: ${v.reason}` : ''}{v.pinnedBy ? `. Tested in ${v.pinnedBy}` : ''}{v.lockedAt ? `. ${def.record === 'M2-F' ? 'Locked' : ['M5-C', 'M5-H'].includes(def.record) ? 'Official' : 'Frozen'}` : ''}</span><span className="mute">{fmtDate(v.on)}</span></li>)}
        </ul>
      ) : <p className="small mute">Each save of {def.title} keeps a version.</p>}</Load>
    </section>
  );
}

