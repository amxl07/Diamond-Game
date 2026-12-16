// What stops a submission: each record's completeness (P14; P27 from Mission 5 on, the client's rule for Missions 5 to
// 9) and each mission's own requirements (P4, P8, P10, P11, L4, and Mission 5's P15, P17, L18, L22, DR2). Only these
// block; flags never do (F1). Every gap names its rule, its record and what is missing, in plain words.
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
import * as B3L2 from './flags-custom/B3L2.js';
import * as B5_D3V2 from './flags-custom/B5_D3V2.js';
import { loopProblem } from './calcs-bonus4-6.js';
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
};
// Missions 5 to 9: his required_when phrases come from the import as conditions on the field they name (WHEN_M59 in
// import-spec.mjs), on the row a column is on, or on the record. A phrase the import left pending (Missions 6 to 9)
// has no reading until its mission's session; those missions are locked, so nothing asks for one.
const holds = (c, v) => (c.always ? true : c.never ? false : c.all ? c.all.every(x => holds(x, v)) : c.any ? c.any.some(x => holds(x, v))
  : c.differs ? filled(v[c.differs[0]]) && filled(v[c.differs[1]]) && String(v[c.differs[0]]) !== String(v[c.differs[1]])
  : c.filled ? filled(v[c.filled]) : c.notIn ? filled(v[c.field]) && !c.notIn.includes(v[c.field])
  : c.is === 'yes' ? isYes(v[c.field]) : c.is === 'no' ? isNo(v[c.field]) : c.in ? c.in.includes(v[c.field])
  : c.starts ? String(v[c.field] ?? '').startsWith(c.starts) : c.gt != null ? Number(v[c.field]) > c.gt : false);
export const whenOf = (def, f) => (f.when ? ({ data, row }) => holds(f.when, row ?? data)
  : WHEN[`${def.record}.${f.table ? f.table + '.' : ''}${f.name}`] || WHEN[f.required_when]);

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
  'M2-A': rec => activeRows(rec, 'contradictions').filter(r => filled(r.data.entry_code_a) && r.data.entry_code_a === r.data.entry_code_b)
    .map(r => ({ field: 'contradictions', rowId: r.rowId, message: `${r.code}: the two codes must be different entries.` })), // B1L4
  'M3-E': rec => activeRows(rec, 'pairs').filter(r => filled(r.data.event_id_a) && r.data.event_id_a === r.data.event_id_b)
    .map(r => ({ field: 'pairs', rowId: r.rowId, message: `Pair ${r.data.event_id_a}: choose two different events.` })), // B2L3
  'M4-A': rec => rec.data.touches_costs_or_margins === true
    ? [{ field: 'touches_costs_or_margins', message: 'Costs and margins come in Step 4. Remove that part of your change.' }] : [], // B2_D2V3
  'M4-C': rec => activeRows(rec, 'handover_checks').filter(r => filled(r.data.from_step) && r.data.from_step === r.data.to_step)
    .map(r => ({ field: 'handover_checks', rowId: r.rowId, message: 'A handover moves work between two different steps.' })), // B2_D2V3
  'M5-B': rec => onRows(rec, 'step_owners', B3L2.extra, 'B3L2'), // each step once
  // B3_D2V4, on his fields: the owner's name crossed out on each card (his limit_forms, required, is the measurable form).
  'M5-C': rec => activeRows(rec, 'seat_cards').filter(r => isNo(r.data.owner_name_crossed_out))
    .map(r => ({ field: 'seat_cards', rowId: r.rowId, message: `Seat Card ${r.code}: write your own name against the decision, and cross it out, then answer Yes.` })),
  // Mission 6: each of the five timeline points once (his M6-D); a hidden cost gives its hours or its rupees, or both
  // (his "One of two").
  'M6-D': rec => {
    const seen = activeRows(rec, 'points').map(r => r.data.point).filter(Boolean);
    const twice = [...new Set(seen.filter((p, i) => seen.indexOf(p) !== i))], missing = D.POINTS.filter(p => !seen.includes(p));
    return [...twice.map(p => ({ field: 'points', message: `“${p}” appears twice. One row for each point.` })),
      ...(seen.length >= D.POINTS.length && missing.length ? [{ field: 'points', message: `Add the point ${missing.join(' and ')}.` }] : [])];
  },
  'M6-F': rec => activeRows(rec, 'hidden_costs').filter(r => !filled(r.data.hours) && !filled(r.data.rupees))
    .map(r => ({ field: 'hidden_costs', rowId: r.rowId, message: `Hidden cost ${r.code}: give the hours lost or the rupees, or both.` })),
  // Mission 7, in B4L5's and B4L4's words. L29: only completed instances belong in the set; fewer than five needs a reason.
  'M7-A': rec => {
    const rows = activeRows(rec, 'instances');
    return [...rows.filter(r => r.data.completed === false).map(r => ({ rule: 'L29', field: 'instances', rowId: r.rowId,
      message: `Instance ${r.code}: only completed instances (payment received) belong in the set. Remove it, or wait until payment is received.` })),
    ...(rows.length && rows.length < 5 && !filled(rec.data.set_size_reason) ? [{ field: 'set_size_reason', message: '“If fewer than five instances: why”: Required if you list fewer than five instances.' }] : [])];
  },
  'M7-B': rec => activeRows(rec, 'distortions').filter(r => r.data.facts_not_causes === false)
    .map(r => ({ field: 'distortions', rowId: r.rowId, message: `Distortion ${r.code}: rewrite it as what happened, not why, then answer Yes.` })),
  // HK-77: a leak ties to the instances it appeared in; its count is no lower, and Incident or Pattern follows from them.
  'M7-C': rec => activeRows(rec, 'leaks').flatMap(r => {
    const n = r.data.instances_affected, c = r.data.count, at = { field: 'leaks', rowId: r.rowId };
    if (n === 0) return [{ ...at, message: `Leak ${r.code}: link the instances of your baseline set it appeared in.` }];
    if (!Number.isInteger(n)) return [];
    const kind = n >= 2 ? 'Pattern' : 'Incident';
    return [...(Number.isInteger(c) && c < n ? [{ ...at, message: `Leak ${r.code}: the count (${c}) cannot be lower than the number of instances (${n}).` }] : []),
      ...(filled(r.data.incident_or_pattern) && r.data.incident_or_pattern !== kind ? [{ ...at, message: `Leak ${r.code} appears in ${n} instance${n === 1 ? '' : 's'} of your set, so it is ${kind === 'Pattern' ? 'a Pattern' : 'an Incident'}.` }] : [])];
  }),
  // Mission 8, in B5L1's, B5_D3V2's and B5L4's words. L38: three chosen, from rows that move one of the four things, one
  // at least on the frozen workflow or a Seat Card (his anchor_link, HK-78).
  'M8-A': rec => {
    const chosen = activeRows(rec, 'activities').filter(r => r.data.selected === true), out = [];
    if (activeRows(rec, 'activities').length && chosen.length !== 3) out.push({ rule: 'L38', field: 'activities', message: `Choose exactly three. You have chosen ${chosen.length}.` });
    for (const r of chosen.filter(r => r.data.kept === false)) out.push({ rule: 'L38', field: 'activities', rowId: r.rowId, message: `Activity ${r.code}: it moves none of the four things, so it cannot be one of your three.` });
    if (chosen.length && !chosen.some(r => ['Frozen workflow (M4-G)', 'Seat Card (M5-C)'].includes(r.data.anchor_link)))
      out.push({ rule: 'L38', field: 'activities', message: 'link at least one of your three to the frozen workflow (M4-G) or a Seat Card (M5-C).' });
    return out;
  },
  // L37: each loop's steps and evidence, the stranger test and the five mistakes (B5_D3V2), two numbers at least; F13:
  // "owner may step in earlier" must be No.
  'M8-B': rec => {
    const rows = activeRows(rec, 'loops'), yn = v => (v === true ? 'Yes' : v === false ? 'No' : '');
    const ws = rows.map(r => ({ ...r.data, stranger_test: yn(r.data.stranger_test_done), ...Object.fromEntries(B5_D3V2.MISTAKES.map(k => [k, yn(r.data[k])])), no_early_stepin: 'Yes', version_no: '1' }));
    const out = B5_D3V2.extra({ loops: ws }).missing.map(g => ({ rule: 'L37', field: 'loops', rowId: rows[g.row]?.rowId, message: g.message.replace(/^Loop (\d+): /, (m, n) => `Loop ${rows[n - 1]?.code}: `) }));
    for (const r of rows) {
      if (Number.isInteger(r.data.numbers_count) && r.data.numbers_count < 2) out.push({ rule: 'L37', field: 'loops', rowId: r.rowId, message: `Loop ${r.code}: at least two numbers in total. Replace a vague word with a number.` });
      if (r.data.owner_may_step_in_earlier === true) out.push({ rule: 'F13', field: 'loops', rowId: r.rowId,
        message: `Loop ${r.code}: “May I step in earlier than my escalation condition says?” must be No. The loop only works if you do not step in earlier than your escalation condition says.` });
    }
    return out;
  },
  // Mission 9, in B6L2's words: a deliberate change under one driver (L44); F13: a starting value never from memory.
  'M9-B': rec => [...(rec.data.problem_not_initiative_check === false ? [{ field: 'problem_not_initiative_check', message: 'Rewrite your sentence as a deliberate change you will build, then answer Yes.' }] : []),
    ...(rec.data.one_driver_check === false ? [{ field: 'one_driver_check', message: 'Choose one change under one driver, then answer Yes.' }] : [])].map(g => ({ rule: 'L44', ...g })),
  'M9-D': rec => activeRows(rec, 'numbers').filter(r => /\bmemory\b/i.test(String(r.data.starting_value_source ?? '')))
    .map(r => ({ rule: 'F13', field: 'numbers', rowId: r.rowId, message: `${r.data.kind}: the starting value comes from a record, never from memory. “Memory” is refused.` })),
  'M8-C': rec => activeRows(rec, 'presentations').filter(r => r.data.presented === true && r.data.facts_only_process_before_person === false)
    .map(r => ({ field: 'presentations', rowId: r.rowId, message: `Loop ${r.data.loop_id}: Present facts only, with process before person, then answer Yes. If you did not, present again or answer No above.` })),
  'M8-F': rec => {
    const n = lines(rec.data.summary_statements).length;
    return filled(rec.data.summary_statements) && (n < 3 || n > 5) ? [{ field: 'summary_statements', message: `Write three to five lines, one statement per line. You have ${n}.` }] : [];
  },
};
const lines = t => String(t ?? '').split(/\n+/).map(x => x.trim()).filter(Boolean);
// A worksheet's own consistency rule run on a Mission record's rows; "Seat Card 2" reads as the card's code, SC2.
function onRows(rec, table, extra, specId) {
  const rows = activeRows(rec, table);
  return extra({ [table]: rows.map(r => r.data) }, WORKSHEETS[specId]).missing.filter(g => g.field === table)
    .map(g => ({ field: table, rowId: rows[g.row]?.rowId, message: g.message.replace(/^Seat Card \d+/, 'Seat Card ' + rows[g.row]?.code) }));
}

const COMPLETE = { M1: 'P14', M2: 'P14', M3: 'P14', M4: 'P14' }; // P27 for Missions 5 to 9
export function recordGaps(def, rec) {
  const gaps = [], where = place(def, rec.instance), rule = COMPLETE[def.mission] || 'P27';
  const gap = (message, extra = {}, r = rule) => gaps.push({ rule: r, recordId: def.record, instance: rec.instance, ...extra, message: `${where}: ${message}` });
  for (const f of def.top) if (needs(def, f, { data: rec.data, rec }) && empty(f, rec.data[f.name])) gap(`${todo(f)} “${label(f)}”.`, { field: f.name });
  for (const t of Object.values(def.tables)) {
    let complete = 0;
    for (const r of activeRows(rec, t.name).filter(r => hasData(t, r.data))) {
      const miss = t.columns.filter(c => needs(def, c, { data: rec.data, row: r.data, rec }) && empty(c, r.data[c.name]));
      const id = r.code ?? (t.nameField ? r.data[t.nameField] : null) ?? ''; // a row with no code is named by its field (M7-D's leak, M7-G's record)
      if (miss.length) gap(`${t.itemLabel} ${id}`.trim() + `: complete ${miss.map(label).join('; ')}.`, { field: t.name, rowId: r.rowId });
      else complete++;
    }
    if (complete < t.min) gap(`${t.label}: ${t.min} complete needed, ${complete} so far.`, { field: t.name });
  }
  for (const g of CONSISTENCY[def.record]?.(rec) || []) gap(g.message, { field: g.field, ...(g.rowId ? { rowId: g.rowId } : {}) }, g.rule || rule);
  return gaps;
}

// Which instances a submission needs: the three scans of Mission 1, and the orders the owner has traced (at least
// one) in Mission 3. Events are counted across the orders (DEF-2), so an order needs no events record of its own.
function instancesNeeded(def, have, orders) {
  if (!def.instance) return [null];
  if (def.instance.kind === 'slot' || def.instance.kind === 'scan') return [1, 2, 3];
  if (def.instance.kind === 'instance') return [1]; // Mission 6: one timeline instance; the second is optional (P19, P20)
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

  // An empty Founder Override Log is a valid log (F14 prompts the coach), so it need not be started. A quiet window's
  // Deviation Log may be absent too (S13), but the rows it has are complete.
  // Mission 9: Diamond Interest is never asked for (L53); after a "not yet" gate, nothing past the gate is (P26).
  const go = one('M9-C')?.data.decision === 'Go';
  const optional = { M5: ['M5-F'], M9: ['M9-M', ...(go ? [] : ['M9-D', 'M9-E', 'M9-F', 'M9-G', 'M9-H', 'M9-I', 'M9-J'])] }[missionId] || [], mayBeAbsent = ['M8-E', 'M9-H'];
  for (const def of missionRecords(missionId).filter(d => d.store === 'records' && !['M4-G', 'M7-H'].includes(d.record) && !optional.includes(d.record))) { // M4-G: P11; M7-H: P21
    const have = of(def.record);
    for (const n of instancesNeeded(def, have, orders)) {
      const rec = have.find(r => r.instance === n);
      if (rec) gaps.push(...recordGaps(def, rec));
      else if (!mayBeAbsent.includes(def.record)) gap({ M5: 'P17', M6: 'P19', M7: 'P21', M8: 'P23', M9: 'P26' }[missionId] || 'P14', def.record, `${place(def, n)}: not started.`, { instance: n });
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
  }

  if (missionId === 'M4') {
    const b = await D.bottleneck(ctx, owner.id);
    if (!b.named) gap('P10', 'M3-F', 'A test needs a Bottleneck Note that is Named, with at least two incidents. Finish your catch-up tracing first.');
    gaps.push(...await testOutcomeGaps(ctx, owner, one('M4-G'), { noted, standbyUsed }));
  }

  if (missionId === 'M5') gaps.push(...await chairGaps(ctx, owner, one, { noted, standbyUsed }));
  if (missionId === 'M6') gaps.push(...await truthGaps(ctx, owner, one));
  if (missionId === 'M7') gaps.push(...await freezeGaps(ctx, owner, one));
  if (missionId === 'M8') gaps.push(...await cadenceGaps(ctx, owner, one, { noted, standbyUsed }));
  // P26, L45: after "go", the sheet and card are locked before the window. lockGap: the lock's own gap, not one it waits on.
  if (missionId === 'M9' && go && !D.lockedSheet(one('M9-D')))
    gap('P26', 'M9-D', 'Initiative Lock Sheet: lock your sheet and card together, with the declaration, before your window.', { lockGap: true });
  return gaps;
}

// P23: beyond each record being complete (P27): a presentation row for each loop (HK-64); a team's version that exists;
// no more deviations than runs (B5L4); each loop ran its planned runs, or a standby week or a note says why.
async function cadenceGaps(ctx, owner, one, { noted, standbyUsed }) {
  const out = [], gap = (rule, recordId, message, extra = {}) => out.push({ rule, recordId, instance: null, ...extra, message });
  const loops = one('M8-B'), codes = loops ? activeRows(loops, 'loops').map(r => r.code) : [], pres = one('M8-C');
  if (loops && pres) {
    const rows = activeRows(pres, 'presentations');
    for (const c of codes) if (!rows.some(r => r.data.loop_id === c)) gap('P23', 'M8-C', `Team Presentation: add a row for loop ${c}.`);
    for (const c of codes) if (rows.filter(r => r.data.loop_id === c).length > 1) gap('P23', 'M8-C', `Team Presentation: loop ${c} has more than one row. One row for each loop.`);
    for (const r of rows.filter(r => Number.isInteger(r.data.changes_made_version_ref) && !(r.data.changes_made_version_ref >= 1 && r.data.changes_made_version_ref <= (loops.versionNo ?? 0))))
      gap('P23', 'M8-C', `Team Presentation: Loop ${r.data.loop_id}: version ${r.data.changes_made_version_ref} of your Loop Control Records does not exist.`, { rowId: r.rowId });
  }
  const summary = one('M8-F'), planned = one('M8-D')?.data.planned_runs_per_loop;
  if (summary) {
    const c = await D.cycle(ctx, owner.id, summary);
    c.perLoop.forEach((l, i) => {
      if (!Number.isInteger(l.runs)) return;
      const p = loopProblem({ runs: String(l.runs), deviations: String(l.deviations), closed_on_time: '0', noticed_first_loop_owner: '0', noticed_first_owner: '0', owner_involved: '0', owner_outside_condition: '0' }, i);
      if (p) gap('P27', 'M8-F', `Observation Cycle Summary: ${p.replace(/^Loop \d+: /, `Loop ${l.code}: `)}`);
      if (Number.isInteger(planned) && l.runs < planned && !standbyUsed && !noted)
        gap('P23', 'M8-F', `Observation Cycle Summary: loop ${l.code} ran ${l.runs} time${l.runs === 1 ? '' : 's'}, fewer than the ${planned} you planned. Submit after a standby week, or with a note to your coach saying why. Do not invent runs.`, { noteResolves: true });
    });
  }
  return out;
}

// P21: what a Mission 7 submission needs beyond each record being complete (P27): the set holds both Mission 6
// instances (L29); the number can be worked out (L31); distortions and ranks agree with the set and the leaks (B4L4);
// the Day 1 figure is there; the trusted person is never shared in the Community (F13). Until the freeze, the stack's
// records from Mission 6 are complete and the owner's review passes (L32), and the freeze itself is still to do (P21).
async function freezeGaps(ctx, owner, one) {
  const out = [], gap = (rule, recordId, message, extra = {}) => out.push({ rule, recordId, instance: null, ...extra, message });
  const set = one('M7-A'), rows = set ? activeRows(set, 'instances') : [];
  if (set) {
    const heads = (await ctx.store.find('hk_records', { ownerId: owner.id, recordId: 'M6-C' })).sort((a, b) => a.instance - b.instance);
    const missing = heads.filter(h => !rows.some(r => r.data.m6_instance_ref === h.id)).map(h => `${h.data.instance_ref} (instance ${h.instance})`);
    if (missing.length) gap('L29', 'M7-A', `Baseline Set: the set must include both Mission 6 instances. Add ${missing.join(' and ')}, with the same order code.`);
  }
  const e = one('M7-E');
  if (e) { const x = D.nprFrom({ set, costs: await ctx.store.one('hk_records', { ownerId: owner.id, recordId: 'M6-F', instance: null }) });
    if (x.error && !/^(Instance|Complete)/.test(x.error)) gap('L31', 'M7-E', `NPR Calculation: ${x.error}`); }
  for (const r of one('M7-B') ? activeRows(one('M7-B'), 'distortions') : [])
    if (set && Number.isInteger(r.data.count_in_set) && r.data.count_in_set > rows.length)
      gap('P27', 'M7-B', `Visibility Distortion Record: Distortion ${r.code}: it cannot appear in more instances than the ${rows.length} in your baseline set.`, { rowId: r.rowId });
  const leaks = D.leakRanks(one('M7-C')), d = one('M7-D');
  if (one('M7-C') && d) { // one Impact Trace row per pattern, none for an incident; threat ranks 1 to the number of patterns, no ties (B4L4)
    const ranked = activeRows(d, 'patterns'), patterns = Object.values(leaks).filter(l => l.pattern), seen = {};
    for (const p of patterns) { const n = ranked.filter(r => r.data.leak_id === p.code).length;
      if (!n) gap('P27', 'M7-D', `Impact Trace: add a row for the pattern ${p.code}.`);
      if (n > 1) gap('P27', 'M7-D', `Impact Trace: ${p.code} has ${n} rows. One row for each pattern.`); }
    for (const r of ranked) {
      const l = leaks[r.data.leak_id];
      if (l && !l.pattern) { gap('P27', 'M7-D', `Impact Trace: ${l.code} is an incident. Incidents are listed but not ranked: withdraw its row.`, { rowId: r.rowId }); continue; }
      const t = r.data.threat_rank;
      if (!l || !Number.isInteger(t)) continue;
      if (t < 1 || t > patterns.length) gap('P27', 'M7-D', `Impact Trace: Pattern ${l.code}: rank each pattern from 1 to ${patterns.length} by threat to stability.`, { rowId: r.rowId });
      else if (seen[t]) gap('P27', 'M7-D', `Impact Trace: two patterns share the threat rank ${t}. Rank them 1 to ${patterns.length} with no ties.`, { rowId: r.rowId });
      else seen[t] = true;
    }
  }
  const f = one('M7-F');
  if (f && f.data.reported_npr == null) gap('P27', 'M7-F', 'Three Figures and Gap: your Day 1 reported figure is missing. Add it on the Foundation page (Baseline Profile), and the figures fill in.', { field: 'reported_npr' });
  const i = one('M7-I');
  if (i?.data.shared_in_community === true) gap('F13', 'M7-I', 'Trusted Person Share: “Have I shared my number in the Community?” must be No. Nobody can verify an income claim, so it proves nothing.');
  if (one('M7-H')?.lock?.kind === 'baseline') return out;
  // L32, before the freeze: the stack's records from Mission 6 are complete, and each of the six passes the owner's review.
  for (const id of ['M6-C', 'M6-D', 'M6-F', 'M6-H'])
    for (const rec of (await ctx.store.find('hk_records', { ownerId: owner.id, recordId: id })).sort((a, b) => (a.instance ?? 0) - (b.instance ?? 0)))
      out.push(...recordGaps(RECORDS[id], rec).map(g => ({ ...g, rule: 'L32' })));
  for (const r of one('M7-G') ? activeRows(one('M7-G'), 'stack_review') : []) {
    const no = Object.entries(D.STACK_ASKS).filter(([k]) => isNo(r.data[k])).map(([, w]) => w + ': No');
    if (no.length) gap('L32', 'M7-G', `Evidence Stack Review: ${r.data.record_type} does not pass (${no.join(', ')}). Fix the weak record first. A freeze on a weak stack means nothing.`, { rowId: r.rowId });
  }
  gap('P21', 'M7-H', 'Baseline Freeze Record: freeze your baseline before you submit. Type the declaration once everything above it is complete and your evidence stack passes.');
  return out;
}

// P19: what a Mission 6 submission needs beyond each record being complete (P27), without the sealed figure and without
// a scorecard (HK-59, HK-65): exactly one flow kept, with its three tests (L26), and a real instance (F13).
async function truthGaps(ctx, owner, one) {
  const out = [], gap = (rule, recordId, message, extra = {}) => out.push({ rule, recordId, instance: null, ...extra, message });
  const candidates = one('M6-A');
  if (candidates) {
    const rows = activeRows(candidates, 'candidates'), kept = rows.filter(r => isYes(r.data.kept));
    if (kept.length !== 1) gap('L26', 'M6-A', `Flow Candidates: keep exactly one flow. You have kept ${kept.length}.`);
    for (const r of kept.filter(r => !D.passes(r.data))) gap('L26', 'M6-A', `Candidate ${r.code}: only a flow whose three tests are all Yes can be kept.`, { rowId: r.rowId });
    for (const r of rows.filter(r => isYes(r.data.stabilised) && r.data.stabilised_basis === 'Not stabilised'))
      gap('L26', 'M6-A', `Candidate ${r.code}: you answered that it is stable, with the basis “Not stabilised”. Choose what shows it is stable, or answer No.`, { rowId: r.rowId });
    if ((await D.m4Flow(ctx, owner.id)).result === 'Did not hold')
      for (const r of rows.filter(r => r.data.m4_flow_ref && isYes(r.data.stabilised) && r.data.stabilised_basis !== 'Other evidence'))
        gap('L26', 'M6-A', `Candidate ${r.code} is the flow your Mission 4 test ran, and that test did not hold: it counts as not stabilised. Answer No, or give other evidence for your coach to decide.`, { rowId: r.rowId });
  }
  const head = one('M6-C');
  if (head && head.data.real_instance !== true) gap('F13', 'M6-C', 'Revenue Timeline Header: the instance must be a real, recent, completed one. Choose one that is, and tick it.', { instance: head.instance });
  return out;
}

// P17: what a Mission 5 submission needs beyond each record being complete (P27).
async function chairGaps(ctx, owner, one, { noted, standbyUsed }) {
  const out = [], gap = (rule, recordId, message, extra = {}) => out.push({ rule, recordId, instance: null, ...extra, message });
  const inventory = one('M5-A'), cards = one('M5-C'), holders = one('M5-D'), rules = one('M5-E'), result = one('M5-H');
  // L18: exactly three chosen; each Seat Card on a different one of them; the handover is one of them.
  const chosen = new Set((inventory ? activeRows(inventory, 'decisions') : []).filter(r => isYes(r.data.selected)).map(r => r.code));
  if (inventory && chosen.size !== 3) gap('L18', 'M5-A', `Decision Inventory: choose exactly three decisions. You have chosen ${chosen.size}.`);
  const first = {};
  for (const c of cards ? activeRows(cards, 'seat_cards') : []) {
    const d = c.data.decision_ref;
    if (!d) continue;
    if (!chosen.has(d)) gap('L18', 'M5-C', `Seat Card ${c.code}: decision ${d} is not one of your three chosen decisions. Only a chosen decision can have a Seat Card.`, { rowId: c.rowId });
    else if (first[d]) gap('L18', 'M5-C', `Seat Cards ${first[d]} and ${c.code} are both for decision ${d}. One card for each chosen decision.`, { rowId: c.rowId });
    first[d] ||= c.code;
  }
  // P17: the card handed over has its seat holder (HK-71: one Seat Holder row per card).
  const handed = rules?.data.handover_card_id;
  if (handed && holders && !activeRows(holders, 'holders').some(r => r.data.card_id === handed))
    gap('P17', 'M5-D', `Seat Holder and People Role Map: add the seat holder for ${handed}, the card you hand over.`);
  // P15: a row for each step of the Mission 4 workflow (HK-51: the steps its Five Questions name).
  const steps = await D.workflowSteps(ctx, owner.id), owners = one('M5-B');
  const owned = new Set(owners ? activeRows(owners, 'step_owners').map(r => r.data.step) : []);
  const missing = steps.filter(s => !owned.has(s));
  if (owners && missing.length) gap('P15', 'M5-B', `Step Ownership: give each step of your Mission 4 workflow one owning seat. No row yet for ${missing.join(', ')}.`);
  const h = await D.handover(ctx, owner.id);
  // L22, M5-Q9: Adjusted saves the change as a new Seat Card version, later than the one the test took.
  if (String(result?.data.card_status ?? '').startsWith('Adjusted') && !result.data.adjusted_version_no) {
    const tested = await D.testedCard(ctx, cards, h.testId);
    gap('L22', 'M5-C', `Your decision is Adjusted: change the card on your Seat Cards first. It is saved as a new version${tested ? `, later than version ${tested.versionNo}, the one you tested` : ''}.`);
  }
  // P17, S12: too few decisions to say (fewer than 3), after a standby week or with a note to the coach. Decisions are
  // never invented.
  if (h.seat_result === 'Too few decisions to say' && !standbyUsed && !noted)
    gap('P17', 'M5-G', `Your logs have ${h.decisions_observed} real decision${h.decisions_observed === 1 ? '' : 's'}, fewer than 3. Submit after a standby week, or with a note to your coach saying why. Do not invent decisions.`, { noteResolves: true });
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
