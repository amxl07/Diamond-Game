// Values the app works out from an owner's records and never takes as typed: the confirmed Pain Scans (P4), the
// evidence chain (L4), the bottleneck's incidents (P10), the test result (DEC-2, P11, L11) and, in Mission 5, the
// workflow it builds on (P15), the handover card (A11) and the seat result (A10). records.js writes them onto the
// records the owner sees (M2-A, M2-C, M3-E, M3-F, M4-F, M5-B, M5-E, M5-H); the rules read them here, from current records.
//
// Each comes as a pure function of records ({ data, rows }: a record or a saved version of one), so the coach's
// review can work them out from exactly what was submitted, and as a loader that reads the owner's current records.
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { CALC, MIN_RUNS } from './calcs.js';
import { filled, isYes } from './fields.js';
import { find, findAll } from './records.js';
import { diffDays } from '@diamond/core/lib/util.js';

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
