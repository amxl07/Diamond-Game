// Mission 1 to 4 record logic the app works out and writes onto the records (M2-A, M2-B, M2-C, M3-E, M3-F, M4-F), and
// the Mission 4 test: its start gate (P10), pinning on the first run (L9), restarts, the result (DEC-2) and what
// follows it (L11, L13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, run } from './world.js';
import { doM2, doM3, doM4, through, contradiction, event, FREEZE } from './journey.js';

const rec = async (a, recordId, instance) => ok(await a('getRecord', { recordId, ...(instance ? { instance } : {}) }));
const rows = (r, t) => r.rows[t].filter(x => !x.withdrawn).map(x => x.data);
const pick = (d, keys) => Object.fromEntries(keys.map(k => [k, d[k] ?? null]));

test('P5 HK-9 each contradiction carries its test result and the person and seat behind each entry, kept up to date', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a);
  const log = await rec(a, 'M2-A');
  assert.deepEqual(pick(rows(log, 'contradictions')[0], ['contradiction_id', 'test_result', 'person_ref_a', 'seat_a', 'person_ref_b', 'seat_b']), {
    contradiction_id: 'C1', test_result: 'Contradiction', person_ref_a: 'P3', seat_a: 'Prepares the approval paperwork', person_ref_b: 'P4', seat_b: 'Prepares the delivery paperwork' });
  const two = ok(await a('addRow', { recordId: 'M2-A', table: 'contradictions', values: { ...contradiction('S1-03', 'S2-01'), same_subject: 'No' } }));
  assert.equal(two.row.data.test_result, 'Not a contradiction');
  const typed = ok(await a('editRow', { recordId: 'M2-A', table: 'contradictions', rowId: two.row.rowId, values: { test_result: 'Contradiction', person_ref_a: 'P1' } }));
  assert.deepEqual([typed.row.data.test_result, typed.row.data.person_ref_a], ['Not a contradiction', 'P3'], 'worked out, never typed');
  // The register is Mission 1's: a later change to a seat's function reaches the log.
  const reg = (await rec(a, 'M1-C')).rows.register;
  ok(await a('editRow', { recordId: 'M1-C', table: 'register', rowId: reg[2].rowId, values: { function: 'Approves quotations' } }));
  assert.equal(rows(await rec(a, 'M2-A'), 'contradictions')[0].seat_a, 'Approves quotations');
});

test('L4 each chain link carries its contradiction\'s entries and scans and whether it is complete; issues count their people', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a);
  assert.deepEqual(pick(rows(await rec(a, 'M2-C'), 'chain')[0], ['chain_id', 'entry_code_a', 'entry_code_b', 'scan_id_a', 'scan_id_b', 'chain_complete']),
    { chain_id: 'CH1', entry_code_a: 'S1-01', entry_code_b: 'S2-02', scan_id_a: 'S1', scan_id_b: 'S2', chain_complete: true });
  assert.equal(rows(await rec(a, 'M2-B'), 'issues')[0].distinct_people_count, 2, 'S1 is P3 and S2 is P4');
  ok(await a('saveRecord', { recordId: 'M2-C', values: { chain: [{ issue_id: 'SI1', contradiction_id: 'C2' }] } }));
  assert.equal(rows(await rec(a, 'M2-B'), 'issues')[0].distinct_people_count, 3, 'C2 adds S3, P5');
  // An issue withdrawn from M2-B leaves its links incomplete, and the Anchor cannot rest on them.
  ok(await a('withdrawRow', { recordId: 'M2-B', table: 'issues', rowId: 'r1', reason: 'Two issues were the same one' }));
  assert.deepEqual(rows(await rec(a, 'M2-C'), 'chain').map(r => r.chain_complete), [false, false]);
  const r = refused(await a('submitMission', { missionId: 'M2' }), 'rule', /L4/);
  assert.ok(r.details.gaps.some(g => g.rule === 'L4' && g.recordId === 'M2-C'));
});

test('P10 the Bottleneck Note carries its incidents, orders, dates and minimum; M3-E lists the strays; both follow the events', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a);
  assert.deepEqual(pick((await rec(a, 'M3-F')).data, ['status', 'incident_count', 'distinct_orders', 'dates', 'minimum_met', 'owner_rescue_count']),
    { status: 'Named', incident_count: 2, distinct_orders: 2, dates: '2026-12-02; 2026-12-04', minimum_met: true, owner_rescue_count: 5 });
  assert.deepEqual((await rec(a, 'M3-E')).data.stray, ['O1-E2', 'O2-E2', 'O3-E1'], 'a stray is not a failure');
  ok(await a('addRow', { recordId: 'M3-D', instance: 3, table: 'events', values: event(5, { owner_pulled_in: 'No' }) }));
  assert.deepEqual((await rec(a, 'M3-E')).data.stray, ['O1-E2', 'O2-E2', 'O3-E1', 'O3-E2']);
  assert.equal((await rec(a, 'M3-F')).data.owner_rescue_count, 5, 'the new event had no rescue');
  ok(await a('addRow', { recordId: 'M3-E', table: 'pairs', values: { event_id_a: 'O2-E2', event_id_b: 'O3-E1', same_weakness: 'Yes', reason: 'Both waited for the date', group_id: 'G1' } }));
  assert.deepEqual(pick((await rec(a, 'M3-F')).data, ['incident_count', 'distinct_orders']), { incident_count: 4, distinct_orders: 3 });
  ok(await a('saveRecord', { recordId: 'M3-F', values: { incident_count: 9 } }));
  assert.equal((await rec(a, 'M3-F')).data.incident_count, 4, 'never typed');
});

test('DEC-2 the result and the four counts are written on M4-F: an escalated rescue and a run not held as designed are not breaks', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08', { owner_rescue: 'Yes', rescue_note: 'Called as agreed', escalated_by_condition: 'Yes' }), run('2026-12-09', { held_as_designed: 'No' })] });
  const counts = ['runs_logged', 'owner_rescue_count', 'extra_effort_count', 'workaround_count', 'bottleneck_reappeared_count', 'result'];
  assert.deepEqual(pick((await rec(a, 'M4-F')).data, counts), { runs_logged: 3, owner_rescue_count: 0, extra_effort_count: 0, workaround_count: 0, bottleneck_reappeared_count: 0, result: 'Held' });
  ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-10', { extra_effort: 'Yes', extra_effort_note: 'The desk stayed late' }) }));
  assert.deepEqual(pick((await rec(a, 'M4-F')).data, counts), { runs_logged: 4, owner_rescue_count: 0, extra_effort_count: 1, workaround_count: 0, bottleneck_reappeared_count: 0, result: 'Did not hold' });
});

test('P10 L9 the first run starts test T1 and pins Version B, Five Questions, Handover Checks and Test Rules', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [] });
  for (const id of ['M4-A', 'M4-B', 'M4-C', 'M4-D']) assert.equal((await rec(a, id)).pinnedBy, null, 'nothing is pinned before a run');
  ok(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch desk, day shift' } }), 'edits are free before the test starts');
  const first = ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-07') }));
  assert.equal(first.row.testId, 'T1');
  for (const id of ['M4-A', 'M4-B', 'M4-C', 'M4-D']) assert.equal((await rec(a, id)).pinnedBy, 'T1', id);
  const second = ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-08') }));
  assert.equal(second.row.testId, 'T1', 'later runs join the running test');
  refused(await a('saveRecord', { recordId: 'M4-D', values: { test_length_days: 10 } }), 'rule', /^L9 Your test is running on this version/);
});

test('L9 DEC-2 a restart ends the test: earlier runs stay against T1, the next run starts T2, and only T2\'s runs count', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a);
  assert.equal((await rec(a, 'M4-F')).data.result, 'Held');
  const changed = ok(await a('saveRecord', { recordId: 'M4-C', values: { handover_checks: [{ rowId: 'r1', escalates_when: 'The 1 pm cut-off has passed' }] }, confirmRestart: true }));
  assert.equal(changed.restartsTest, 'T1');
  for (const id of ['M4-A', 'M4-B', 'M4-C', 'M4-D']) assert.equal((await rec(a, id)).pinnedBy, null, 'the whole test restarts');
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 L9 Your workflow changed after test T1, so the test restarted\. Log runs on the new version first\./);
  const next = ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-14') }));
  assert.equal(next.row.testId, 'T2');
  assert.deepEqual(next.record.rows.test_log.map(r => r.testId), ['T1', 'T1', 'T1', 'T2'], 'earlier runs stay on the log');
  assert.equal((await rec(a, 'M4-C')).pinnedBy, 'T2');
  assert.deepEqual(pick((await rec(a, 'M4-F')).data, ['runs_logged', 'result']), { runs_logged: 1, result: 'Too few runs to say' });
  const versions = ok(await a('listVersions', { recordId: 'M4-C' }));
  assert.deepEqual(versions.map(v => [v.versionNo, v.pinnedBy]), [[1, 'T1'], [2, 'T2']]);
});

test('L13 once the test reads Did not hold, a revised Version B asks for no restart, and a retest is a new test', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08', { owner_rescue: 'Yes', rescue_note: 'I set the date myself' }), run('2026-12-09')] });
  const revised = ok(await a('saveRecord', { recordId: 'M4-A', values: { line2_smallest_change: 'A 2 pm cut-off, posted at the desk' } }));
  assert.equal(revised.restartsTest, undefined);
  assert.deepEqual([revised.versionNo, revised.pinnedBy], [2, null], 'the revised version is not tested yet');
  assert.equal((await rec(a, 'M4-F')).data.result, 'Did not hold', 'the result stays the tested version\'s');
  ok(await a('saveRecord', { recordId: 'M4-G', values: { what_broke: 'The cut-off was not known', where_owner_stepped_in: 'Run R2', what_i_would_change: 'Post the cut-off', revised_version_no: 2 } }));
  const retest = ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-15') }));
  assert.equal(retest.row.testId, 'T2');
  assert.equal((await rec(a, 'M4-A')).pinnedBy, 'T2');
});

test('L11 a freeze takes the result Held, a complete chain and the typed declaration; the Freeze Record shows it', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08')] });
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 A freeze needs the result Held.*Too few runs to say/);
  ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-09') }));
  const g = ok(await a('freezeWorkflow', { declaration: FREEZE }));
  assert.deepEqual(pick(g.data, ['status', 'chain_complete', 'frozen_version_no', 'freeze_declaration']), { status: 'Frozen', chain_complete: true, frozen_version_no: 1, freeze_declaration: FREEZE });
});
