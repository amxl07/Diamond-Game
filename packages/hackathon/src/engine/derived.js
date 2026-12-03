// Values the app works out from an owner's records and never takes as typed: the confirmed Pain Scans (P4), the
// evidence chain (L4), the bottleneck's incidents (P10) and the test result (DEC-2, P11, L11). records.js writes them
// onto the records the owner sees (M2-A, M2-C, M3-E, M3-F, M4-F); the rules read them here, from current records.
//
// Each comes as a pure function of records ({ data, rows }: a record or a saved version of one), so the coach's
// review can work them out from exactly what was submitted, and as a loader that reads the owner's current records.
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { CALC, MIN_RUNS } from './calcs.js';
import { filled, isYes } from './fields.js';
import { find, findAll } from './records.js';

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
