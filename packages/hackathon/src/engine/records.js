// Mission records: save, rows, codes, links and timestamps (A1, A3, A4, L3, L10, P5). Versions, pins and locks
// are in versions.js; every write goes through write() below so they apply to every kind of change.
//
// An hk_records row is one owner's record (one per owner, record and instance):
//   { id, ownerId, cohortId, missionId, recordId, instance, context, data, rows: { table: [row] }, rowSeq,
//     flagsOpen, versionNo, lock, pinnedBy, changeLog, reissue, createdAt, updatedAt }            (A1)
// A row: { rowId, seq?, code?, from?, data, history: [{ data, at, by }], withdrawn: { reason, at, by } | null,
//   backDated?, createdAt, updatedAt }. Rows are never removed and rowIds never reused (L10).
import { Refusal, refuse, clone, istDate } from '@diamond/core/lib/util.js';
import { newId } from '@diamond/core/store/memory-store.js';
import { RECORDS, missionRecords, MISSIONS, GROWS } from '../config/programme.js';
import { SCAN_PLAN } from '../config/generated/scan-plan.js';
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { setting } from '../config/settings.js';
import { COPY } from '../config/copy.js';
import { normalise, filled, isYes } from './fields.js';
import { scan, nameMatchers } from './flags.js';
import { CUSTOM } from './flags-custom/index.js';
import { PREFILL as HANDOVER_PREFILL } from './flags-custom/B3L5.js';
import { nextCode, checkGroup, groupNo } from './codes.js';
import { CALC, contradictionResult, chainRowComplete, distinctPeopleCount } from './calcs.js';
import { nowIso, reach, seesPrivate } from './access.js';
import * as V from './versions.js';
import * as M from './missions.js';
import * as D from './derived.js';
import { items as day1Items, latestDay1 } from './day1.js';
import { missionGaps } from './complete.js';
import { addDays } from '@diamond/core/lib/util.js';

const ENTRIES = ['M1-D2', 'entries']; // L3: an entry is never overwritten; it is split or its words restored
const RUNS = ['M4-E', 'test_log'];    // L10: a run stays on the log; it is edited, never withdrawn
// The logs and the date each row is for. A row is added as it happens and is never withdrawn (L10, L24); the system
// stamps it (A3, L24, G6, G20) and one saved on a later day than its date is back-dated.
const LOGS = { 'M4-E.test_log': 'log_date', 'M5-F.override_log': 'override_date', 'M5-G.observed_decisions': 'obs_date', 'M8-E.deviation_log': 'observed_at',
  'M9-G.progress_log': 'entry_datetime', 'M9-H.strain_log': 'entry_datetime' };
// A log's date: a date, or the IST day of a date and time (M8-E observed_at).
const dayOf = v => (typeof v === 'string' && v.length > 10 ? istDate(Date.parse(v)) : v);
const logDate = (def, t) => LOGS[`${def.record}.${t.name}`];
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

// L32: the Evidence Stack Review starts with its six rows, one per record of the stack (B4L5), so they always have the
// same rowIds; the owner answers each.
// M9-D and M9-J: a row for each of the three numbers (performance, health, learning), so each is there once.
const SEEDED = { 'M7-G': () => ({ stack_review: D.STACK.map(type => ({ record_type: type })) }), // read when used: derived.js may still be loading
  'M9-D': () => ({ numbers: D.KINDS.map(kind => ({ kind })) }), 'M9-J': () => ({ results: D.KINDS.map(kind => ({ kind })) }) };
function blank(ctx, owner, def, instance) {
  const at = nowIso(ctx), seed = SEEDED[def.record]?.() || {};
  const rows = Object.fromEntries(Object.keys(def.tables).map(t => [t, (seed[t] || []).map((data, i) => ({ rowId: 'r' + (i + 1), data, history: [], withdrawn: null, createdAt: at, updatedAt: at }))]));
  return {
    id: newId('hk_records'), ownerId: owner.id, cohortId: owner.cohortId, missionId: def.mission, recordId: def.record, instance,
    context: 'hackathon', data: {}, rows, rowSeq: Object.values(rows).reduce((n, list) => n + list.length, 0),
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

// The places a row link may point to: one ([record, table]) or several (`rows`, M5-A's linked_event_id).
const sourcesOf = spec => spec.rows || [spec.row];
async function rowByCode(ctx, ownerId, spec, code) {
  for (const [target, table] of sourcesOf(spec)) {
    for (const r of await findAll(ctx, ownerId, target)) {
      const hit = (r.rows[table] || []).find(x => String(x.code) === String(code));
      if (hit) return { ...hit, recordId: target, instance: r.instance };
    }
  }
  return null;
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
  const title = sourcesOf(spec).map(([t]) => RECORDS[t].title).join(' or ');
  const hit = await rowByCode(ctx, rec.ownerId, spec, value);
  if (!hit) refuse('input', `${cite} ${where}${label(f)}: “${value}” is not in your ${title}.`);
  if (hit.withdrawn) refuse('input', `${cite} ${where}${label(f)}: “${value}” was withdrawn from your ${title}. Choose another.`);
  if (spec.confirmed && !hit.data.owner_confirmed) refuse('input', `${cite} ${where}${label(f)}: confirm ${value} first. Only owner-confirmed Pain Scan entries can be used.`);
  if (spec.chosen && !isYes(hit.data.selected)) refuse('input', `${cite} ${where}${label(f)}: ${value} is not one of the three decisions you chose. Only a chosen decision can have a Seat Card or be handed over.`);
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
function stamp(def, t, row) { // A3, L24: a log row saved on a later day than its date is back-dated
  const d = logDate(def, t);
  if (d) row.backDated = !!(row.data[d] && istDate(Date.parse(row.data.entry_timestamp)) > dayOf(row.data[d]));
}
// HK-52: a table that grows once its mission is Confirmed (the Person Register, for Mission 5's seat holder).
async function grows(ctx, rec, def, t) {
  const missionId = GROWS[`${def.record}.${t.name}`];
  return !!missionId && (await ctx.store.one('hk_missions', { ownerId: rec.ownerId, missionId }))?.state === 'Confirmed';
}

export async function addRowIn(ctx, rec, def, t, input) {
  const active = rec.rows[t.name].filter(r => !r.withdrawn).length;
  if (t.max != null && active + 1 > t.max && !(await grows(ctx, rec, def, t))) refuse('input', `${t.label}: ${t.max} at most.`);
  const values = await checkLinks(ctx, rec, def, clean(def, t.columns, input, rowWhere(t, null)), t.name, rowWhere(t, null), null);
  const at = nowIso(ctx);
  const row = { rowId: 'r' + ++rec.rowSeq, data: merge({}, values), history: [], withdrawn: null, createdAt: at, updatedAt: at };
  if (t.code) { const c = nextCode(t, rec.rows[t.name], rec.instance); row.seq = c.seq; row.code = c.code; row.data[t.code.field] = c.code; }
  if (logDate(def, t)) row.data.entry_timestamp = at; // the system's time, never the owner's (A3, L24, G6, G20)
  stamp(def, t, row);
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
  stamp(def, t, row);
  return row;
}
export function withdrawRowIn(ctx, rec, def, t, rowId, reason) {
  const row = rowAt(rec, t, rowId);
  if (is(def, t, RUNS)) refuse('rule', 'L10 A run stays on the test log, breaks as well as passes. If it was logged wrong, edit it: your coach still sees what it said before.');
  if (logDate(def, t)) refuse('rule', def.record === 'M8-E' ? 'S13 A deviation stays on its log. If it was logged wrong, edit it: your coach still sees what it said before. Never invent a deviation.'
    : def.mission === 'M9' ? 'L49 An entry stays on its log. If it was logged wrong, edit it: your coach still sees what it said before.'
    : `L24 ${t.itemLabel === 'Override' ? 'An override' : 'An observed decision'} stays on its log. If it was logged wrong, edit it: your coach still sees what it said before.`); // HK-50
  if (def.record === 'M7-G') refuse('rule', 'L32 The six records are fixed: answer the three questions for each.');
  if (row.withdrawn) refuse('rule', `${rowWhere(t, row)}this row was withdrawn already.`);
  if (!filled(reason)) refuse('input', 'Say why you are withdrawing it. The row stays, with your reason, for your coach.');
  row.withdrawn = { reason: String(reason).trim(), at: nowIso(ctx), by: ctx.user.id };
  row.updatedAt = nowIso(ctx);
  return row;
}

/* ---------------- what the app fills in ---------------- */
const activeRows = (rec, t) => (rec?.rows?.[t] || []).filter(r => !r.withdrawn);
const scanOf = code => (filled(code) ? String(code).trim().toUpperCase().split('-')[0] : null); // S1-04 is from scan S1
const pairOf = c => ({ entry_code_a: c?.entry_code_a ?? null, entry_code_b: c?.entry_code_b ?? null });
const RESULT = ['runs_logged', 'owner_rescue_count', 'extra_effort_count', 'workaround_count', 'bottleneck_reappeared_count', 'result'];

// Values worked out from other records are written on every save, and again when the records they come from change
// (DEPENDENTS, below). A withdrawn row stays as it was.
async function derive(ctx, rec, def) {
  for (const [name, fn] of Object.entries(def.instance?.fields || {})) rec.data[name] = fn(rec.instance);
  const id = def.record, ownerId = rec.ownerId;
  if (id === 'M2-F' && !rec.data.lock_status) rec.data.lock_status = 'Draft';
  if (id === 'M1-D1' && !filled(rec.data.person_ref)) { // E3: the scan is with the person in its Scan Plan slot
    const slot = await find(ctx, ownerId, 'M1-E', rec.instance);
    if (filled(slot?.data.person_ref)) rec.data.person_ref = slot.data.person_ref;
  }
  if (id === 'M2-A') { // each pair's test result (HK-9), and the people and seats behind its two entries
    const { scanPeople } = await D.chainContext(ctx, ownerId), reg = activeRows(await find(ctx, ownerId, 'M1-C', null), 'register');
    const seat = p => reg.find(r => r.code === p)?.data.function ?? null;
    for (const r of activeRows(rec, 'contradictions')) {
      const a = scanPeople[scanOf(r.data.entry_code_a)] ?? null, b = scanPeople[scanOf(r.data.entry_code_b)] ?? null;
      r.data = merge(r.data, { test_result: contradictionResult(r.data), person_ref_a: a, person_ref_b: b, seat_a: seat(a), seat_b: seat(b) });
    }
  }
  if (id === 'M2-B') { // distinct people behind each issue, counted from its chain links' entries
    const c = await D.chainContext(ctx, ownerId);
    const chain = activeRows(await find(ctx, ownerId, 'M2-C', null), 'chain').map(r => ({ issue_id: r.data.issue_id, ...pairOf(c.contradictions[r.data.contradiction_id]) }));
    for (const r of activeRows(rec, 'issues')) r.data = merge(r.data, { distinct_people_count: distinctPeopleCount(r.code, chain, c.scanPeople) });
  }
  if (id === 'M2-C') { // L4: a link's entries come from its contradiction; it is complete when all of it holds
    const c = await D.chainContext(ctx, ownerId);
    for (const r of activeRows(rec, 'chain')) {
      const pair = pairOf(c.contradictions[r.data.contradiction_id]);
      r.data = merge(r.data, { ...pair, scan_id_a: scanOf(pair.entry_code_a), scan_id_b: scanOf(pair.entry_code_b), chain_complete: chainRowComplete(r.data, c) });
    }
  }
  if (id === 'M3-E') { // HK-26: events in no matching pair, blank until there is a pair. A stray is not a failure.
    const pairs = activeRows(rec, 'pairs'), paired = new Set(pairs.filter(r => isYes(r.data.same_weakness)).flatMap(r => [r.data.event_id_a, r.data.event_id_b]));
    const events = (await findAll(ctx, ownerId, 'M3-D')).sort((x, y) => x.instance - y.instance).flatMap(r => activeRows(r, 'events')).map(r => r.code);
    rec.data = merge(rec.data, { stray: pairs.length ? events.filter(e => !paired.has(e)) : null });
  }
  if (id === 'M3-F') { // the incidents behind the chosen Failure Group (P10), and the owner's rescues across the orders
    const b = D.bottleneckFrom({ note: rec, pairs: await find(ctx, ownerId, 'M3-E', null), events: await findAll(ctx, ownerId, 'M3-D') });
    rec.data = merge(rec.data, { incident_count: b.incidentCount, distinct_orders: b.distinctOrders, dates: b.dates,
      minimum_met: b.incidentCount == null ? null : b.minimumMet, owner_rescue_count: b.ownerRescueCount });
  }
  if (id === 'M4-F') { // DEC-2: the four counts and the result, from the latest test's runs
    const r = await D.testResult(ctx, ownerId);
    rec.data = merge(rec.data, Object.fromEntries(RESULT.map(k => [k, r[k] ?? null])));
  }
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
  if (id === 'M5-B') { // P15: built on the workflow Mission 4 left; a link already made stays if there is none
    const v = await D.workflowVersion(ctx, ownerId);
    if (v) rec.data.workflow_version_ref = v.id;
  }
  if (id === 'M5-D') for (const r of rec.rows.holders || []) r.data.role = CALC.holdrole(r.data).holder_role; // A10: the People Role Map, never typed
  if (id === 'M5-E') { // S12, S10, L21: the length and the definition prefilled, the end, the minimum and the card version under test
    const { cards } = await D.handoverCard(ctx, ownerId);
    const tested = await D.testedCard(ctx, cards, (await D.handover(ctx, ownerId)).testId);
    const m = await ctx.store.one('hk_missions', { ownerId, missionId: 'M5' });
    for (const [k, v] of Object.entries(HANDOVER_PREFILL)) if (!filled(rec.data[k])) rec.data[k] = v; // S12: 7 days unless set
    const start = rec.data.test_start_date, length = rec.data.test_length_days;
    rec.data = merge(rec.data, {
      card_version_pinned: tested?.versionNo ?? null, standby_week_used: !!m?.standbyUsedAt, minimum_observed_decisions: MIN_OBSERVED,
      test_end_date: start && length ? addDays(start, length - 1 + (m?.standbyUsedAt ? setting('standby.days') : 0)) : null, // S10
    });
  }
  if (id === 'M5-H') { // A10: the counts and the seat result from the latest test's logs; A13: the Day 1 count from D1V3;
    // L22: the Adjusted card's version.
    const day1 = (await latestDay1(ctx, ownerId, 'D1V3'))?.data.owner_overrides_total;
    const h = await D.handover(ctx, ownerId, rec), cards = await find(ctx, ownerId, 'M5-C', null);
    const tested = await D.testedCard(ctx, cards, h.testId);
    const adjusted = String(rec.data.card_status ?? '').startsWith('Adjusted') && tested && cards.versionNo > tested.versionNo ? cards.versionNo : null;
    rec.data = merge(rec.data, { ...Object.fromEntries(RESULT_M5.map(k => [k, h[k] ?? null])), adjusted_version_no: adjusted,
      day1_override_baseline: Number.isInteger(day1) ? day1 : null });
  }
  if (id === 'M6-A') { // A11, HK-76: the candidate named as the Mission 3 flow is the flow Mission 4 tested; L26: if that
    // test did not hold, the flow starts as not stabilised
    const f = await D.m4Flow(ctx, ownerId);
    for (const r of activeRows(rec, 'candidates')) {
      const mine = !!f.name && D.norm(r.data.flow_name) === f.name;
      r.data = merge(r.data, { m4_flow_ref: mine ? f.flow.id : null });
      if (mine && f.result === 'Did not hold' && !filled(r.data.stabilised)) r.data.stabilised = false;
    }
  }
  if (id === 'M6-C') { // A11: the timeline is for the one candidate kept
    const kept = activeRows(await find(ctx, ownerId, 'M6-A', null), 'candidates').filter(r => isYes(r.data.kept));
    rec.data.flow_ref = kept.length === 1 ? kept[0].code : null;
  }
  if (id === 'M6-E') rec.data = merge(rec.data, D.momentFrom(rec.data.chosen_moment, activeRows(await find(ctx, ownerId, 'M6-D', 1), 'points'))); // L28, A10
  if (id === 'M6-F') { // the worksheet's solution words (this mission records only); A12: the owner's step-ins, counted
    for (const r of activeRows(rec, 'hidden_costs')) r.data = merge(r.data, { fix_proposed: !!CUSTOM.B4L3.flags.solution(String(r.data.what_happened ?? '')) });
    rec.data.owner_stepin_count = (await D.stepIns(ctx, ownerId)).total;
  }
  if (id === 'M6-G') for (const r of activeRows(rec, 'energy_audit')) r.data = merge(r.data, D.auditRow(r.data)); // A10
  if (id === 'M7-A') { // L29, A10, A11 (HK-77): the moment proven by its document, included or not, and the Mission 6 instance
    // with the same order code
    const heads = await findAll(ctx, ownerId, 'M6-C'), moment = (await find(ctx, ownerId, 'M6-E', null))?.data.chosen_moment;
    for (const r of activeRows(rec, 'instances')) {
      const head = filled(r.data.instance_ref) ? heads.find(h => D.norm(h.data.instance_ref) === D.norm(r.data.instance_ref)) : null;
      const proven = D.momentProven(moment, r.data);
      r.data = merge(r.data, { m6_instance_ref: head?.id ?? null, chosen_moment_proven: proven, included: D.includedOf(r.data, proven) });
    }
  }
  if (id === 'M7-C') { // A10, HK-77: the instances of the set each leak links to
    const codes = new Set(activeRows(await find(ctx, ownerId, 'M7-A', null), 'instances').map(r => String(r.code)));
    for (const r of activeRows(rec, 'leaks')) {
      const links = r.data.linked_ids || [];
      r.data = merge(r.data, { instances_affected: links.length ? new Set(links.map(String).filter(x => codes.has(x))).size : null });
    }
  }
  if (id === 'M7-D') { // A10: the impact score, and the frequency rank from the Leakage Record
    const leaks = D.leakRanks(await find(ctx, ownerId, 'M7-C', null));
    for (const r of activeRows(rec, 'patterns')) r.data = merge(r.data, { impact_score: D.impactScore(r.data), frequency_rank: leaks[r.data.leak_id]?.rank ?? null });
  }
  if (id === 'M7-E') { const { error, ...x } = D.nprFrom({ set: await find(ctx, ownerId, 'M7-A', null), costs: await find(ctx, ownerId, 'M6-F', null) }); rec.data = merge(rec.data, x); } // L31
  if (id === 'M7-F') // A10: the three figures; the reported one from Day 1 (D1V3)
    rec.data = merge(rec.data, D.figuresFrom({ e: await find(ctx, ownerId, 'M7-E', null), f: rec, reported: (await latestDay1(ctx, ownerId, 'D1V3'))?.data.npr_percent }));
  if (id === 'M7-G') { // A11, L32: each row's records, and whether the whole stack passes
    const links = await D.stackLinks(ctx, ownerId);
    for (const r of activeRows(rec, 'stack_review')) r.data = merge(r.data, { record_links: links[r.data.record_type]?.length ? links[r.data.record_type] : null });
    rec.data = merge(rec.data, { all_pass: D.allPass(activeRows(rec, 'stack_review')) });
  }
  if (id === 'M9-C') rec.data = merge(rec.data, { sheet_status: { Go: 'Can lock', 'Not yet': 'Waiting' }[rec.data.decision] ?? null }); // L43
  if (id === 'M9-D') { // A11, L48: the foundation lines, links worked out; the status (HK-79)
    const anchor = await find(ctx, ownerId, 'M2-F', null), anchorV = anchor?.lock && await V.versionRow(ctx, anchor, anchor.lock.versionNo);
    const kept = activeRows(await find(ctx, ownerId, 'M6-A', null), 'candidates').filter(r => isYes(r.data.kept));
    const b = await find(ctx, ownerId, 'M7-H', null), decision = (await find(ctx, ownerId, 'M9-C', null))?.data.decision;
    rec.data = merge(rec.data, { initiative_ref: (await find(ctx, ownerId, 'M9-B', null))?.id ?? null, anchor_ref: anchorV?.id ?? null,
      flow_ref: kept.length === 1 ? kept[0].code : null, baseline_ref: D.frozen(b) ? b.id : null,
      status: D.lockedSheet(rec) || filled(rec.data.lock_timestamp) ? 'Locked' : decision === 'Not yet' ? 'Waiting' : 'Draft' }); // the lock writes its time first
  }
  if (id === 'M9-F') { // S14: 7 days until chosen; the step-in definition prefilled; L47: a second initiative waits for the gate
    if (rec.data.window_length_days == null) rec.data.window_length_days = 7;
    if (!filled(rec.data.owner_stepin_definition)) rec.data.owner_stepin_definition = D.STEPIN;
    rec.data.second_initiative_blocked = true;
  }
  if (id === 'M9-H') { const rows = activeRows(rec, 'strain_log'), x = D.strainRows(rows, (await find(ctx, ownerId, 'M9-E', null))?.data); rows.forEach((r, i) => { r.data = merge(r.data, x[i]); }); } // A10
  if (id === 'M9-J') { // L50, A10: each locked number beside what was observed; nothing rewritten since the lock
    const sheet = await find(ctx, ownerId, 'M9-D', null), nums = activeRows(sheet, 'numbers');
    for (const r of activeRows(rec, 'results')) r.data = merge(r.data, D.resultRow(nums.find(n => n.data.kind === r.data.kind)?.data, r.data.observed_value));
    rec.data = merge(rec.data, { per_number_rows: activeRows(rec, 'results').map(r => D.resultLine(r.data.kind, r.data)),
      nothing_rewritten: D.nothingRewritten(sheet, await find(ctx, ownerId, 'M9-E', null)) });
  }
  if (id === 'M8-A') for (const r of activeRows(rec, 'activities')) r.data = merge(r.data, { kept: D.keptOf(r.data) }); // A10, L38
  if (id === 'M8-B') for (const r of activeRows(rec, 'loops')) r.data = merge(r.data, D.loopChecks(r.data)); // L37
  if (id === 'M8-D') { // S13: 7 days until chosen; his definition prefilled; L39: revisions allowed as versions
    if (rec.data.window_length_days == null) rec.data.window_length_days = 7;
    if (!filled(rec.data.owner_involvement_definition)) rec.data.owner_involvement_definition = D.DEFINITION;
    rec.data.edits_allowed_with_version = true;
  }
  if (id === 'M8-E') { // L39: the version in force when a row is saved, kept; HK-70, L40: its agreed time, within it, closed
    const loops = await find(ctx, ownerId, 'M8-B', null), versions = {};
    for (const r of activeRows(rec, 'deviation_log')) {
      if (r.data.lcr_version == null && loops?.versionNo != null) r.data.lcr_version = loops.versionNo;
      const v = r.data.lcr_version == null ? null : (versions[r.data.lcr_version] ??= await ctx.store.one('hk_versions', { recordKey: loops?.id, versionNo: r.data.lcr_version }));
      const l = (v?.rows.loops || []).find(x => x.code === r.data.loop_id)?.data, agreed = l?.correction_time_number;
      const within = Number.isFinite(agreed) && Number.isFinite(r.data.time_taken) ? r.data.time_taken <= agreed : null;
      r.data = merge(r.data, { agreed_time: D.agreedText(l), within_agreed_time: within, closed: within == null ? null : within && filled(r.data.evidence_refs) });
    }
  }
  if (id === 'M8-F') { const { perLoop, ...c } = await D.cycle(ctx, ownerId, rec); rec.data = merge(rec.data, c); } // A10
  if (id === 'M8-G') { // A10, L42: B5L5's profile; the override counts read from their records
    const p = D.profileFrom({ profile: rec, escalations: await D.escalationSeats(ctx, ownerId) });
    activeRows(rec, 'seat_loads').forEach((r, i) => { r.data = merge(r.data, { escalation_triggers_into_seat: p.triggers[i] }); });
    const { triggers, ...x } = p;
    rec.data = merge(rec.data, { ...x, status: 'Recorded, not implemented', day1_override_count: (await latestDay1(ctx, ownerId, 'D1V3'))?.data.owner_overrides_total ?? null,
      bonus3_override_count: (await find(ctx, ownerId, 'M5-H', null))?.data.overrides_logged ?? null,
      window_outside_condition_count: (await find(ctx, ownerId, 'M8-F', null))?.data.owner_involvement_outside_condition ?? null });
  }
}
const NOT_STAFF = 'It cannot be a member of your staff or a coach.'; // B4L5's words (L36)
const RESULT_M5 = ['decisions_observed', 'decided_without_owner', 'inside_limit_count', 'escalated_by_condition', 'correct_escalations',
  'overrides_logged', 'overrides_by_reason', 'seat_result'];
const MIN_OBSERVED = 3; // S12: at least three observed decisions

// L1, P6, E3: a Pain Scan record S{n}, catch-up scans included, is created only when Scan Plan slot n shows Agreed
// with consent recorded; it is with the slot's person, and it is saved only with consent confirmed.
async function consent(ctx, rec, found) {
  const slot = await find(ctx, rec.ownerId, 'M1-E', rec.instance);
  if (!found && (slot?.data.consent_status !== 'Agreed' || slot.data.consent_recorded !== true))
    refuse('rule', `L1 E3 Pain Scan S${rec.instance} needs Scan Plan slot ${rec.instance} to show Agreed, with consent recorded, before the scan record is made.`);
  if (slot && rec.data.person_ref !== slot.data.person_ref)
    refuse('rule', `E3 Pain Scan S${rec.instance} is with the person in Scan Plan slot ${rec.instance}, ${slot.data.person_ref}.`);
  if (rec.data.consent_confirmed !== true) refuse('rule', `L1 Confirm that they agreed to the scan (consent confirmed) to save Pain Scan S${rec.instance}.`);
}

// The Scan Plan (M1-E, Deliverable 3). E2: consent is recorded only when they agreed. E4, D3-1: a decline keeps no
// reason; the attempt is kept and the slot reopens for the next person. HK-30: once Pain Scan S{n} exists, slot n
// stays as it is.
async function slotRules(ctx, rec, before) {
  const d = rec.data, same = k => d[k] === before.data[k];
  if (!['person_ref', 'consent_status', 'consent_recorded'].every(same) && await find(ctx, rec.ownerId, 'M1-D1', rec.instance))
    refuse('rule', `E3 Pain Scan S${rec.instance} was made with this person's consent. Scan Plan slot ${rec.instance} stays as it is.`);
  d.attempt_no ||= 1;
  if (d.consent_status === 'Declined') {
    if (setting('scanPlan.keepDeclinedAttempts')) rec.attempts = [...(rec.attempts || []), { attempt_no: d.attempt_no, person_ref: d.person_ref ?? null, consent_status: 'Declined', at: nowIso(ctx) }];
    rec.data = { scan_no: rec.instance, attempt_no: d.attempt_no + 1, consent_status: 'Not yet asked' };
    return { notice: COPY.declined }; // E9
  }
  d.consent_status ||= 'Not yet asked';
  if (d.consent_recorded === true && d.consent_status !== 'Agreed') refuse('rule', 'E2 Tick “I have recorded their consent” only when they have agreed.');
  return {};
}

// E6 to E8: warnings across the three slots, never a block. The Person Register gives each person's link in the chain.
const PLAN_FLAG = Object.fromEntries(SCAN_PLAN.custom_flags.map(f => [f.key, f.message]));
const NO_RECORDING = SCAN_PLAN.behaviours.find(b => b.id === 'E8').text.match(/Message: '(.*)'$/)[1];
async function planFlags(ctx, rec) {
  const others = (await findAll(ctx, rec.ownerId, 'M1-E')).filter(r => r.instance !== rec.instance).map(r => r.data);
  const reg = activeRows(await find(ctx, rec.ownerId, 'M1-C', null), 'register');
  const link = p => reg.find(r => r.code === p)?.data.step_in_chain ?? null, me = rec.data.person_ref, out = [];
  if (filled(me) && others.some(o => o.person_ref === me)) out.push({ field: 'person_ref', key: 'same_person', message: PLAN_FLAG.same_person });
  else if (link(me) && others.some(o => link(o.person_ref) === link(me))) out.push({ field: 'person_ref', key: 'same_chain_link', message: PLAN_FLAG.same_chain_link });
  if (rec.data.consent_status === 'Agreed' && rec.data.recording_planned !== true) out.push({ field: 'recording_planned', key: 'no_recording', message: NO_RECORDING });
  return out;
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
// HK-71: his records (Missions 5 to 9) keep their worksheet's hints. The hints read the rows in the worksheet's own names
// and words (Yes and No, numbers as typed), and each hint is put back on his field. Not where his record holds the
// worksheet's values in another shape: B4_D3V1 keeps one date field per point, his timeline one date per point row.
const OWN_SHAPE = ['M6-C', 'M6-D', 'M6-E'];
function worksheetHints(def, values) {
  const spec = def.worksheets[0], hints = CUSTOM[spec]?.hints, to = [], back = {};
  if (!hints || OWN_SHAPE.includes(def.record)) return [];
  for (const f of def.fields) for (const t of f.targets || []) {
    const [ws, path] = t.split(':'), [a, b] = path.split('.');
    if (ws !== spec || (!!f.table !== !!b)) continue;
    to.push({ f, wsTable: b ? a : null, wsField: b || a });
    back[b ? `${a}.${b}` : a] = { table: f.table || null, field: f.name };
  }
  const word = v => (v === true ? 'Yes' : v === false ? 'No' : typeof v === 'number' ? String(v) : v);
  const ws = {};
  for (const { f, wsTable, wsField } of to) {
    if (!wsTable) { ws[wsField] = word(values[f.name]); continue; }
    (values[f.table] || []).forEach((row, i) => { ((ws[wsTable] ||= [])[i] ||= {})[wsField] = word(row[f.name]); });
  }
  return hints(ws, WORKSHEETS[spec]).map(h => {
    const m = back[h.table ? `${h.table}.${h.field}` : h.field];
    return m && { ...h, table: m.table, field: m.field };
  }).filter(Boolean);
}
async function flagsFor(ctx, rec, def) {
  const active = Object.fromEntries(Object.keys(def.tables).map(t => [t, rec.rows[t].filter(r => !r.withdrawn)]));
  const values = { ...rec.data, ...Object.fromEntries(Object.entries(active).map(([t, rows]) => [t, rows.map(r => r.data)])) };
  const his = def.fields.some(f => f.status === 'DICTIONARY');
  const out = [...scan(scanDef(def), values, { privateNames: await privateNames(ctx, rec.ownerId), withHints: !his }), ...(his ? worksheetHints(def, values) : [])]
    .map(({ row, ...f }) => (f.table ? { ...f, rowId: active[f.table][row].rowId } : f));
  if (def.record === 'M1-E') out.push(...await planFlags(ctx, rec));
  if (def.record === 'M4-A') { // L8: a warning to the coach, never a block
    const note = await find(ctx, rec.ownerId, 'M3-F', null);
    const copied = note?.data.bottleneck_sentence;
    if (filled(copied) && filled(rec.data.line1_bottleneck) && rec.data.line1_bottleneck !== copied)
      out.push({ field: 'line1_bottleneck', key: 'L8', coach: true, message: 'Line 1 is not the same as the Bottleneck Note. It is copied from there and changes only to correct a typo.' });
  }
  if (def.record === 'M9-C' && rec.data.q4_emotional_push === 'No' && !filled(rec.data.q4_note)) // L43: a "no" with no note, B6L2's words
    out.push({ field: 'q4_emotional_push', key: 'q4_no_note', message: 'A quick No? Ask whether it was the evidence speaking or your pride, and say what shows it.' });
  if (def.record === 'M7-I' && filled(rec.data.person_ref)) { // L36: a reference that names someone in the Person Register, or the coach
    const owner = await ctx.store.get('hk_owners', rec.ownerId), coach = owner?.coachId ? await ctx.store.get('users', owner.coachId) : null;
    if (nameMatchers(await privateNames(ctx, rec.ownerId), coach?.name ?? '').some(re => re.test(rec.data.person_ref)))
      out.push({ field: 'person_ref', key: 'not_staff', message: NOT_STAFF });
  }
  if (def.record === 'M5-H') { // HK-49: the warnings in B3L5's result message are hints on the seat result
    const h = await D.handover(ctx, rec.ownerId, rec);
    out.push(...CUSTOM.B3L5.hints(h.values, WORKSHEETS.B3L5).filter(x => !x.table));
  }
  return out;
}

/* ---------------- the one write path ---------------- */
// write(ctx, owner, def, instance, apply, { confirmRestart, decision, reason }) -> { rec, out, restartsTest }
// apply(rec) changes rec.data and rec.rows in memory. Nothing is stored if apply or a guard refuses. The mission's
// state decides first whether its records can change at all (missions.guardWrite: P3, L15, R4, R7).
// The prefilled definitions an owner may add to, never weaken: Mission 8's owner involvement (HK-78) and Mission 9's
// stepping back in (HK-79).
const KEEP = {
  'M8-D': { field: 'owner_involvement_definition', text: () => D.DEFINITION, message: 'HK-78 The owner involvement definition may be added to, not weakened. Keep what it says and add to it.' },
  'M9-F': { field: 'owner_stepin_definition', text: () => D.STEPIN, message: 'HK-79 The definition may be added to, not weakened. Keep what it says and add to it.' },
};
// P25: Mission 9's window, logs, pace review and result open once the gate says go and the sheet and card are locked.
const AFTER_LOCK = ['M9-F', 'M9-G', 'M9-H', 'M9-I', 'M9-J'];
async function guardAfterLock(ctx, owner, def) {
  if (AFTER_LOCK.includes(def.record) && !D.lockedSheet(await find(ctx, owner.id, 'M9-D', null)))
    refuse('rule', 'P25 The window, the logs, the pace review and the result open once the gate says go and you lock your sheet and card together.');
}
export async function write(ctx, owner, def, instance, apply, opts = {}) {
  const mission = await M.guardWrite(ctx, owner, def);
  await guardAfterLock(ctx, owner, def);
  const found = await find(ctx, owner.id, def.record, instance);
  const rec = found || blank(ctx, owner, def, instance);
  V.guardLock(rec, def, opts);
  const before = clone({ data: rec.data, rows: rec.rows });
  const out = { ...(await apply(rec)) };
  await derive(ctx, rec, def);
  if (def.record === 'M1-E') Object.assign(out, await slotRules(ctx, rec, before));
  M.guardChange(mission, def, before, rec);
  if (def.record === 'M8-B' && !opts.revision && !sameValue(owned(def, before), owned(def, rec))) { // L39
    const w = await D.windowOf(ctx, owner.id);
    if (D.inUse(w, istDate(ctx.now()))) refuse('rule', `L39 Your loops are in use: the observation window started on ${w.start}. A change is a new version with a dated reason. Revise the loop, and say why.`);
  }
  const keep = KEEP[def.record]; // a prefilled definition may be added to, not weakened
  if (keep && filled(before.data[keep.field]) && !String(rec.data[keep.field] ?? '').toLowerCase().includes(keep.text().toLowerCase().replace(/\.$/, ''))) refuse('rule', keep.message);
  if (def.record === 'M7-F' && filled(before.data.expected_npr) && !sameValue(before.data.expected_npr, rec.data.expected_npr))
    refuse('rule', 'HK-59 ' + COPY.expectedTypedOnce); // typed once, from paper
  if (def.record === 'M1-D1') await consent(ctx, rec, found);
  const changed = !sameValue(before, { data: rec.data, rows: rec.rows });
  if (opts.decision && !changed) refuse('input', 'Nothing changed. A decision changes something and says why.');
  if (changed) await M.guardTest(ctx, owner, def, before, rec); // P10, DR1, L20, L9, L21
  let restartsTest = null; // L9, L21: only the owner's own change restarts a test, never a value the app works out
  if (changed && rec.pinnedBy && !sameValue(owned(def, before), owned(def, rec))) restartsTest = await V.restart(ctx, rec, def, before, opts, await testEnded(ctx, owner, def));
  const flagsOpen = await flagsFor(ctx, rec, def);
  if (changed || !found || !sameValue(flagsOpen, rec.flagsOpen)) {
    rec.flagsOpen = flagsOpen;
    rec.updatedAt = nowIso(ctx);
    const version = changed && (def.versioned || rec.versionNo != null) ? await V.bump(ctx, rec, def, opts) : null;
    if (opts.decision) await V.logDecision(ctx, rec, version, opts.reason); // before the save, so the lock and the change log keep it
    if (found) await ctx.store.update('hk_records', rec.id, rec); else await ctx.store.insert('hk_records', rec);
    await refresh(ctx, owner, def, opts.depth || 0);
    if (def.record === 'M6-C' || def.record === 'M6-D') await M.timelineSaved(ctx, owner); // P20
  }
  return { rec, out, restartsTest };
}

// What the owner wrote: the record without the fields the app fills in.
const ownFields = (fields, data) => Object.fromEntries(Object.entries(data || {}).filter(([k]) => !fields.find(f => f.name === k)?.system));
const owned = (def, x) => ({ data: ownFields(def.top, x.data),
  rows: Object.fromEntries(Object.entries(x.rows).map(([t, list]) => [t, list.map(r => ({ ...r, data: ownFields(def.tables[t]?.columns || [], r.data) }))])) });

// L13: a Mission 4 test that reads Did not hold has ended. L22: a handover test has ended once the owner decides the
// card's status. Either way a later change asks for no confirmation and restarts nothing.
async function testEnded(ctx, owner, def) {
  if (def.mission === 'M5') return filled((await find(ctx, owner.id, 'M5-H', null))?.data.card_status);
  return (await D.testResult(ctx, owner.id)).result === 'Did not hold';
}

// Records whose derived values or warnings come from another record's values, written again when it changes. A
// record its mission state or a lock keeps as it is stays as it was: the refusal only means "leave it".
const DEPENDENTS = {
  'M1-C': ['M1-E', 'M2-A'], 'M1-D1': ['M2-A', 'M2-B'], 'M1-D2': ['M2-C'], 'M1-E': ['M1-E'],
  'M2-A': ['M2-B', 'M2-C'], 'M2-B': ['M2-C'], 'M2-C': ['M2-B'], 'M3-D': ['M3-E', 'M3-F'], 'M3-E': ['M3-F'], 'M4-E': ['M4-F', 'M6-A', 'M6-F'],
  'M4-A': ['M5-B'], 'M4-G': ['M5-B'], 'M5-C': ['M5-E', 'M5-H'], 'M5-E': ['M5-H'], 'M5-F': ['M5-E', 'M5-H', 'M6-F'], 'M5-G': ['M5-E', 'M5-H'],
  'M3-A': ['M6-A'], 'M3-F': ['M6-F'], 'M6-A': ['M6-C'], 'M6-D': ['M6-E', 'M7-G'],
  // Mission 7: the set reads the Mission 6 instances and the moment; the NPR the set and the hidden costs; the three
  // figures the NPR; the ranks the leaks; the stack the records it reviews.
  'M6-C': ['M7-A', 'M7-G'], 'M6-E': ['M7-A'], 'M6-F': ['M7-E', 'M7-G'], 'M6-H': ['M7-G'],
  'M7-A': ['M7-C', 'M7-E'], 'M7-B': ['M7-G'], 'M7-C': ['M7-D', 'M7-G'], 'M7-D': ['M7-G'], 'M7-E': ['M7-F'],
  // Mission 8: the log reads the loops; the summary the loops and the log; the profile the escalations and the summary.
  'M8-B': ['M8-E', 'M8-F', 'M8-G'], 'M8-E': ['M8-F'], 'M8-F': ['M8-G'],
  // Mission 9: the sheet reads the gate; the result the sheet; the strain log the card.
  'M9-C': ['M9-D'], 'M9-B': ['M9-D'], 'M9-D': ['M9-J'], 'M9-E': ['M9-H'],
};
async function refresh(ctx, owner, def, depth) {
  if (depth >= 3) return; // ponytail: a fixed depth; each derived value settles in one or two passes
  for (const id of DEPENDENTS[def.record] || []) await touch(ctx, owner, id, depth + 1);
}
// Writes a record again so its derived values follow what they read (Day 1's reported figure reaches M7-F this way).
export async function touch(ctx, owner, recordId, depth = 0) {
  for (const rec of await findAll(ctx, owner.id, recordId)) {
    try { await write(ctx, owner, RECORDS[recordId], rec.instance, async () => ({}), { depth }); }
    catch (e) { if (!(e instanceof Refusal)) throw e; }
  }
}

// Top-level values and row tables, as a form sends them: a row with a rowId is an edit, one without is new, and a
// row left out is left as it is (L10).
async function applyValues(ctx, rec, def, values) {
  if (def.record === 'M2-F' && values?.lock_status === 'Locked' && !rec.lock)
    refuse('rule', 'L5 Locking the Anchor is its own step. Only you can lock it, once your coach\'s four-question test has passed and your own checks are done.');
  if (def.record === 'M5-H' && String(values?.card_status ?? '').startsWith('Official') && !String(rec.data.card_status ?? '').startsWith('Official'))
    refuse('rule', `L22 Making the card Official is its own step: only you can do it, once your seat result is “Seat decided without me”, by typing “${COPY.officialDeclaration}”`);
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
export async function resolve(ctx, def, rec, keepPrivate) { // A4: show linked values by reading the target
  const linked = {};
  for (const [key, spec] of Object.entries(def.links)) {
    const [t, name] = key.includes('.') ? key.split('.') : [null, key];
    const values = (t ? rec.rows[t].map(r => r.data[name]) : [rec.data[name]]).flat().filter(v => v != null);
    for (const v of values) {
      if (linked[v] || spec.newGroup || spec.group) continue;
      if (spec.row || spec.rows) {
        const hit = await rowByCode(ctx, rec.ownerId, spec, v);
        if (hit) linked[v] = { recordId: hit.recordId, instance: hit.instance, code: hit.code, data: strip(RECORDS[hit.recordId], hit.data, keepPrivate), withdrawn: hit.withdrawn };
      } else if (spec.record) {
        const r = await ctx.store.get('hk_records', v);
        if (r && r.ownerId === rec.ownerId) linked[v] = { recordId: r.recordId, title: RECORDS[r.recordId].title, instance: r.instance, data: strip(RECORDS[r.recordId], r.data, keepPrivate) };
      } else if (spec.version) {
        const x = await ctx.store.get('hk_versions', v);
        if (x && x.ownerId === rec.ownerId) linked[v] = { ...V.present(x, keepPrivate), title: RECORDS[x.recordId].title };
      }
    }
  }
  return linked;
}
// M5-C status: worked out when the card is read, so a pinned or Official card never changes for it (L21, L22).
// M8-B: each loop's status, worked out when read (HK-78), and whether the loops are in use (L39).
async function withLoopStatus(ctx, rec, def) {
  if (def.record !== 'M8-B' || !rec.ownerId) return rec;
  const w = await D.windowOf(ctx, rec.ownerId), today = istDate(ctx.now());
  const presented = new Set(activeRows(await find(ctx, rec.ownerId, 'M8-C', null), 'presentations').filter(r => r.data.presented === true).map(r => r.data.loop_id));
  return { ...rec, inUse: D.inUse(w, today), rows: { ...rec.rows, loops: rec.rows.loops.map(r => ({ ...r, data: { ...r.data, status: D.loopStatus(r, { window: w, today, presented }) } })) } };
}
async function withCardStatus(ctx, rec, def) {
  if (def.record !== 'M5-C' || !rec.ownerId) return rec;
  const { card } = await D.handoverCard(ctx, rec.ownerId), decided = (await find(ctx, rec.ownerId, 'M5-H', null))?.data.card_status;
  const at = { handoverCode: card?.code ?? null, pinned: !!rec.pinnedBy, decided };
  return { ...rec, rows: { ...rec.rows, seat_cards: rec.rows.seat_cards.map(r => ({ ...r, data: { ...r.data, status: D.cardStatus(r, at) } })) } };
}
// What is left on this record before its mission can be submitted (P14): for the owner, the same items the home
// counts (missionGaps), for this record and this instance, while the mission is open or needs resubmission.
async function leftOn(ctx, rec, def) {
  if (!rec.ownerId) return [];
  const owner = await ctx.store.get('hk_owners', rec.ownerId), m = await M.missionRow(ctx, owner, def.mission);
  if (!['Open', 'Needs resubmission'].includes(m.state) || m.final) return [];
  return (await missionGaps(ctx, owner, def.mission, { standbyUsed: !!m.standbyUsedAt }))
    .filter(g => g.recordId === def.record && (g.instance == null || g.instance === (rec.instance ?? null)));
}

export async function view(ctx, rec, def) {
  rec = await withLoopStatus(ctx, await withCardStatus(ctx, rec, def), def);
  const keep = seesPrivate(ctx);
  const rows = Object.fromEntries(Object.entries(rec.rows).map(([t, list]) => [t, list.map(r => ({
    ...r, data: strip(def, r.data, keep), history: r.history.map(h => ({ ...h, data: strip(def, h.data, keep) })) }))]));
  const { rowSeq, ...rest } = rec;
  return { ...rest, title: def.title, data: strip(def, rec.data, keep), rows, linked: await resolve(ctx, def, rec, keep),
    ...(ctx.role === 'owner' ? { options: await linkOptions(ctx, rec, def), left: await leftOn(ctx, rec, def) } : {}) };
}

// The record's definition as the screens need it to build the form (generated from the config, never hand-written).
const DEF_KEYS = ['name', 'label', 'kind', 'choices', 'required', 'required_when', 'rule_text', 'table', 'system', 'private', 'min', 'max',
  'not_proven', 'scan_for_flags', 'skip_verdict', 'flags', 'money'];
// The spec's notes sometimes name fields as the app stores them ("when consent_status = Agreed"); a person reads them
// by their labels ("when “Consent” is Agreed"). Used for the help under a field and for the coach's hints.
const FIELD_LABELS = Object.fromEntries(Object.values(RECORDS).flatMap(r => r.fields.map(f => [f.name, f.label])));
export const readable = t => t && t
  .replace(/\b[a-z]+(?:_[a-z0-9]+)+\b/g, n => (FIELD_LABELS[n] ? `“${FIELD_LABELS[n]}”` : n.replace(/_/g, ' ')))
  .replace(/ = /g, ' is ').replace(/\bDefault ([^.]+)\./, 'Until you choose, it is $1.');

export const publicDef = def => ({
  record: def.record, title: def.title, mission: def.mission, cardinality: def.cardinality, note: def.note || null, specId: def.worksheets[0] || null,
  instance: def.instance && { kind: def.instance.kind, count: def.instance.count }, versioned: def.versioned,
  // Every field carries its label: the client's, or for the fields the app works out (APP_DERIVED, GAP) the label in
  // config/copy.js (HK-35).
  fields: def.fields.filter(f => !f.hidden).map(f => Object.fromEntries(DEF_KEYS.filter(k => f[k] !== undefined && f[k] !== null && (k !== 'money' || f.money)).map(k => [k, k === 'rule_text' ? readable(f[k]) : f[k]]))),
  tables: Object.values(def.tables).map(t => ({ name: t.name, label: t.label, itemLabel: t.itemLabel, min: t.min, max: t.max, code: t.code?.field || null, nameField: t.nameField })),
  links: Object.fromEntries(Object.entries(def.links).map(([k, x]) => [k, x.derived ? 'derived' : x.newGroup ? 'newGroup' : x.group ? 'group' : x.version ? 'version' : x.record ? 'record' : 'row'])),
});

// The choices for each link field the owner picks (A4): the target's live rows (confirmed entries only for P5,
// contradictions only for L4), and the Failure Groups so far.
const SUMMARY = ['function', 'verbatim_text', 'conflict_restated', 'issue_line', 'what_happened', 'answer', 'original_complaint', 'decision_text', 'order_ref',
  'instance_ref', 'pattern_text', 'decision'];
const short = s => (s.length > 70 ? s.slice(0, 67) + '…' : s);
async function linkOptions(ctx, rec, def) {
  const out = {};
  for (const [key, spec] of Object.entries(def.links)) {
    if (spec.derived) continue;
    if (spec.row || spec.rows) {
      const rows = [];
      for (const [target, table] of sourcesOf(spec))
        rows.push(...(await findAll(ctx, rec.ownerId, target)).sort((a, b) => (a.instance ?? 0) - (b.instance ?? 0)).flatMap(r => r.rows[table] || [])
          .filter(x => !x.withdrawn && (!spec.confirmed || x.data.owner_confirmed) && (!spec.contradiction || contradictionResult(x.data) === 'Contradiction') && (!spec.chosen || isYes(x.data.selected))));
      out[key] = rows.map(x => { const k = SUMMARY.find(n => typeof x.data[n] === 'string'); return { value: String(x.code), label: k ? `${x.code}: ${short(x.data[k])}` : String(x.code) }; });
    } else if (spec.group || spec.newGroup) {
      const pairs = (await find(ctx, rec.ownerId, 'M3-E', null))?.rows.pairs || [];
      const ids = [...new Set(pairs.filter(x => !x.withdrawn && x.data.group_id).map(x => x.data.group_id))].sort((a, b) => groupNo(a) - groupNo(b));
      const next = spec.newGroup ? ['G' + (Math.max(0, ...ids.map(groupNo)) + 1)] : [];
      out[key] = [...ids, ...next].map(g => ({ value: g, label: ids.includes(g) ? g : `${g} (a new group)` }));
    }
  }
  return out;
}

export async function getRecord(ctx, args) {
  let rec, def, owner;
  if (args.id) {
    rec = await ctx.store.get('hk_records', args.id);
    if (!rec) refuse('assign', 'Not found, or this owner is not assigned to you.');
    owner = await reach(ctx, rec.ownerId, { content: true, what: 'Opened ' + rec.recordId, ref: rec.id });
    def = RECORDS[rec.recordId];
  } else {
    def = defFor(args.recordId);
    const instance = instanceOf(def, args.instance);
    const ownerId = ctx.role === 'owner' ? (args.ownerId ?? ctx.person.ownerId) : args.ownerId;
    owner = await reach(ctx, ownerId, { content: true, what: 'Opened ' + def.record });
    rec = (await find(ctx, owner.id, def.record, instance)) || { ...blank(ctx, owner, def, instance), id: null, createdAt: null, updatedAt: null };
  }
  // For the owner: why the record can't be written now (a Locked mission, one under review, or one not marked for the
  // resubmission), in the words a save would be refused with, so the screen shows it read-only instead.
  const readOnly = ctx.role === 'owner' ? await M.guardWrite(ctx, owner, def).then(() => guardAfterLock(ctx, owner, def)).then(() => null, e => { if (e instanceof Refusal) return e.message; throw e; }) : null;
  return { ...(await view(ctx, rec, def)), def: publicDef(def), readOnly };
}

export async function mission(ctx, owner, missionId) {
  const m = MISSIONS.find(x => x.id === missionId);
  if (!m) refuse('input', `There is no mission ${missionId}.`);
  const saved = await ctx.store.find('hk_records', { ownerId: owner.id, missionId });
  const row = await M.missionRow(ctx, owner, missionId);
  return {
    missionId, name: m.name, step: m.step, state: row.state, final: !!row.final, standbyUntil: row.standbyUntil,
    ...(missionId === 'M1' ? { day1: await day1Items(ctx, owner) } : {}), // P2: shown, never a block
    ...(missionId === 'M6' ? { standbyOffered: !(await D.candidatePasses(ctx, owner.id)) } : {}), // S10: when no flow candidate passes
    ...(missionId === 'M9' ? { standbyOffered: !!(await D.climbWindow(ctx, owner.id)) } : {}), // S10: to extend a window that has started
    ...(missionId === 'M8' ? { standbyOffered: (await D.cycle(ctx, owner.id)).perLoop.some(l => Number.isInteger(l.runs) && l.runs < 3) } : {}), // S10: a loop ran fewer than three times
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
// L39: during the observation window a loop changes only by a revision: a new version of the Loop Control Records with a
// dated reason, written on each loop it changes. The window does not restart, and each deviation keeps its version.
export async function reviseLoops(ctx, owner, a) {
  const def = defFor('M8-B');
  if (!filled(a.reason)) refuse('input', 'L39 Say why you are revising it. The revision is a new version, dated, with your reason.');
  const reason = String(a.reason).trim(), today = istDate(ctx.now());
  return result(ctx, def, await write(ctx, owner, def, null, async rec => {
    const was = clone(rec.rows.loops);
    await applyValues(ctx, rec, def, a.values);
    for (const r of rec.rows.loops) if (!sameValue(r.data, was.find(x => x.rowId === r.rowId)?.data)) r.data.revision_reason = `${today}: ${reason}`;
    return {};
  }, { revision: true, reason }));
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
