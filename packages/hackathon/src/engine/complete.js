// What stops a submission: each record's completeness (P14) and each mission's own requirements (P4, P8, P10, P11,
// L4). Only these block; flags never do (F1). Every gap names its rule, its record and what is missing, in plain words.
//
//   recordGaps(def, rec)                                     -> [gap]
//   missionGaps(ctx, owner, missionId, { ownerNote, standbyUsed }) -> [gap]
//   gap = { rule, recordId, instance, field?, rowId?, noteResolves?, message }
//
// noteResolves marks a gap the owner can also close with a note to the coach saying why (D4-3).
//
// Completeness reads the Mission records' own field definitions (required, required_when, row minimums from the
// worksheets) and the worksheets' consistency rules that apply to them, in the worksheets' words.
import { missionRecords, RECORDS } from '../config/programme.js';
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { filled, isYes, isNo } from './fields.js';
import { contradictionResult, chainRowComplete } from './calcs.js';
import { layerCoverage } from './flags-custom/B1L3.js';
import * as B3L2 from './flags-custom/B3L2.js';
import * as B3_D2V4 from './flags-custom/B3_D2V4.js';
import * as D from './derived.js';

// HK-16: how each required_when condition in the crosswalk reads, by condition, or by record.table.field where the
// same words ("If yes") mean different things.
export const WHEN = {
  'consent_status != Declined': ({ data }) => data.consent_status !== 'Declined',
  'If contradiction': ({ row }) => contradictionResult(row) === 'Contradiction',
  'Orders 2 and 3': ({ rec }) => rec.instance > 1,
  'If same': ({ row }) => isYes(row.same_weakness),
  'If named': ({ data }) => data.status === 'Named',
  'If connected': ({ data }) => data.status === 'Named' && isYes(data.connects_to_anchor),
  'If told': ({ data }) => data.seat_told === true,
  'If rescue': ({ row }) => isYes(row.owner_rescue),
  'M4-E.test_log.extra_effort_note': ({ row }) => isYes(row.extra_effort),
  'M4-E.test_log.workaround_note': ({ row }) => isYes(row.workaround_seen),
  'If complete': () => false,      // M3-B end_date: an order still running has no end date yet
  'Y (failure note)': () => false, // M4-G: P11 decides between the freeze and the failure note
  'If locked': () => false,        // M2-F locked_declaration: the lock writes it
  // Mission 5 (B3L1, B3L3, B3L5)
  'If selected': ({ row }) => isYes(row.selected),
  'If selected and high stakes': ({ row }) => isYes(row.selected) && isYes(row.high_stakes),
  'M5-C.seat_cards.who_answers_today': ({ row }) => isYes(row.approve_but_someone_else_answers),
  'If adjusted': ({ data }) => String(data.card_status ?? '').startsWith('Adjusted'),
  'If official': () => false, // M5-H official_declaration: makeCardOfficial writes it (L20)
};
export const whenOf = (def, f) => WHEN[`${def.record}.${f.table ? f.table + '.' : ''}${f.name}`] || WHEN[f.required_when];

const label = f => f.label || f.name;
// A missing field as a task in the owner's words: tick a box, choose from a list, or fill in the rest.
const todo = f => (f.kind === 'checkbox' ? 'tick' : ['select', 'yes_no', 'multi_select', 'link', 'link_list'].includes(f.kind) ? 'choose' : 'fill in');
const empty = (f, v) => (f.kind === 'checkbox' ? v !== true : !filled(v));
const needs = (def, f, at) => !f.system && (f.required || (f.required_when ? whenOf(def, f)(at) : false));
const hasData = (t, data) => t.columns.some(c => !c.system && filled(data[c.name]));
const activeRows = (rec, t) => rec.rows[t].filter(r => !r.withdrawn);
const place = (def, instance) => def.title + (instance ? ` (${def.instance.kind} ${instance})` : '');

// The worksheets' consistency rules that apply to a single Mission record, in the worksheets' words.
const CONSISTENCY = {
  'M1-C': rec => activeRows(rec, 'register').filter(r => isYes(r.data.almost_forgotten)).length > 1
    ? [{ field: 'register', message: 'Tick “the function I almost forgot” for one person at most.' }] : [], // B1L2
  'M1-D2': rec => layerCoverage({ entries: activeRows(rec, 'entries').map(r => r.data) }, WORKSHEETS.B1L3, 'verbatim_text'), // B1L3
  'M2-A': rec => activeRows(rec, 'contradictions').filter(r => filled(r.data.entry_code_a) && r.data.entry_code_a === r.data.entry_code_b)
    .map(r => ({ field: 'contradictions', rowId: r.rowId, message: `${r.code}: the two codes must be different entries.` })), // B1L4
  'M3-E': rec => activeRows(rec, 'pairs').filter(r => filled(r.data.event_id_a) && r.data.event_id_a === r.data.event_id_b)
    .map(r => ({ field: 'pairs', rowId: r.rowId, message: `Pair ${r.data.event_id_a}: choose two different events.` })), // B2L3
  'M4-A': rec => rec.data.touches_costs_or_margins === true
    ? [{ field: 'touches_costs_or_margins', message: 'Costs and margins come in Step 4. Remove that part of your change.' }] : [], // B2_D2V3
  'M4-C': rec => activeRows(rec, 'handover_checks').filter(r => filled(r.data.from_step) && r.data.from_step === r.data.to_step)
    .map(r => ({ field: 'handover_checks', rowId: r.rowId, message: 'A handover moves work between two different steps.' })), // B2_D2V3
  'M5-B': rec => onRows(rec, 'step_owners', B3L2.extra, 'B3L2'), // each step once
  'M5-C': rec => onRows(rec, 'seat_cards', B3_D2V4.extra, 'B3_D2V4'), // a measurable form, empty chair Yes, name crossed out Yes
};
// A worksheet's own consistency rule run on a Mission record's rows; "Seat Card 2" reads as the card's code, SC2.
function onRows(rec, table, extra, specId) {
  const rows = activeRows(rec, table);
  return extra({ [table]: rows.map(r => r.data) }, WORKSHEETS[specId]).missing.filter(g => g.field === table)
    .map(g => ({ field: table, rowId: rows[g.row]?.rowId, message: g.message.replace(/^Seat Card \d+/, 'Seat Card ' + rows[g.row]?.code) }));
}

export function recordGaps(def, rec) {
  const gaps = [], where = place(def, rec.instance);
  const gap = (message, extra = {}) => gaps.push({ rule: 'P14', recordId: def.record, instance: rec.instance, ...extra, message: `${where}: ${message}` });
  for (const f of def.top) if (needs(def, f, { data: rec.data, rec }) && empty(f, rec.data[f.name])) gap(`${todo(f)} “${label(f)}”.`, { field: f.name });
  for (const t of Object.values(def.tables)) {
    let complete = 0;
    for (const r of activeRows(rec, t.name).filter(r => hasData(t, r.data))) {
      const miss = t.columns.filter(c => needs(def, c, { data: rec.data, row: r.data, rec }) && empty(c, r.data[c.name]));
      if (miss.length) gap(`${t.itemLabel} ${r.code ?? ''}`.trimEnd() + `: complete ${miss.map(label).join('; ')}.`, { field: t.name, rowId: r.rowId });
      else complete++;
    }
    if (complete < t.min) gap(`${t.label}: ${t.min} complete needed, ${complete} so far.`, { field: t.name });
  }
  for (const g of CONSISTENCY[def.record]?.(rec) || []) gap(g.message, { field: g.field, ...(g.rowId ? { rowId: g.rowId } : {}) });
  return gaps;
}

// Which instances a submission needs: the three scans of Mission 1, and the orders the owner has traced (at least
// one) in Mission 3. Events are counted across the orders (DEF-2), so an order needs no events record of its own.
function instancesNeeded(def, have, orders) {
  if (!def.instance) return [null];
  if (def.instance.kind === 'slot' || def.instance.kind === 'scan') return [1, 2, 3];
  return def.record === 'M3-D' ? have.map(r => r.instance) : orders;
}

export async function missionGaps(ctx, owner, missionId, { ownerNote = null, standbyUsed = false } = {}) {
  const recs = await ctx.store.find('hk_records', { ownerId: owner.id, missionId });
  const of = id => recs.filter(r => r.recordId === id).sort((a, b) => (a.instance ?? 0) - (b.instance ?? 0));
  const one = id => of(id)[0] || null;
  const gaps = [];
  const gap = (rule, recordId, message, extra = {}) => gaps.push({ rule, recordId, instance: null, ...extra, message });
  const orders = of('M3-B').map(r => r.instance);
  if (!orders.length) orders.push(1);

  // L24: no override log is needed when the owner did not step in.
  const optional = missionId === 'M5' && isNo(one('M5-H')?.data.any_override) ? ['M5-F'] : [];
  for (const def of missionRecords(missionId).filter(d => d.store === 'records' && d.record !== 'M4-G' && !optional.includes(d.record))) { // M4-G: P11
    const have = of(def.record);
    for (const n of instancesNeeded(def, have, orders)) {
      const rec = have.find(r => r.instance === n);
      if (rec) gaps.push(...recordGaps(def, rec));
      else gap(missionId === 'M5' ? 'P16' : 'P14', def.record, `${place(def, n)}: not started.`, { instance: n });
    }
  }
  const noted = filled(ownerNote);

  if (missionId === 'M2') {
    const scans = await D.confirmedScans(ctx, owner.id);
    if (scans.length < 2) gap('P4', 'M1-D2', `Mission 2 needs at least two confirmed Pain Scan records. You have ${scans.length}. Confirm the entries of a scan, or finish a catch-up scan.`);
    const log = one('M2-A'), rows = log ? activeRows(log, 'contradictions') : [];
    const real = rows.filter(r => contradictionResult(r.data) === 'Contradiction').length;
    if (log && real < 3 && !noted) gap('P14', 'M2-A', `Contradiction Log: three contradictions, or fewer with a note to your coach saying why. You have ${real}.`, { noteResolves: true });
    // L4: every Structural Issue rests on a complete chain, and every chain link is complete.
    const issues = one('M2-B') ? activeRows(one('M2-B'), 'issues') : [], chain = one('M2-C') ? activeRows(one('M2-C'), 'chain') : [];
    const ctxChain = await D.chainContext(ctx, owner.id);
    for (const r of chain) if (!chainRowComplete(r.data, ctxChain))
      gap('L4', 'M2-C', `Evidence chain ${r.code}: the link is not complete. It needs one of your Structural Issues and a contradiction whose result is “Contradiction”, with both entries confirmed.`, { rowId: r.rowId });
    for (const i of issues) if (!chain.some(r => r.data.issue_id === i.code && chainRowComplete(r.data, ctxChain)))
      gap('L4', 'M2-B', `Structural Issue ${i.code} has no complete link in the evidence chain, so it cannot stand behind your Anchor.`, { rowId: i.rowId });
  }

  if (missionId === 'M3') {
    const anchor = await ctx.store.one('hk_records', { ownerId: owner.id, recordId: 'M2-F', instance: null });
    if (anchor?.lock?.kind !== 'lock') gap('P8', 'M2-F', 'Lock your Anchor before you submit Mission 3. A ready-to-lock Anchor is enough to work in the session.');
    if (of('M3-B').length < 3 && !noted) gap('P14', 'M3-B', `Order traces: three orders, or fewer with a note to your coach saying why. You have ${of('M3-B').length}.`, { noteResolves: true });
    const events = of('M3-D').flatMap(r => activeRows(r, 'events')).length;
    if (events < 5) gap('P14', 'M3-D', `Execution Events: 5 needed across your orders, ${events} so far.`);
    const b = await D.bottleneck(ctx, owner.id);
    if (b.status === 'Named' && filled(b.groupId) && !b.minimumMet)
      gap('P14', 'M3-F', 'Bottleneck Note: a bottleneck needs at least two incidents. Choose “Not yet clustered”, or trace another order.');
    const card = await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage: 'checkpoint_1' });
    if (!['Submitted', 'Agreed'].includes(card?.status)) gap('P14', 'M3-G', 'Checkpoint 1 scorecard: submit it before you submit Mission 3.');
  }

  if (missionId === 'M4') {
    const b = await D.bottleneck(ctx, owner.id);
    if (!b.named) gap('P10', 'M3-F', 'A test needs a Bottleneck Note that is Named, with at least two incidents. Finish your catch-up tracing first.');
    gaps.push(...await testOutcomeGaps(ctx, owner, one('M4-G'), { noted, standbyUsed }));
  }

  if (missionId === 'M5') gaps.push(...await chairGaps(ctx, owner, one, { noted, standbyUsed }));
  return gaps;
}

// P16: what a Mission 5 submission needs beyond each record being complete (P14).
async function chairGaps(ctx, owner, one, { noted, standbyUsed }) {
  const out = [], gap = (rule, recordId, message, extra = {}) => out.push({ rule, recordId, instance: null, ...extra, message });
  const inventory = one('M5-A'), cards = one('M5-C'), holder = one('M5-D'), result = one('M5-H');
  // L18: exactly three chosen; each Seat Card on a different one of them; the handover is one of them.
  const chosen = new Set((inventory ? activeRows(inventory, 'decisions') : []).filter(r => isYes(r.data.selected)).map(r => r.code));
  if (inventory && chosen.size !== 3) gap('L18', 'M5-A', `Decision Inventory: choose exactly three decisions. You have chosen ${chosen.size}.`);
  const first = {};
  for (const c of cards ? activeRows(cards, 'seat_cards') : []) {
    const d = c.data.decision_ref;
    if (!d) continue;
    if (!chosen.has(d)) gap('L18', 'M5-C', `Seat Card ${c.code}: ${d} is not one of your three chosen decisions. Only a chosen decision can have a Seat Card.`, { rowId: c.rowId });
    else if (first[d]) gap('L18', 'M5-C', `Seat Cards ${first[d]} and ${c.code} are both for ${d}. One card for each chosen decision.`, { rowId: c.rowId });
    first[d] ||= c.code;
  }
  const handed = holder?.data.handover_decision_ref;
  if (handed && !chosen.has(handed)) gap('L18', 'M5-D', `Seat Holder: ${handed} is not one of your three chosen decisions. Hand over one of them.`);
  // P18: a row for each step of the Mission 4 workflow (HK-51: the steps its Five Questions name).
  const steps = await D.workflowSteps(ctx, owner.id), owners = one('M5-B');
  const owned = new Set(owners ? activeRows(owners, 'step_owners').map(r => r.data.step) : []);
  const missing = steps.filter(s => !owned.has(s));
  if (owners && missing.length) gap('P18', 'M5-B', `Step Ownership: give each step of your Mission 4 workflow one owning seat. No row yet for ${missing.join(', ')}.`);
  // L24: the answer to stepping in and the override log agree (the latest test's rows).
  const h = await D.handover(ctx, owner.id);
  if (isNo(result?.data.any_override) && h.overrides.length)
    gap('L24', 'M5-F', `You answered No to stepping in, but your Founder Override Log has ${h.overrides.length} override${h.overrides.length === 1 ? '' : 's'} from this test. Every step-in counts: answer Yes.`);
  if (isYes(result?.data.any_override) && !h.overrides.length) gap('L24', 'M5-F', 'You answered Yes to stepping in: log each override in your Founder Override Log.');
  // L22, M5-Q9: Adjusted saves the change as a new Seat Card version, later than the one the test took.
  if (String(result?.data.card_status ?? '').startsWith('Adjusted') && !result.data.adjusted_version_no) {
    const tested = await D.testedCard(ctx, cards, h.testId);
    gap('L22', 'M5-C', `Your decision is Adjusted: change the card on your Seat Cards first. It is saved as a new version${tested ? `, later than version ${tested.versionNo}, the one you tested` : ''}.`);
  }
  // S11: too few decisions to say, after a standby week or with a note to the coach. Decisions are never invented.
  if (h.seat_result === 'Too few decisions to say' && !standbyUsed && !noted)
    gap('S11', 'M5-G', `Your logs have ${h.decisions_observed} real decision${h.decisions_observed === 1 ? '' : 's'}, fewer than 3. Submit after a standby week, or with a note to your coach saying why. Do not invent decisions.`, { noteResolves: true });
  return out;
}

// P11: a Freeze Record (Held), a Failure Note with a revised Version B (Did not hold), or too few real runs after a
// standby week or with a note to the coach.
async function testOutcomeGaps(ctx, owner, g, { noted, standbyUsed }) {
  const r = await D.testResult(ctx, owner.id), out = [];
  const gap = (message, extra = {}) => out.push({ rule: 'P11', recordId: 'M4-G', instance: null, ...extra, message });
  if (r.result === 'Held' && g?.lock?.kind !== 'freeze') gap('Your result is Held: freeze your workflow with the declaration before you submit.');
  if (r.result === 'Did not hold') {
    const def = RECORDS['M4-G'];
    const miss = ['what_broke', 'where_owner_stepped_in', 'what_i_would_change', 'revised_version_no'].filter(k => !filled(g?.data[k]));
    if (miss.length) gap(`Your result is Did not hold: write the Failure Note. Missing: ${miss.map(k => label(def.fields.find(f => f.name === k))).join('; ')}.`);
    else {
      const versions = await ctx.store.find('hk_versions', { ownerId: owner.id, recordId: 'M4-A' });
      const tested = Math.max(1, ...versions.filter(v => v.pinnedBy).map(v => v.versionNo));
      if (!versions.some(v => v.versionNo === g.data.revised_version_no && v.versionNo > tested))
        gap(`The Failure Note names Version B version ${g.data.revised_version_no}. Save the revised Version B first: it is a new version, later than version ${tested}, the one you tested.`, { field: 'revised_version_no' });
    }
  }
  if (r.result === 'Too few runs to say' && !standbyUsed && !noted)
    gap(`Your log has ${r.runs} real run${r.runs === 1 ? '' : 's'}, fewer than ${r.minRuns}. Submit after a standby week, or with a note to your coach saying why. Do not invent runs.`, { noteResolves: true });
  return out;
}
