// Values the app works out from an owner's records and never takes as typed: the confirmed Pain Scans (P4), the
// bottleneck's incidents (P10) and the test result (DEC-2, P11, L11). They are read on demand here; Phase 4 also
// writes them onto the records the owner sees (M3-F counts, M4-F counts and result).
//
// Each comes as a pure function of records ({ data, rows }: a record or a saved version of one), so the coach's
// review can work them out from exactly what was submitted, and as a loader that reads the owner's current records.
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { CALC, MIN_RUNS } from './calcs.js';
import { filled } from './fields.js';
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
  return {
    status, groupId: note?.data.group_id ?? null, sentence: note?.data.bottleneck_sentence ?? null,
    incidentCount: c.incident_count, distinctOrders: c.distinct_orders, strays: c.stray_events,
    minimumMet, named: status === 'Named' && minimumMet,
  };
}
export async function bottleneck(ctx, ownerId) {
  return bottleneckFrom({ note: await find(ctx, ownerId, 'M3-F', null), pairs: await find(ctx, ownerId, 'M3-E', null), events: await findAll(ctx, ownerId, 'M3-D') });
}

// DEC-2: the result from the Test Log, and L11's chain: a proven bottleneck, Version B written, at least 3 real runs.
export function testResultFrom({ log, versionB, bottleneck: b }) {
  const runs = active(log, 'test_log').map(r => r.data);
  const out = CALC.test_result({ test_log: runs, bottleneck_sentence: versionB?.data.line1_bottleneck, change_being_tested: versionB?.data.line2_smallest_change }, WORKSHEETS.B2L5);
  const written = ['line1_bottleneck', 'line2_smallest_change', 'line3_owning_role'].every(k => filled(versionB?.data[k]));
  const chain = { bottleneck: !!b?.named, versionB: written, realRuns: runs.length >= MIN_RUNS };
  return { ...out, runs: runs.length, minRuns: MIN_RUNS, chain, chainComplete: chain.bottleneck && chain.versionB && chain.realRuns };
}
export async function testResult(ctx, ownerId) {
  return testResultFrom({ log: await find(ctx, ownerId, 'M4-E', null), versionB: await find(ctx, ownerId, 'M4-A', null), bottleneck: await bottleneck(ctx, ownerId) });
}
