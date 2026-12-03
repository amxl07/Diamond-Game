// Mission records: save, rows, codes, links and timestamps (A1, A3, A4, L3, L10, P5). Versions, pins and locks
// are in versions.js; every write goes through write() below so they apply to every kind of change.
//
// An hk_records row is one owner's record (one per owner, record and instance):
//   { id, ownerId, cohortId, missionId, recordId, instance, context, data, rows: { table: [row] }, rowSeq,
//     flagsOpen, versionNo, lock, pinnedBy, changeLog, reissue, createdAt, updatedAt }            (A1)
// A row: { rowId, seq?, code?, from?, data, history: [{ data, at, by }], withdrawn: { reason, at, by } | null,
//   backDated?, createdAt, updatedAt }. Rows are never removed and rowIds never reused (L10).
import { refuse, clone, istDate } from '@diamond/core/lib/util.js';
import { newId } from '@diamond/core/store/memory-store.js';
import { RECORDS, missionRecords, MISSIONS } from '../config/programme.js';
import { normalise, filled } from './fields.js';
import { scan } from './flags.js';
import { CUSTOM } from './flags-custom/index.js';
import { nextCode, checkGroup, groupNo } from './codes.js';
import { contradictionResult } from './calcs.js';
import { nowIso, reach, seesPrivate } from './access.js';
import * as V from './versions.js';
import * as M from './missions.js';

const ENTRIES = ['M1-D2', 'entries']; // L3: an entry is never overwritten; it is split or its words restored
const RUNS = ['M4-E', 'test_log'];    // L10: a run stays on the log; it is edited, never withdrawn
const is = (def, t, [r, n]) => def.record === r && t.name === n;
const label = f => f.label || f.name;
const stable = x => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k2 => [k2, v[k2]])) : v));
export const sameValue = (a, b) => stable(a) === stable(b);

/* ---------------- finding records ---------------- */
export function defFor(recordId) {
  const def = RECORDS[recordId];
  if (!def) refuse('input', `There is no record ${recordId}.`);
  if (def.store === 'coach') refuse('role', `${recordId} is a coach confirmation record. Only the coach writes it (L16).`);
  if (def.store === 'scorecard') refuse('input', `${recordId} is kept on the scorecard, not as a record.`);
  return def;
}
export function instanceOf(def, instance) {
  const n = instance ?? null;
  if (!def.instance) {
    if (n !== null) refuse('input', `${def.title} is one record, not one per scan or order.`);
    return null;
  }
  const { kind, count } = def.instance;
  if (!Number.isInteger(n) || n < 1 || n > count) refuse('input', `Which ${kind}? ${def.title} is kept per ${kind}: give a ${kind} number from 1 to ${count}.`);
  return n;
}
export const find = (ctx, ownerId, recordId, instance) => ctx.store.one('hk_records', { ownerId, recordId, instance: instance ?? null });
export const findAll = (ctx, ownerId, recordId) => ctx.store.find('hk_records', { ownerId, recordId });

function blank(ctx, owner, def, instance) {
  const at = nowIso(ctx);
  return {
    id: newId('hk_records'), ownerId: owner.id, cohortId: owner.cohortId, missionId: def.mission, recordId: def.record, instance,
    context: 'hackathon', data: {}, rows: Object.fromEntries(Object.keys(def.tables).map(t => [t, []])), rowSeq: 0,
    flagsOpen: [], versionNo: null, lock: null, pinnedBy: null, changeLog: [], reissue: null, createdAt: at, updatedAt: at,
  };
}

/* ---------------- one value at a time ---------------- */
// Clean what the owner sent for one level (the record, or one row): unknown names are refused, system fields are
// ignored (the app fills them), and each value is checked for its kind (fields.js).
function clean(def, level, input, where) {
  const out = {};
  for (const [name, raw] of Object.entries(input || {})) {
    if (name === 'rowId') continue;
    const f = level.find(x => x.name === name);
    if (!f) {
      if (def.fields.some(x => x.name === name && x.system)) continue;
      refuse('input', `${def.title}: there is no field “${name}”.`);
    }
    if (f.system) continue;
    const kindOf = f.kind === 'select' && f.choices_from ? { ...f, kind: 'link' } : f;
    const r = normalise(kindOf, raw);
    if (!r.ok) refuse('input', `${where}${label(f)}: ${r.error}`);
    out[name] = r.value;
  }
  return out;
}

// A4: a link holds the target's code or id, and the target must exist, belong to this owner and not be withdrawn.
async function checkLink(ctx, rec, def, key, value, spec, where, row) {
  if (value === null || spec.derived) return value;
  const f = def.fields.find(x => x.name === key.split('.').pop());
  const cite = spec.rule || 'A4';
  if (spec.newGroup) {
    const others = rec.rows[key.split('.')[0]].filter(r => r !== row && !r.withdrawn);
    return checkGroup(value, others.reduce((m, r) => Math.max(m, groupNo(r.data.group_id)), 0));
  }
  if (spec.group) {
    const g = String(value).trim().toUpperCase();
    const pairs = (await findAll(ctx, rec.ownerId, spec.group)).flatMap(r => r.rows.pairs || []);
    if (!pairs.some(r => !r.withdrawn && r.data.group_id === g)) refuse('input', `${cite} ${where}${label(f)}: “${value}” is not a Failure Group in your ${RECORDS[spec.group].title}.`);
    return g;
  }
  const [target, table] = spec.row;
  const title = RECORDS[target].title;
  const hit = (await findAll(ctx, rec.ownerId, target)).flatMap(r => r.rows[table] || []).find(r => String(r.code) === String(value));
  if (!hit) refuse('input', `${cite} ${where}${label(f)}: “${value}” is not in your ${title}.`);
  if (hit.withdrawn) refuse('input', `${cite} ${where}${label(f)}: “${value}” was withdrawn from your ${title}. Choose another.`);
  if (spec.confirmed && !hit.data.owner_confirmed) refuse('input', `${cite} ${where}${label(f)}: confirm ${value} first. Only owner-confirmed Pain Scan entries can be used.`);
  if (spec.contradiction && contradictionResult(hit.data) !== 'Contradiction')
    refuse('input', `L4 ${where}${label(f)}: an evidence chain row needs a contradiction whose test result is “Contradiction”. ${value} is not one.`);
  return value;
}
async function checkLinks(ctx, rec, def, values, prefix, where, row) {
  for (const [key, spec] of Object.entries(def.links)) {
    const [t, name] = key.includes('.') ? key.split('.') : [null, key];
    if ((t || null) !== (prefix || null) || !(name in values)) continue;
    const v = values[name];
    values[name] = Array.isArray(v) ? await Promise.all(v.map(x => checkLink(ctx, rec, def, key, x, spec, where, row))) : await checkLink(ctx, rec, def, key, v, spec, where, row);
  }
  return values;
}
const merge = (data, values) => {
  const next = { ...data };
  for (const [k, v] of Object.entries(values)) { if (v === null) delete next[k]; else next[k] = v; }
  return next;
};

/* ---------------- rows ---------------- */
const tableOf = (def, name) => def.tables[name] || refuse('input', `${def.title} has no table “${name}”.`);
const rowAt = (rec, t, rowId) => rec.rows[t.name].find(r => r.rowId === rowId) || refuse('input', `${t.label}: there is no row ${rowId}.`);
const rowWhere = (t, row) => (row ? `${t.itemLabel} ${row.code ?? ''}`.trim() : 'New ' + t.itemLabel.toLowerCase()) + ', ';
function stamp(t, row) { // A3: a run saved on a later day than its log date is back-dated
  if (t.name !== 'test_log') return;
  row.backDated = !!(row.data.log_date && istDate(Date.parse(row.data.entry_timestamp)) > row.data.log_date);
}

export async function addRowIn(ctx, rec, def, t, input) {
  const active = rec.rows[t.name].filter(r => !r.withdrawn).length;
  if (t.max != null && active + 1 > t.max) refuse('input', `${t.label}: ${t.max} at most.`);
  const values = await checkLinks(ctx, rec, def, clean(def, t.columns, input, rowWhere(t, null)), t.name, rowWhere(t, null), null);
  const at = nowIso(ctx);
  const row = { rowId: 'r' + ++rec.rowSeq, data: merge({}, values), history: [], withdrawn: null, createdAt: at, updatedAt: at };
  if (t.code) { const c = nextCode(t, rec.rows[t.name], rec.instance); row.seq = c.seq; row.code = c.code; row.data[t.code.field] = c.code; }
  if (is(def, t, RUNS)) row.data.entry_timestamp = at; // the system's time, never the owner's (A3, G6)
  stamp(t, row);
  rec.rows[t.name].push(row);
  return row;
}
export async function editRowIn(ctx, rec, def, t, rowId, input) {
  const row = rowAt(rec, t, rowId);
  const where = rowWhere(t, row);
  if (row.withdrawn) refuse('rule', `${where}this row was withdrawn. It stays as it was.`);
  const values = await checkLinks(ctx, rec, def, clean(def, t.columns, input, where), t.name, where, row);
  const next = merge(row.data, values);
  if (sameValue(next, row.data)) return row;
  if (is(def, t, ENTRIES)) refuse('rule', `L3 ${where}an entry is never overwritten. Split it, or restore its words: the entry stays and the new words take the next code.`);
  row.history.push({ data: row.data, at: nowIso(ctx), by: ctx.user.id });
  row.data = next;
  row.updatedAt = nowIso(ctx);
  stamp(t, row);
  return row;
}
export function withdrawRowIn(ctx, rec, def, t, rowId, reason) {
  const row = rowAt(rec, t, rowId);
  if (is(def, t, RUNS)) refuse('rule', 'L10 A run stays on the test log, breaks as well as passes. If it was logged wrong, edit it: your coach still sees what it said before.');
  if (row.withdrawn) refuse('rule', `${rowWhere(t, row)}this row was withdrawn already.`);
  if (!filled(reason)) refuse('input', 'Say why you are withdrawing it. The row stays, with your reason, for your coach.');
  row.withdrawn = { reason: String(reason).trim(), at: nowIso(ctx), by: ctx.user.id };
  row.updatedAt = nowIso(ctx);
  return row;
}

/* ---------------- what the app fills in ---------------- */
async function derive(ctx, rec, def) {
  for (const [name, fn] of Object.entries(def.instance?.fields || {})) rec.data[name] = fn(rec.instance);
  if (def.record === 'M2-F' && !rec.data.lock_status) rec.data.lock_status = 'Draft';
  if (def.record === 'M3-A') { // L6: link to the locked Anchor version, never a typed copy. With none locked
    const anchor = await find(ctx, rec.ownerId, 'M2-F', null); // (a draft, or out on reissue) a link already made stays.
    const v = anchor?.lock && await V.versionRow(ctx, anchor, anchor.lock.versionNo);
    if (v) rec.data.anchor_version_ref = v.id;
  }
  if (def.record === 'M4-A') { // L8: line 1 comes from the Bottleneck Note; the rest are links (A4)
    const note = await find(ctx, rec.ownerId, 'M3-F', null), flow = await find(ctx, rec.ownerId, 'M3-A', null);
    if (note) { rec.data.bottleneck_ref = note.id; if (note.data.group_id) rec.data.failure_group_id = note.data.group_id; }
    if (flow) rec.data.flow_ref = flow.id;
    if (!filled(rec.data.line1_bottleneck) && filled(note?.data.bottleneck_sentence)) rec.data.line1_bottleneck = note.data.bottleneck_sentence;
  }
}

// L1, P6: a Pain Scan record S{n}, catch-up scans included, is created only when Scan Plan slot n shows Agreed with
// consent recorded, and it is saved only with consent confirmed. (E3, the same person in both, comes in Phase 4.)
async function consent(ctx, rec, found) {
  if (!found) {
    const slot = await find(ctx, rec.ownerId, 'M1-E', rec.instance);
    if (slot?.data.consent_status !== 'Agreed' || slot.data.consent_recorded !== true)
      refuse('rule', `L1 Pain Scan S${rec.instance} needs Scan Plan slot ${rec.instance} to show Agreed, with consent recorded, before the scan record is made.`);
  }
  if (rec.data.consent_confirmed !== true) refuse('rule', `L1 Confirm that they agreed to the scan (consent confirmed) to save Pain Scan S${rec.instance}.`);
}

/* ---------------- flags (F1: they are saved, they never block) ---------------- */
const SHARED = new Set(['verdict_word', 'money_figure', 'private_name']);
const scanDefs = {};
function scanDef(def) { // the record in the shape flags.scan reads, keeping only flags this record can run
  if (scanDefs[def.record]) return scanDefs[def.record];
  const spec_id = def.worksheets[0], custom = CUSTOM[spec_id]?.flags || {};
  const keep = f => ({ ...f, flags: (f.flags || []).filter(k => SHARED.has(k) || (k.startsWith('custom:') && custom[k.slice(7)])) });
  return (scanDefs[def.record] = { spec_id, fields: [...def.top.map(keep), ...Object.values(def.tables).map(t => ({ name: t.name, kind: 'row_table', columns: t.columns.map(keep) }))] });
}
export async function privateNames(ctx, ownerId) { // F8: the names in the Person Register's private field
  return (await findAll(ctx, ownerId, 'M1-C')).flatMap(r => (r.rows.register || []).map(x => x.data.name_private)).filter(Boolean);
}
async function flagsFor(ctx, rec, def) {
  const active = Object.fromEntries(Object.keys(def.tables).map(t => [t, rec.rows[t].filter(r => !r.withdrawn)]));
  const values = { ...rec.data, ...Object.fromEntries(Object.entries(active).map(([t, rows]) => [t, rows.map(r => r.data)])) };
  const out = scan(scanDef(def), values, { privateNames: await privateNames(ctx, rec.ownerId) })
    .map(({ row, ...f }) => (f.table ? { ...f, rowId: active[f.table][row].rowId } : f));
  if (def.record === 'M4-A') { // L8: a warning to the coach, never a block
    const note = await find(ctx, rec.ownerId, 'M3-F', null);
    const copied = note?.data.bottleneck_sentence;
    if (filled(copied) && filled(rec.data.line1_bottleneck) && rec.data.line1_bottleneck !== copied)
      out.push({ field: 'line1_bottleneck', key: 'L8', coach: true, message: 'Line 1 is not the same as the Bottleneck Note. It is copied from there and changes only to correct a typo.' });
  }
  return out;
}

/* ---------------- the one write path ---------------- */
// write(ctx, owner, def, instance, apply, { confirmRestart, decision, reason }) -> { rec, out, restartsTest }
// apply(rec) changes rec.data and rec.rows in memory. Nothing is stored if apply or a guard refuses. The mission's
// state decides first whether its records can change at all (missions.guardWrite: P3, L15, R4, R7).
export async function write(ctx, owner, def, instance, apply, opts = {}) {
  const mission = await M.guardWrite(ctx, owner, def);
  const found = await find(ctx, owner.id, def.record, instance);
  const rec = found || blank(ctx, owner, def, instance);
  V.guardLock(rec, def, opts);
  const before = clone({ data: rec.data, rows: rec.rows });
  const out = await apply(rec);
  await derive(ctx, rec, def);
  M.guardChange(mission, def, before, rec);
  if (def.record === 'M1-D1') await consent(ctx, rec, found);
  const changed = !sameValue(before, { data: rec.data, rows: rec.rows });
  if (opts.decision && !changed) refuse('input', 'Nothing changed. A decision changes something and says why.');
  let restartsTest = null;
  if (changed && rec.pinnedBy) { V.guardPin(rec, def, before, opts); restartsTest = rec.pinnedBy; rec.pinnedBy = null; }
  if (changed || !found) {
    rec.flagsOpen = await flagsFor(ctx, rec, def);
    rec.updatedAt = nowIso(ctx);
    const version = changed && (def.versioned || rec.versionNo != null) ? await V.bump(ctx, rec, def, opts) : null;
    if (found) await ctx.store.update('hk_records', rec.id, rec); else await ctx.store.insert('hk_records', rec);
    if (opts.decision) await V.logDecision(ctx, rec, version, opts.reason);
  }
  return { rec, out, restartsTest };
}

// Top-level values and row tables, as a form sends them: a row with a rowId is an edit, one without is new, and a
// row left out is left as it is (L10).
async function applyValues(ctx, rec, def, values) {
  if (def.record === 'M2-F' && values?.lock_status === 'Locked' && !rec.lock)
    refuse('rule', 'L5 Locking the Anchor is its own step. Only you can lock it, once your coach\'s four-question test has passed and your own checks are done.');
  const top = {};
  for (const [k, v] of Object.entries(values || {})) {
    if (!def.tables[k]) { top[k] = v; continue; }
    if (!Array.isArray(v)) refuse('input', `${def.tables[k].label}: send the rows as a list.`);
    for (const row of v) row?.rowId ? await editRowIn(ctx, rec, def, def.tables[k], row.rowId, row) : await addRowIn(ctx, rec, def, def.tables[k], row);
  }
  rec.data = merge(rec.data, await checkLinks(ctx, rec, def, clean(def, def.top, top, ''), null, '', null));
}

/* ---------------- reading ---------------- */
function strip(def, data, keepPrivate) {
  if (keepPrivate || !data) return data;
  const priv = new Set(def.fields.filter(f => f.private).map(f => f.name));
  return Object.fromEntries(Object.entries(data).filter(([k]) => !priv.has(k)));
}
async function resolve(ctx, def, rec, keepPrivate) { // A4: show linked values by reading the target
  const linked = {};
  for (const [key, spec] of Object.entries(def.links)) {
    const [t, name] = key.includes('.') ? key.split('.') : [null, key];
    const values = (t ? rec.rows[t].map(r => r.data[name]) : [rec.data[name]]).flat().filter(v => v != null);
    for (const v of values) {
      if (linked[v] || spec.newGroup || spec.group) continue;
      if (spec.row) {
        const [target, table] = spec.row;
        for (const r of await findAll(ctx, rec.ownerId, target)) {
          const hit = (r.rows[table] || []).find(x => String(x.code) === String(v));
          if (hit) linked[v] = { recordId: target, instance: r.instance, code: hit.code, data: strip(RECORDS[target], hit.data, keepPrivate), withdrawn: hit.withdrawn };
        }
      } else if (spec.record) {
        const r = await ctx.store.get('hk_records', v);
        if (r && r.ownerId === rec.ownerId) linked[v] = { recordId: r.recordId, instance: r.instance, data: strip(RECORDS[r.recordId], r.data, keepPrivate) };
      } else if (spec.version) {
        const x = await ctx.store.get('hk_versions', v);
        if (x && x.ownerId === rec.ownerId) linked[v] = V.present(x, keepPrivate);
      }
    }
  }
  return linked;
}
export async function view(ctx, rec, def) {
  const keep = seesPrivate(ctx);
  const rows = Object.fromEntries(Object.entries(rec.rows).map(([t, list]) => [t, list.map(r => ({
    ...r, data: strip(def, r.data, keep), history: r.history.map(h => ({ ...h, data: strip(def, h.data, keep) })) }))]));
  const { rowSeq, ...rest } = rec;
  return { ...rest, title: def.title, data: strip(def, rec.data, keep), rows, linked: await resolve(ctx, def, rec, keep) };
}

export async function getRecord(ctx, args) {
  let rec, def;
  if (args.id) {
    rec = await ctx.store.get('hk_records', args.id);
    if (!rec) refuse('assign', 'Not found, or this owner is not assigned to you.');
    await reach(ctx, rec.ownerId, { content: true, what: 'Opened ' + rec.recordId, ref: rec.id });
    def = RECORDS[rec.recordId];
  } else {
    def = defFor(args.recordId);
    const instance = instanceOf(def, args.instance);
    const ownerId = ctx.role === 'owner' ? (args.ownerId ?? ctx.person.ownerId) : args.ownerId;
    const owner = await reach(ctx, ownerId, { content: true, what: 'Opened ' + def.record });
    rec = (await find(ctx, owner.id, def.record, instance)) || { ...blank(ctx, owner, def, instance), id: null, createdAt: null, updatedAt: null };
  }
  return view(ctx, rec, def);
}

export async function mission(ctx, owner, missionId) {
  const m = MISSIONS.find(x => x.id === missionId);
  if (!m) refuse('input', `There is no mission ${missionId}.`);
  const saved = await ctx.store.find('hk_records', { ownerId: owner.id, missionId });
  const row = await M.missionRow(ctx, owner, missionId);
  return {
    missionId, name: m.name, step: m.step, state: row.state, final: !!row.final, standbyUntil: row.standbyUntil,
    records: missionRecords(missionId).map(def => ({
      recordId: def.record, title: def.title, cardinality: def.cardinality, store: def.store,
      instance: def.instance ? { kind: def.instance.kind, count: def.instance.count } : null,
      saved: saved.filter(r => r.recordId === def.record).sort((a, b) => (a.instance ?? 0) - (b.instance ?? 0)).map(r => ({
        id: r.id, instance: r.instance, updatedAt: r.updatedAt, versionNo: r.versionNo, locked: !!r.lock, pinned: !!r.pinnedBy, flags: r.flagsOpen.length })),
    })),
  };
}

/* ---------------- the owner's changes ---------------- */
const target = args => { const def = defFor(args.recordId); return { def, instance: instanceOf(def, args.instance) }; };
const result = async (ctx, def, { rec, out, restartsTest }) => ({ ...(await view(ctx, rec, def)), ...(restartsTest ? { restartsTest } : {}), ...out });
const rowResult = async (ctx, def, t, { rec, out, restartsTest }) => {
  const r = await view(ctx, rec, def);
  return { record: { ...r, ...(restartsTest ? { restartsTest } : {}) }, row: r.rows[t.name].find(x => x.rowId === out.rowId), ...(out.codes ? { codes: out.codes } : {}) };
};
const opts = a => ({ confirmRestart: a.confirmRestart === true });

export async function saveRecord(ctx, owner, a) {
  const { def, instance } = target(a);
  return result(ctx, def, await write(ctx, owner, def, instance, async rec => { await applyValues(ctx, rec, def, a.values); return {}; }, opts(a)));
}
export async function recordChange(ctx, owner, a) { // L6, L12: a new, dated decision with a reason
  const { def, instance } = target(a);
  if (!filled(a.reason)) refuse('input', 'Say why you are changing it. The change is saved as a new, dated decision with your reason.');
  return result(ctx, def, await write(ctx, owner, def, instance, async rec => { await applyValues(ctx, rec, def, a.values); return {}; }, { decision: true, reason: String(a.reason).trim() }));
}
export async function addRow(ctx, owner, a) {
  const { def, instance } = target(a), t = tableOf(def, a.table);
  return rowResult(ctx, def, t, await write(ctx, owner, def, instance, async rec => ({ rowId: (await addRowIn(ctx, rec, def, t, a.values)).rowId }), opts(a)));
}
export async function editRow(ctx, owner, a) {
  const { def, instance } = target(a), t = tableOf(def, a.table);
  return rowResult(ctx, def, t, await write(ctx, owner, def, instance, async rec => ({ rowId: (await editRowIn(ctx, rec, def, t, a.rowId, a.values)).rowId }), opts(a)));
}
export async function withdrawRow(ctx, owner, a) {
  const { def, instance } = target(a), t = tableOf(def, a.table);
  return rowResult(ctx, def, t, await write(ctx, owner, def, instance, async rec => ({ rowId: withdrawRowIn(ctx, rec, def, t, a.rowId, a.reason).rowId }), opts(a)));
}

// L3: splitting an entry, or restoring the words someone actually said, keeps the original and gives the new
// words the next code. New entries start unconfirmed (DEC-4): the owner confirms each one.
async function replaceEntry(ctx, owner, a, parts, why) {
  const def = defFor('M1-D2'), instance = instanceOf(def, a.instance), t = def.tables.entries;
  return rowResult(ctx, def, t, await write(ctx, owner, def, instance, async rec => {
    const row = rowAt(rec, t, a.rowId);
    if (row.withdrawn) refuse('rule', `${row.code} was withdrawn. It stays as it was.`);
    row.withdrawn = { reason: '', at: nowIso(ctx), by: ctx.user.id }; // frees its place before the new entries
    const codes = [];
    for (const p of parts) {
      const added = await addRowIn(ctx, rec, def, t, { layer: p.layer ?? row.data.layer, verbatim_text: p.verbatim_text });
      added.from = row.code; codes.push(added.code);
    }
    row.withdrawn.reason = why(codes);
    row.updatedAt = nowIso(ctx);
    return { rowId: row.rowId, codes };
  }));
}
export async function splitEntry(ctx, owner, a) {
  if (!Array.isArray(a.parts) || a.parts.length < 2 || !a.parts.every(p => filled(p?.verbatim_text))) refuse('input', 'Split it into two or more entries, each with the exact words.');
  return replaceEntry(ctx, owner, a, a.parts, codes => 'Split into ' + codes.join(', '));
}
export async function restoreEntry(ctx, owner, a) {
  if (!filled(a.verbatim_text)) refuse('input', 'Write their exact words.');
  return replaceEntry(ctx, owner, a, [{ layer: a.layer, verbatim_text: a.verbatim_text }], codes => 'Words restored in ' + codes[0]);
}
export async function confirmEntry(ctx, owner, a) { // DEC-4: one entry at a time
  const def = defFor('M1-D2'), instance = instanceOf(def, a.instance), t = def.tables.entries;
  return rowResult(ctx, def, t, await write(ctx, owner, def, instance, async rec => {
    const row = rowAt(rec, t, a.rowId);
    if (row.withdrawn) refuse('rule', `${row.code} was withdrawn. Confirm the entries that replaced it.`);
    if (!row.data.owner_confirmed) {
      row.history.push({ data: row.data, at: nowIso(ctx), by: ctx.user.id });
      row.data = { ...row.data, owner_confirmed: true };
      row.updatedAt = nowIso(ctx);
    }
    return { rowId: row.rowId };
  }));
}
