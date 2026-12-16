// Values the app works out from an owner's records and never takes as typed: the confirmed Pain Scans (P4), the
// evidence chain (L4), the bottleneck's incidents (P10), the test result (DEC-2, P11, L11) and, in Mission 5, the
// workflow it builds on (P15), the handover card (A11) and the seat result (A10). records.js writes them onto the
// records the owner sees (M2-A, M2-C, M3-E, M3-F, M4-F, M5-B, M5-E, M5-H); the rules read them here, from current records.
//
// Each comes as a pure function of records ({ data, rows }: a record or a saved version of one), so the coach's
// review can work them out from exactly what was submitted, and as a loader that reads the owner's current records.
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { CALC, MIN_RUNS } from './calcs.js';
import { nprOut, rupeesText, tenths1, pointsGap, percent1, profileStats } from './calcs-bonus4-6.js';
import { numCount } from './flags-custom/B5L5.js';
import { VAGUE } from './flags-custom/B5_D3V2.js';
import { latestDay1 } from './day1.js';
import { filled, isYes, isNo } from './fields.js';
import { find, findAll } from './records.js';
import { diffDays, istDate, addDays } from '@diamond/core/lib/util.js';

const active = (rec, table) => (rec?.rows?.[table] || []).filter(r => !r.withdrawn);

// P4, HK-18: a confirmed Pain Scan record is an M1-D1 scan with at least one owner-confirmed entry in its M1-D2.
export async function confirmedScans(ctx, ownerId) {
  const entries = await findAll(ctx, ownerId, 'M1-D2');
  return (await findAll(ctx, ownerId, 'M1-D1'))
    .filter(s => active(entries.find(e => e.instance === s.instance), 'entries').some(r => r.data.owner_confirmed))
    .map(s => s.instance).sort();
}

// P10: the Bottleneck Note's status and the incidents behind its Failure Group (B2L3's bottleneck_count).
export function bottleneckFrom({ note, pairs, events }) {
  const listed = events.flatMap(r => active(r, 'events')).map(x => ({ event_id: x.code, event_date: x.data.event_date, what_happened: x.data.what_happened }));
  const paired = active(pairs, 'pairs').map(x => ({ ...x.data, failure_group_id: x.data.group_id }));
  const c = CALC.bottleneck_count({ events_compared: listed, pairs: paired, bottleneck_group_id: note?.data.group_id }, WORKSHEETS.B2L3);
  const status = note?.data.status ?? null, minimumMet = c.minimum_met === true;
  // M3-F owner_rescue_count: events with the owner pulled in, summed across the orders; blank until each is answered.
  const all = events.flatMap(r => active(r, 'events'));
  const ownerRescueCount = all.length && all.every(e => filled(e.data.owner_pulled_in)) ? all.filter(e => isYes(e.data.owner_pulled_in)).length : null;
  return {
    status, groupId: note?.data.group_id ?? null, sentence: note?.data.bottleneck_sentence ?? null,
    incidentCount: c.incident_count, distinctOrders: c.distinct_orders, dates: c.incident_dates, strays: c.stray_events,
    minimumMet, named: status === 'Named' && minimumMet, ownerRescueCount,
  };
}
export async function bottleneck(ctx, ownerId) {
  return bottleneckFrom({ note: await find(ctx, ownerId, 'M3-F', null), pairs: await find(ctx, ownerId, 'M3-E', null), events: await findAll(ctx, ownerId, 'M3-D') });
}

// DEC-2: the result from the Test Log, and L11's chain: a proven bottleneck, Version B written, at least 3 real runs.
// L9, HK-25: only the latest test's runs count. A restart starts a new test; runs on the earlier version stay on the
// log against it.
export const latestTest = log => active(log, 'test_log').at(-1)?.testId ?? null;
export function testResultFrom({ log, versionB, bottleneck: b }) {
  const testId = latestTest(log);
  const runs = active(log, 'test_log').filter(r => (r.testId ?? null) === testId).map(r => r.data);
  const out = CALC.test_result({ test_log: runs, bottleneck_sentence: versionB?.data.line1_bottleneck, change_being_tested: versionB?.data.line2_smallest_change }, WORKSHEETS.B2L5);
  const written = ['line1_bottleneck', 'line2_smallest_change', 'line3_owning_role'].every(k => filled(versionB?.data[k]));
  const chain = { bottleneck: !!b?.named, versionB: written, realRuns: runs.length >= MIN_RUNS };
  return { ...out, testId, runs: runs.length, minRuns: MIN_RUNS, chain, chainComplete: chain.bottleneck && chain.versionB && chain.realRuns };
}
export async function testResult(ctx, ownerId) {
  return testResultFrom({ log: await find(ctx, ownerId, 'M4-E', null), versionB: await find(ctx, ownerId, 'M4-A', null), bottleneck: await bottleneck(ctx, ownerId) });
}

/* ---------------- Mission 5 ---------------- */
// P15: the workflow Mission 4 left, as a Version B version: the frozen one, or the revised one a Failure Note names,
// or else (a Mission 4 confirmed with too few runs, S8) the current one. HK-51: its steps are those its Five Questions
// name (M4-B).
export async function workflowVersion(ctx, ownerId) {
  const b = await find(ctx, ownerId, 'M4-A', null);
  if (!b) return null;
  const g = await find(ctx, ownerId, 'M4-G', null);
  const no = b.lock?.kind === 'freeze' ? b.lock.versionNo : g?.data.revised_version_no ?? b.versionNo;
  return no == null ? null : ctx.store.one('hk_versions', { recordKey: b.id, versionNo: no });
}
export const workflowSteps = async (ctx, ownerId) =>
  [...new Set(active(await find(ctx, ownerId, 'M4-B', null), 'five_questions').map(r => r.data.step).filter(Boolean))];

// A11 (HK-71): the Seat Card the handover test hands over is the one the Handover Rules name; its seat holder is the
// Seat Holder row for that card.
export async function handoverCard(ctx, ownerId) {
  const rules = await find(ctx, ownerId, 'M5-E', null), cards = await find(ctx, ownerId, 'M5-C', null), holders = await find(ctx, ownerId, 'M5-D', null);
  const code = rules?.data.handover_card_id ?? null;
  return { rules, cards, holders, card: code ? active(cards, 'seat_cards').find(r => r.code === code) || null : null,
    holder: code ? active(holders, 'holders').find(r => r.data.card_id === code) || null : null };
}

// His words for who decided (M5-G), read as B3L5's, whose calculation of the result the app runs (A10).
export const DECIDED = { 'Seat without owner': 'Seat decided without me', 'Seat then owner changed': 'Seat decided, then I changed it',
  'Escalated by condition': 'Escalated to me by the stated condition', 'Owner decided': 'I decided' };
export const STEPPED_IN = ['Seat then owner changed', 'Owner decided'];
const asB3L5 = d => ({ ...d, decided_by: DECIDED[d.decided_by] ?? d.decided_by,
  escalated_correctly: !isYes(d.escalated) ? 'Not applicable (not escalated)' : d.escalated_correctly == null ? null : isYes(d.escalated_correctly) ? 'Yes' : 'No' });

// A10, L21: the handover test's counts and seat result, from the latest test's rows on both logs (B3L5's result).
// Earlier rows stay on the logs against their test. A pure function of records, for the coach's review, and a loader.
const testNo = t => Number(String(t ?? '').slice(1)) || 0;
export const LOGS_M5 = [['M5-F', 'override_log'], ['M5-G', 'observed_decisions']];
export const latestHandoverTest = (...logs) => logs.flatMap(([rec, t]) => active(rec, t)).map(r => r.testId).filter(Boolean).sort((a, b) => testNo(a) - testNo(b)).at(-1) ?? null;
// His records have no "did I step in?" answer: an override logged is a step-in (HK-75). The Day 1 count is only beside
// the result, so a missing one does not hold the counts back.
export function handoverFrom({ overrides, observed, result }) {
  const testId = latestHandoverTest([overrides, 'override_log'], [observed, 'observed_decisions']);
  const latest = (rec, t) => active(rec, t).filter(r => (r.testId ?? null) === testId);
  const ov = latest(overrides, 'override_log'), obs = latest(observed, 'observed_decisions');
  const values = { any_override: ov.length ? 'Yes' : 'No', day1_override_baseline: result?.data.day1_override_baseline ?? 0,
    card_status: result?.data.card_status ?? null, override_log: ov.map(r => r.data), observed_decisions: obs.map(r => asB3L5(r.data)) };
  return { ...CALC.result(values, WORKSHEETS.B3L5), testId, values, overrides: ov, observed: obs };
}
export async function handover(ctx, ownerId, result) {
  return handoverFrom({ overrides: await find(ctx, ownerId, 'M5-F', null), observed: await find(ctx, ownerId, 'M5-G', null),
    result: result ?? await find(ctx, ownerId, 'M5-H', null) });
}
// The Seat Card version a handover test took (L21); it keeps its marker after the test ends.
export const testedCard = (ctx, cards, testId) => (cards && testId ? ctx.store.one('hk_versions', { recordKey: cards.id, pinnedBy: testId }) : null);
// The handover test at a glance (08a): the card it took, both logs as they grow, the days left and the result.
export async function handoverView(ctx, ownerId, today) {
  const h = await handover(ctx, ownerId), { cards, card } = await handoverCard(ctx, ownerId);
  const rules = await find(ctx, ownerId, 'M5-E', null), tested = await testedCard(ctx, cards, h.testId);
  const shown = tested?.rows.seat_cards?.find(r => r.code === card?.code) || card;
  const start = rules?.data.test_start_date ?? null, end = rules?.data.test_end_date ?? null;
  const row = r => ({ code: r.code, testId: r.testId ?? null, data: r.data, backDated: !!r.backDated, history: r.history?.length || 0 });
  return {
    testId: h.testId, start, end, lengthDays: rules?.data.test_length_days ?? null, standbyUsed: !!rules?.data.standby_week_used,
    daysLeft: !start || !end || today < start ? null : today > end ? 0 : diffDays(today, end) + 1,
    card: shown && { code: shown.code, versionNo: tested?.versionNo ?? cards?.versionNo ?? null, pinned: !!cards?.pinnedBy, data: shown.data },
    overrides: h.overrides.map(row), observed: h.observed.map(row),
    result: Object.fromEntries(['decisions_observed', 'decided_without_owner', 'inside_limit_count', 'escalated_by_condition', 'correct_escalations',
      'overrides_logged', 'overrides_by_reason', 'most_common_reason', 'seat_result'].map(k => [k, h[k] ?? null])),
    day1Overrides: (await find(ctx, ownerId, 'M5-H', null))?.data.day1_override_baseline ?? null, // A13: on the result since HK-71
  };
}
/* ---------------- Mission 6 ---------------- */
export const norm = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
// HK-76: the candidate whose name is the Mission 3 flow's is the flow Mission 4 tested (A11), with that test's result.
export async function m4Flow(ctx, ownerId) {
  const flow = await find(ctx, ownerId, 'M3-A', null);
  return { flow, name: norm(flow?.data.flow_name), result: flow ? (await testResult(ctx, ownerId)).result : null };
}
// L26: a candidate passes when its three tests are Yes; only such a candidate can be kept. S10: the standby week is for
// when none passes.
export const passes = d => ['clearly_defined', 'stabilised', 'evidence_gatherable'].every(k => isYes(d[k]));
export const candidatePasses = async (ctx, ownerId) => active(await find(ctx, ownerId, 'M6-A', null), 'candidates').some(r => passes(r.data));
// L27: a date is proven only when a document backs it: Yes, with the kind of document and its number. Any other date
// counts as not proven, whatever was ticked.
export const proven = d => !!d && isYes(d.date_proven) && filled(d.proof_type) && filled(d.proof_reference) && filled(d.real_date);
export const POINTS = ['Order confirmed', 'Invoice sent', 'Work delivered', 'Payment received', 'Recorded in books'];
const MOMENT = { Order: 'Order confirmed', Invoice: 'Invoice sent', Payment: 'Payment received', Delivery: 'Work delivered' };
// L28, A10: worked out from instance 1's points as B4_D3V1 does: the gap is the earned date minus the books date, in
// days, and revenue was recorded before it was earned when the gap is above 0. Only when both dates are proven.
export function momentFrom(moment, points) {
  const at = p => points.find(r => r.data.point === p)?.data;
  const e = at(MOMENT[moment]), b = at('Recorded in books');
  const out = { earned_date: proven(e) ? e.real_date : null, books_date: b?.real_date ?? null, recorded_before_earned: null, gap_days: null };
  if (!MOMENT[moment]) return out;
  if (!proven(e) || !proven(b)) return { ...out, recorded_before_earned: 'Cannot compute' };
  const gap = diffDays(b.real_date, e.real_date);
  return { ...out, recorded_before_earned: gap > 0 ? 'Yes' : 'No', gap_days: gap };
}
// L27, F14: a point whose date or document number changed on a later day than it was first saved (HK-76: "after the
// session"). A row's history holds each earlier value with the time it was replaced.
export function changedLater(r) {
  const first = istDate(Date.parse(r.createdAt));
  return (r.history || []).some((h, i) => {
    const after = r.history[i + 1]?.data ?? r.data;
    return istDate(Date.parse(h.at)) > first && (h.data.real_date !== after.real_date || h.data.proof_reference !== after.proof_reference);
  });
}
// P20: an instance is on file when its header says it is a real instance and its five points are all there.
export async function instancesOnFile(ctx, ownerId) {
  const heads = await findAll(ctx, ownerId, 'M6-C'), points = await findAll(ctx, ownerId, 'M6-D');
  return heads.filter(h => h.data.real_instance === true
    && new Set(active(points.find(p => p.instance === h.instance), 'points').map(r => r.data.point).filter(Boolean)).size === POINTS.length).length;
}
// A12: the owner's step-ins in the earlier records: the Bottleneck Note's rescues (M3-F), the Test Log's rescues (M4-E)
// and the overrides (M5-F). Counted, shown in hours by the owner's estimate, never priced.
export async function stepIns(ctx, ownerId) {
  const m3 = (await find(ctx, ownerId, 'M3-F', null))?.data.owner_rescue_count;
  const m4 = active(await find(ctx, ownerId, 'M4-E', null), 'test_log').filter(r => isYes(r.data.owner_rescue)).length;
  const m5 = active(await find(ctx, ownerId, 'M5-F', null), 'override_log').length;
  const m3n = Number.isInteger(m3) ? m3 : 0;
  return { m3: m3n, m4, m5, total: m3n + m4 + m5 };
}
// A10: B4L3's audit for one activity: the three zones' total, the Fatigue Alert at 9 or more, and how many Red Flag
// answers are Yes once all four are given.
const RED_FLAGS = ['rf_needs_owner_every_time', 'rf_complex_customisation', 'rf_high_complaints_refunds', 'rf_drained_after_delivery'];
export function auditRow(d) {
  const zones = [d.mental, d.operational, d.emotional];
  if (!zones.every(Number.isInteger)) return { total: null, fatigue_alert: null, rf_count: null };
  const total = zones[0] + zones[1] + zones[2], alert = total >= 9, rf = RED_FLAGS.map(k => d[k]);
  return { total, fatigue_alert: alert, rf_count: alert && rf.every(v => v != null) ? rf.filter(isYes).length : null };
}
// The timeline (the owner's mission page and the coach's file): each instance's five points, dated, proven or not. A
// proof date changed later is the coach's prompt (F14): the owner's view leaves it out (D4-4).
export async function timelineView(ctx, ownerId, { coach = false } = {}) {
  const heads = await findAll(ctx, ownerId, 'M6-C'), all = await findAll(ctx, ownerId, 'M6-D');
  const instances = [1, 2].map(n => {
    const head = heads.find(x => x.instance === n), rows = active(all.find(x => x.instance === n), 'points');
    if (!head && !rows.length) return null;
    return {
      instance: n, instanceRef: head?.data.instance_ref ?? null, realInstance: head?.data.real_instance === true, completed: head?.data.completed ?? null,
      points: POINTS.map(point => {
        const r = rows.find(x => x.data.point === point);
        return { point, date: r?.data.real_date ?? null, proven: proven(r?.data), proofType: r?.data.proof_type ?? null, missingPaper: isYes(r?.data.missing_paper),
          ...(coach ? { changedLater: !!r && changedLater(r) } : {}) };
      }),
    };
  }).filter(Boolean);
  const m = (await find(ctx, ownerId, 'M6-E', null))?.data;
  return { instances, onFile: await instancesOnFile(ctx, ownerId), needed: 2,
    moment: m ? { chosen: m.chosen_moment ?? null, earned: m.earned_date ?? null, books: m.books_date ?? null, recordedBeforeEarned: m.recorded_before_earned ?? null, gapDays: m.gap_days ?? null } : null };
}

/* ---------------- Mission 7 ---------------- */
// HK-77: the instance's moment is proven when the document for the moment chosen in M6-E is given and is not "not
// proven". Null while that document is not typed yet. An instance is included only when completed and proven (L29).
const MOMENT_PROOF = { Order: 'order_confirmation_ref', Invoice: 'invoice_ref', Payment: 'bank_entry_ref', Delivery: 'delivery_proof_ref' };
export function momentProven(moment, d) {
  const ref = d?.[MOMENT_PROOF[moment]];
  if (!MOMENT_PROOF[moment] || !filled(ref)) return null;
  return !/^not\s+proven$/i.test(String(ref).trim());
}
export const includedOf = (d, proven) => (d.completed == null || proven == null ? null : d.completed === true && proven === true);
// A10, HK-77: a leak is a pattern when it appears in two or more instances of the set; the frequency rank is 1 + the
// patterns with a higher count, ties sharing a rank (B4L4's leaks).
export function leakRanks(leaks) {
  const rows = active(leaks, 'leaks').map(r => ({ code: r.code, count: r.data.count, instances: r.data.instances_affected ?? null, pattern: (r.data.instances_affected ?? 0) >= 2 }));
  const pats = rows.filter(r => r.pattern);
  return Object.fromEntries(rows.map(r => [r.code, { ...r, rank: r.pattern ? 1 + pats.filter(p => p.count > r.count).length : null }]));
}
const IMPACT = ['profit_unpredictable', 'repeated_delays', 'planning_confidence_reduced', 'keeps_affecting_customers', 'triggers_further_decisions'];
export const impactScore = d => (IMPACT.every(k => d[k] != null) ? IMPACT.filter(k => isYes(d[k])).length : null);
// L31, A10: the Net Profit Ratio by B4L5's npr, on the set's rows in the worksheet's names, in whole paise. Hidden costs
// are M6-F's rupees, estimates included and shown apart (HK-77); the step-in hours are M6-F's (A12), never priced.
export const FORMULA = 'NPR = (revenue earned - evidenced direct costs - evidenced hidden costs) / revenue earned x 100. One decimal place. May be negative.';
const yn = v => (v === true ? 'Yes' : v === false ? 'No' : '');
const TEXT = ['instance_ref', 'order_confirmation_ref', 'invoice_ref', 'bank_entry_ref', 'delivery_proof_ref', 'books_entry_ref', 'exclusion_reason', 'cost_evidence_refs'];
const NPR_OUT = ['included_instances', 'total_revenue_earned', 'total_direct_costs', 'net_kept', 'npr_percent', 'estimate_share_percent', 'excluded_revenue_note'];
export function nprFrom({ set, costs }) {
  const rows = active(set, 'instances'), money = x => (Number.isInteger(x) ? rupeesText(x) : '');
  const priced = active(costs, 'hidden_costs').filter(r => Number.isInteger(r.data.rupees));
  const t = priced.reduce((n, r) => n + r.data.rupees, 0), e = priced.filter(r => isYes(r.data.is_estimate)).reduce((n, r) => n + r.data.rupees, 0);
  const n = nprOut({
    instances: rows.map(r => ({ ...Object.fromEntries(TEXT.map(k => [k, r.data[k] ?? ''])), completed: yn(r.data.completed), chosen_moment_proven: yn(r.data.chosen_moment_proven),
      cost_complete: yn(r.data.cost_complete), revenue_earned: money(r.data.revenue_earned), direct_cost: money(r.data.direct_cost) })),
    hidden_costs_priced_total: rupeesText(t), hidden_costs_estimate_part: rupeesText(e),
  }, WORKSHEETS.B4L5);
  const out = { formula_text: FORMULA, hidden_costs_evidenced: t, hidden_costs_estimate_part: e, owner_hours_unpriced: costs?.data.owner_stepin_hours ?? null };
  if (n.err) return { ...out, ...Object.fromEntries(NPR_OUT.map(k => [k, null])), error: n.err.replace(/^Instance (\d+)/, (m, k) => 'Instance ' + (rows[k - 1]?.code ?? k)) };
  return { ...out, included_instances: n.s.inc, total_revenue_earned: n.s.rev, total_direct_costs: n.s.dir, net_kept: n.s.rev - n.s.dir - t,
    npr_percent: n.out.npr_percent, estimate_share_percent: n.out.estimate_share_percent, excluded_revenue_note: n.out.excluded_note, error: null };
}
// A10, HK-59: the three figures: reported (Day 1, D1V3), expected (typed from paper) and verified (M7-E), with the two
// gaps in percentage points, one decimal.
export function figuresFrom({ e, f, reported }) {
  const r = tenths1(reported), v = e?.data.npr_percent ?? null, x = f?.data.expected_npr ?? null;
  return { reported_npr: r, verified_npr: v, gap_reported_verified: r != null && v != null ? pointsGap(r, v) : null,
    gap_expected_verified: x != null && v != null ? pointsGap(x, v) : null };
}
// L32: the six records of the evidence stack (his names), and the records each row reviews (A11).
export const STACK = ['Revenue Timeline', 'Hidden Cost Record', 'Commercial Decision Record', 'Visibility Distortion Record', 'Leakage Record', 'Impact Trace'];
export const STACK_RECORDS = { 'Revenue Timeline': ['M6-C', 'M6-D'], 'Hidden Cost Record': ['M6-F'], 'Commercial Decision Record': ['M6-H'],
  'Visibility Distortion Record': ['M7-B'], 'Leakage Record': ['M7-C'], 'Impact Trace': ['M7-D'] };
export async function stackLinks(ctx, ownerId) {
  const out = {};
  for (const [type, ids] of Object.entries(STACK_RECORDS))
    out[type] = (await Promise.all(ids.map(id => findAll(ctx, ownerId, id)))).flatMap(list => list.sort((a, b) => (a.instance ?? 0) - (b.instance ?? 0)).map(r => r.id));
  return out;
}
export const STACK_ASKS = { complete: 'complete', dated: 'dated', consistent_with_others: 'consistent' };
// B4L5 stack: Yes when all three answers of all six records are Yes; No as soon as one is No; empty until answered.
export function allPass(rows) {
  const answers = rows.flatMap(r => Object.keys(STACK_ASKS).map(k => r.data[k]));
  return answers.some(isNo) ? false : rows.length === STACK.length && answers.every(isYes) ? true : null;
}
// The baseline at a glance (the owner's mission page and the coach's): the NPR and its versions until the freeze (L31),
// the three figures side by side, and the frozen number with each version of it and the correction notes (L33, L34).
// Owner and coach only (V14).
export async function baselineView(ctx, ownerId) {
  const [e, f, g, h] = await Promise.all(['M7-E', 'M7-F', 'M7-G', 'M7-H'].map(id => find(ctx, ownerId, id, null)));
  const versions = e ? (await ctx.store.find('hk_versions', { recordKey: e.id })).sort((a, b) => a.versionNo - b.versionNo) : [];
  const frozen = h?.lock?.kind === 'baseline' ? h.lock : null;
  return {
    npr: e ? { versionNo: e.versionNo, npr: e.data.npr_percent ?? null, included: e.data.included_instances ?? null, excluded: e.data.excluded_revenue_note ?? null,
      checked: e.data.arithmetic_checked_by_owner === true } : null,
    versions: versions.map(v => ({ versionNo: v.versionNo, on: v.on, npr: v.data.npr_percent ?? null, included: v.data.included_instances ?? null, frozen: !!v.lockedAt })),
    figures: f ? { reported: f.data.reported_npr ?? null, expected: tenths1(f.data.expected_npr), verified: f.data.verified_npr ?? null,
      gapReported: f.data.gap_reported_verified ?? null, gapExpected: f.data.gap_expected_verified ?? null } : null,
    stackPasses: g ? g.data.all_pass ?? null : null,
    frozen: frozen && { no: frozen.baselineNo, npr: frozen.npr, at: frozen.at, declaration: h.data.freeze_declaration ?? null, snapshotId: h.data.evidence_snapshot_id ?? null },
    baselines: [...(h?.locks || []), ...(frozen ? [frozen] : [])].filter(l => l.kind === 'baseline')
      .map(l => ({ no: l.baselineNo, npr: l.npr, at: l.at, reissueReason: l.reissueReason ?? null })),
    reissue: h && !h.lock && h.reissue ? { reason: h.reissue.reason, at: h.reissue.at } : null,
    corrections: h?.data.correction_notes || [],
  };
}

/* ---------------- Mission 8 ---------------- */
// L38: an activity earns a loop when it moves one of the four things.
export const keptOf = d => (filled(d.moves) ? d.moves !== 'None' : null);
// L37: the numbers in a loop (the deviation definition's, the correction time and the threshold) and the vague words his
// flag words name (B5_D3V2's list), found in the record.
export function loopChecks(d) {
  const numbers = numCount(d.deviation_definition) + (Number.isFinite(d.correction_time_number) ? 1 : 0) + (Number.isFinite(d.escalation_threshold_number) ? 1 : 0);
  const text = ['deviation_definition', 'correction_steps', 'escalation_condition', 'answer_returns_when'].map(k => String(d[k] ?? '')).join('\n');
  const vague = [...new Set([...text.matchAll(new RegExp(VAGUE.source, 'gi'))].map(m => m[0].toLowerCase()))];
  return { numbers_count: numbers, vague_words_found: vague.length ? vague.join(', ') : null };
}
export const lines = t => String(t ?? '').split(/\n+/).map(x => x.trim()).filter(Boolean);
// The observation window (M8-D): its start, length (7 until chosen, S13) and end, moved out by a standby week (S10).
export const DEFINITION = 'Stepping into a loop outside the agreed escalation.';
export async function windowOf(ctx, ownerId) {
  const d = (await find(ctx, ownerId, 'M8-D', null))?.data, start = d?.window_start_date ?? null;
  if (!start) return null;
  const m = await ctx.store.one('hk_missions', { ownerId, missionId: 'M8' }), length = d.window_length_days ?? 7;
  const standby = !!m?.standbyUsedAt;
  return { start, lengthDays: length, end: addDays(start, length - 1 + (standby ? 7 : 0)), standby };
}
export const inUse = (w, today) => !!w && today >= w.start; // L39: from the window's start a change is a revision
// A10: the cycle's counts from the Deviation Log, beside the runs the owner counted, in B5L4's words.
const yesOf = v => v === true;
export function cycleFrom({ loops, log, summary, day1, m5 }) {
  const codes = active(loops, 'loops').map(r => r.code), rows = active(log, 'deviation_log');
  const runs = codes.map((c, i) => summary?.data[`runs_loop_${i + 1}`] ?? null);
  const per = codes.map(c => rows.filter(r => r.data.loop_id === c));
  const closed = rows.filter(r => r.data.closed === true).length, inv = rows.filter(r => yesOf(r.data.owner_involved));
  const out = inv.filter(r => r.data.owner_reason !== 'Condition met').length;
  const dir = (a, b) => (a < b ? 'lower than' : a > b ? 'higher than' : 'the same as');
  return {
    runs_per_loop: codes.map((c, i) => `${c}: ${runs[i] ?? '–'}`), deviations_per_loop: codes.map((c, i) => `${c}: ${per[i].length}`),
    closed_on_time_count: closed, closed_on_time_rate: rows.length ? percent1(closed, rows.length) + '%' : 'n/a',
    noticed_first_by_loop_owner_count: rows.filter(r => r.data.noticed_first_by === 'Loop owner').length,
    noticed_first_by_owner_count: rows.filter(r => r.data.noticed_first_by === 'The owner').length,
    owner_involvement_count: inv.length, owner_involvement_outside_condition: out,
    quiet_loop_loops: codes.filter((c, i) => !per[i].length && runs[i] > 0),
    compared_with_baseline: `Outside the escalation condition in this window: ${out}.` + (Number.isInteger(m5) ? ` Mission 5 handover test: ${m5} (${dir(out, m5)} the Mission 5 test).` : '')
      + (Number.isInteger(day1) ? ` Day 1: ${day1} (${dir(out, day1)} Day 1).` : ''),
    perLoop: codes.map((c, i) => ({ code: c, runs: runs[i], deviations: per[i].length, closed: per[i].filter(r => r.data.closed === true).length })),
  };
}
export async function cycle(ctx, ownerId, summary) {
  return cycleFrom({ loops: await find(ctx, ownerId, 'M8-B', null), log: await find(ctx, ownerId, 'M8-E', null), summary: summary ?? await find(ctx, ownerId, 'M8-F', null),
    day1: (await latestDay1(ctx, ownerId, 'D1V3'))?.data.owner_overrides_total, m5: (await find(ctx, ownerId, 'M5-H', null))?.data.overrides_logged });
}
// L42, A10: B5L5's profile on his rows: his cost read as its three answers; escalations into a seat counted from the
// Seat Cards (M5-C) and the loops (M8-B) that escalate to it (HK-78).
export const seatKey = s => String(s ?? '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z ]/g, '').trim();
export function profileFrom({ profile, escalations }) {
  const yn = (c, k) => ((c || []).includes(k) ? 'Yes' : 'No');
  const touch = active(profile, 'touchpoints').map(r => ({ ...r.data, work_waited: yn(r.data.cost, 'Work waited'), manager_bypassed: yn(r.data.cost, 'Manager bypassed'),
    decision_delayed: yn(r.data.cost, 'Decision delayed') }));
  const seats = active(profile, 'seat_loads').map(r => ({ ...r.data, escalation_triggers: escalations.filter(e => e && e === seatKey(r.data.seat)).length }));
  const s = profileStats({ touchpoints: touch, seat_loads: seats.map(x => ({ ...x, reviews_held: String(x.reviews_held ?? ''), approvals_held: String(x.approvals_held ?? ''),
    escalation_triggers: String(x.escalation_triggers) })) }, WORKSHEETS.B5L5);
  return { triggers: seats.map(x => x.escalation_triggers), counts_by_class: ['Strategic', 'Governance', 'Operational'].map(k => `${k}: ${s.cl[k]}`),
    operational_share_percent: s.n ? s.share : null, top_recurring_operational_category: s.n ? s.top : null };
}
export async function escalationSeats(ctx, ownerId) {
  return [...active(await find(ctx, ownerId, 'M5-C', null), 'seat_cards'), ...active(await find(ctx, ownerId, 'M8-B', null), 'loops')].map(r => seatKey(r.data.escalates_to_seat));
}
// A loop's status, worked out when it is read (HK-78): Revised once changed during the window, In use from the window's
// start, Presented once its row says so, else Draft.
export function loopStatus(row, { window, today, presented }) {
  if (inUse(window, today)) return (row.history || []).some(h => istDate(Date.parse(h.at)) >= window.start) ? 'Revised' : 'In use';
  return presented.has(row.code) ? 'Presented' : 'Draft';
}
// The loops at a glance: each with its deviations as they arrive, and the days left in the window (L41: they watch and
// correct, and change no price, discount or cost).
export async function loopsView(ctx, ownerId, today, note) {
  const loops = await find(ctx, ownerId, 'M8-B', null), log = await find(ctx, ownerId, 'M8-E', null), w = await windowOf(ctx, ownerId);
  const presented = new Set(active(await find(ctx, ownerId, 'M8-C', null), 'presentations').filter(r => r.data.presented === true).map(r => r.data.loop_id));
  return {
    window: w && { start: w.start, end: w.end, lengthDays: w.lengthDays, daysLeft: today < w.start ? null : today > w.end ? 0 : diffDays(today, w.end) + 1, standby: w.standby },
    loops: active(loops, 'loops').map(r => ({ code: r.code, activity: r.data.activity ?? null, ownerSeat: r.data.owner_seat ?? null, versionNo: loops.versionNo,
      status: loopStatus(r, { window: w, today, presented }),
      deviations: active(log, 'deviation_log').filter(x => x.data.loop_id === r.code).map(x => ({ code: x.code, observedAt: x.data.observed_at ?? null, closed: x.data.closed ?? null,
        within: x.data.within_agreed_time ?? null, version: x.data.lcr_version ?? null, backDated: !!x.backDated })) })),
    note,
  };
}
// On the coach's review, each deviation beside its loop as it was in the version it was logged against (L39).
export async function deviationsBeside(ctx, loopsRec, log) {
  const out = [];
  for (const r of active(log, 'deviation_log')) {
    const v = loopsRec && r.data.lcr_version ? await ctx.store.one('hk_versions', { recordKey: loopsRec.id, versionNo: r.data.lcr_version }) : null;
    const l = (v?.rows.loops || []).find(x => x.code === r.data.loop_id)?.data;
    out.push({ code: r.code, loop: r.data.loop_id ?? null, versionNo: r.data.lcr_version ?? null, observedAt: r.data.observed_at ?? null, backDated: !!r.backDated,
      within: r.data.within_agreed_time ?? null, closed: r.data.closed ?? null, what: r.data.what_happened ?? null,
      atVersion: l ? { deviation_definition: l.deviation_definition ?? null, agreed: agreedText(l), escalation_condition: l.escalation_condition ?? null } : null });
  }
  return out;
}
export const agreedText = l => (Number.isFinite(l?.correction_time_number) && l.correction_time_unit ? `${l.correction_time_number} ${l.correction_time_unit.toLowerCase()}` : null);

/* ---------------- Mission 9 ---------------- */
export const KINDS = ['Performance', 'Health', 'Learning'];
export const STEPIN = 'Stepping back into the work this initiative hands to a seat.';
export const frozen = h => h?.lock?.kind === 'baseline'; // P24: the baseline is frozen (M7-H)
export const lockedSheet = d => d?.lock?.kind === 'initiative'; // L45: the sheet and card locked together
// A10: each strain entry's running count by category, a pattern from the third, and, for a trigger counted in entries,
// whether it meets the rollback card's number (HK-79); for days or runs the pace review answers.
export function strainRows(rows, cardData) {
  const seen = {}, byEntries = cardData?.condition_unit === 'Entries' && Number.isFinite(cardData?.condition_number);
  return rows.map(r => {
    const n = (seen[r.data.category] = (seen[r.data.category] || 0) + (r.data.category ? 1 : 0));
    return r.data.category ? { occurrence_count: n, once_or_pattern: n >= 3 ? 'Pattern' : 'Once', rollback_condition_met: byEntries ? n >= cardData.condition_number : null }
      : { occurrence_count: null, once_or_pattern: null, rollback_condition_met: null };
  });
}
// L50, A10: each locked number beside what was observed: the direction (B6L5's dirOf) and whether it went as locked
// (Same for Hold); "nothing rewritten" when neither the sheet nor the card has a version after the lock.
const dirOf = (a, b) => (b > a ? 'Up' : b < a ? 'Down' : 'Same');
export function resultRow(num, observed) {
  const start = num?.starting_value ?? null, exp = num?.expected_direction ?? null;
  const dir = Number.isFinite(start) && Number.isFinite(observed) ? dirOf(start, observed) : null;
  return { locked_start: start, expected_direction: exp, observed_direction: dir,
    expected_vs_actual: dir && exp ? ((exp === 'Hold' ? 'Same' : exp) === dir ? 'As expected' : 'Not as expected') : null };
}
export const resultLine = (kind, r) => `${kind}: locked ${r.locked_start ?? '–'}, expected ${r.expected_direction ?? '–'}, observed ${r.observed_value ?? '–'} (${r.observed_direction ?? '–'}), ${String(r.expected_vs_actual ?? 'not read yet').toLowerCase()}`;
export const nothingRewritten = (sheet, card) => (lockedSheet(sheet) ? [sheet, card].every(r => !r || r.versionNo === r.lock?.versionNo) : null);
// The window (M9-F): its start, length (7 until chosen, S14) and end, moved out by a standby week (S10).
export async function climbWindow(ctx, ownerId) {
  const f = (await find(ctx, ownerId, 'M9-F', null))?.data;
  if (!f?.window_start) return null;
  const m = await ctx.store.one('hk_missions', { ownerId, missionId: 'M9' }), length = f.window_length_days ?? 7, standby = !!m?.standbyUsedAt;
  return { start: f.window_start, lengthDays: length, end: addDays(f.window_start, length - 1 + (standby ? 7 : 0)), standby };
}
// The climb at a glance (owner and coach; the starting values are private, V14): the gate, the locked sheet and card
// with their dated notes, the window's days, both logs as they arrive, and the result beside the locked numbers.
export async function climbView(ctx, ownerId, today) {
  const [c, d, e, g, h, j] = await Promise.all(['M9-C', 'M9-D', 'M9-E', 'M9-G', 'M9-H', 'M9-J'].map(id => find(ctx, ownerId, id, null)));
  const w = await climbWindow(ctx, ownerId), nums = active(d, 'numbers');
  return {
    gate: c ? { decision: c.data.decision ?? null, stoppedBy: c.data.stopped_by_question ?? null } : null,
    sheet: d && { status: d.data.status ?? null, lockedAt: d.data.lock_timestamp ?? null,
      numbers: nums.map(r => ({ kind: r.data.kind, name: r.data.name ?? null, start: r.data.starting_value ?? null, source: r.data.starting_value_source ?? null,
        direction: r.data.expected_direction ?? null, firstReview: r.data.first_review ?? null, notes: r.data.dated_notes || [] })) },
    card: e && { condition: e.data.condition_text ?? null, number: e.data.condition_number ?? null, unit: e.data.condition_unit ?? null, decider: e.data.decider_seat ?? null, toldBy: e.data.told_by_seat ?? null },
    window: w && { start: w.start, end: w.end, lengthDays: w.lengthDays, standby: w.standby, day: today < w.start ? null : Math.min(diffDays(w.start, today) + 1, diffDays(w.start, w.end) + 1),
      daysLeft: today < w.start ? null : today > w.end ? 0 : diffDays(today, w.end) + 1 },
    progress: active(g, 'progress_log').map(r => ({ code: r.code, at: r.data.entry_datetime ?? null, what: r.data.what_changed ?? null, saw: r.data.what_i_saw ?? null, number: r.data.linked_number ?? null, backDated: !!r.backDated })),
    strain: active(h, 'strain_log').map(r => ({ code: r.code, at: r.data.entry_datetime ?? null, category: r.data.category ?? null, count: r.data.occurrence_count ?? null,
      pattern: r.data.once_or_pattern ?? null, rollbackMet: r.data.rollback_condition_met ?? null, backDated: !!r.backDated })),
    result: j && { outcome: j.data.outcome ?? null, nothingRewritten: j.data.nothing_rewritten ?? null,
      rows: active(j, 'results').map(r => ({ kind: r.data.kind, start: r.data.locked_start ?? null, direction: r.data.expected_direction ?? null, observed: r.data.observed_value ?? null,
        observedDirection: r.data.observed_direction ?? null, asExpected: r.data.expected_vs_actual ?? null })) },
  };
}

// The card's status (Draft, In test, Official, Adjusted, Withdrawn), worked out when it is read: only the card the
// test hands over leaves Draft, by the test's pin and then by the owner's decision in M5-H.
export function cardStatus(row, { handoverCode, pinned, decided }) {
  if (row.code !== handoverCode) return 'Draft';
  if (decided) return String(decided).split(/[: ]/)[0];
  return pinned ? 'In test' : 'Draft';
}

// L4: what a chain link is checked against: the Structural Issues, the contradictions by code, and the entry codes the
// owner has confirmed (P5), with the person behind each scan for M2-B's distinct people.
export async function chainContext(ctx, ownerId) {
  const log = await find(ctx, ownerId, 'M2-A', null), issues = await find(ctx, ownerId, 'M2-B', null);
  return {
    issueIds: active(issues, 'issues').map(r => r.code),
    contradictions: Object.fromEntries(active(log, 'contradictions').map(r => [r.code, r.data])),
    entryCodes: new Set((await findAll(ctx, ownerId, 'M1-D2')).flatMap(r => active(r, 'entries')).filter(r => r.data.owner_confirmed).map(r => r.code)),
    scanPeople: Object.fromEntries((await findAll(ctx, ownerId, 'M1-D1')).map(r => ['S' + r.instance, r.data.person_ref])),
  };
}
