// Calculations: the worksheets' own, with the client's decisions applied, and the values the app derives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { CALC, calcOf, calculate, contradictionResult, distinctPeopleCount, chainRowComplete } from '../src/engine/calcs.js';
import { fixture, M14, B3, B46 } from './fixtures.js';

const TODAY = '2026-12-03';
const result = runs => {
  const v = fixture('B2L5');
  v.test_log = runs.map((r, i) => ({ ...v.test_log[0], run_id: 'R' + (i + 1), ...r }));
  return calculate(WORKSHEETS.B2L5, v, { today: TODAY });
};
const clean = {};

test('Every calculation in the Mission 1 to 4 and Bonus 3 to 6 worksheets has a function', () => {
  for (const id of [...M14, ...B3, ...B46]) for (const c of WORKSHEETS[id].calculations) assert.ok(calcOf(WORKSHEETS[id], c.id), `${id} ${c.id}`);
  assert.notEqual(calcOf(WORKSHEETS.B6L5, 'result'), calcOf(WORKSHEETS.B3L5, 'result'), 'B6L5\'s result is its own, not B3L5\'s');
});

test('DEC-2 three clean runs give Held', () => {
  const r = result([clean, clean, clean]);
  assert.equal(r.result, 'Held');
  assert.equal(r.chain_complete, true);
  assert.equal(r.freeze_timestamp, TODAY);
});

test('DEC-2 one rescue gives Did not hold', () => {
  assert.equal(result([clean, { owner_rescue: 'Yes' }, clean]).result, 'Did not hold');
  for (const k of ['extra_effort', 'workaround_seen', 'bottleneck_reappeared']) assert.equal(result([clean, clean, { [k]: 'Yes' }]).result, 'Did not hold', k);
});

test('DEC-2 a rescue escalated by the stated condition is not a rescue', () => {
  const r = result([clean, { owner_rescue: 'Yes', escalated_by_condition: 'Yes' }, clean]);
  assert.equal(r.owner_rescue_count, 0);
  assert.equal(r.result, 'Held');
});

test('DEC-2 a run not held as designed is not a break on its own', () => {
  const r = result([clean, { held_as_designed: 'No' }, clean]);
  assert.equal(r.not_as_designed_count, 1);
  assert.equal(r.result, 'Held');
});

test('DEC-2 two clean runs give Too few runs to say, and there is no freeze', () => {
  const r = result([clean, clean]);
  assert.equal(r.result, 'Too few runs to say');
  assert.equal(r.chain_complete, false);
  assert.equal(r.freeze_timestamp, null);
});

test('DEC-2 the result waits until every question is answered on every run', () => {
  assert.equal(result([clean, { workaround_seen: '' }, clean]).result, null);
});

test('L11 the freeze date is set only for a Held result, a freeze decision and the declaration', () => {
  assert.equal(result([clean, clean, { owner_rescue: 'Yes' }]).freeze_timestamp, null);
  const v = fixture('B2L5');
  v.freeze_declaration = '';
  assert.equal(calculate(WORKSHEETS.B2L5, v, { today: TODAY }).freeze_timestamp, null);
  v.freeze_declaration = 'This is now my official way of working.'; // DEC-3: typed in the app
  assert.equal(calculate(WORKSHEETS.B2L5, v, { today: TODAY }).freeze_timestamp, TODAY);
});

test('B2L2 the rescue count is the events with the owner pulled in, once every event is answered', () => {
  const v = fixture('B2L2');
  assert.equal(calculate(WORKSHEETS.B2L2, v).owner_rescue_count, 2);
  v.events[4].owner_pulled_in = '';
  assert.equal(calculate(WORKSHEETS.B2L2, v).owner_rescue_count, null);
});

test('B2L3 the bottleneck count: incidents, orders, dates, minimum met and strays', () => {
  const r = calculate(WORKSHEETS.B2L3, fixture('B2L3'));
  assert.deepEqual(r, { incident_count: 4, distinct_orders: 2, incident_dates: '2026-11-15; 2026-11-17; 2026-11-16; 2026-11-18', minimum_met: true, stray_events: 'O3-E2' });
  const one = fixture('B2L3');
  one.pairs = [{ ...one.pairs[0], event_id_b: '' }];
  assert.equal(calculate(WORKSHEETS.B2L3, one).minimum_met, false);
  const none = fixture('B2L3');
  none.bottleneck_group_id = '';
  assert.deepEqual(calculate(WORKSHEETS.B2L3, none), { incident_count: null, distinct_orders: null, incident_dates: null, minimum_met: null, stray_events: 'O3-E2' });
});

test('L5 B1_D2V2 the lock date is set only when Locked and every readiness check passes', () => {
  const v = fixture('B1_D2V2');
  v.lock_status = 'Locked';
  assert.equal(calculate(WORKSHEETS.B1_D2V2, v, { today: TODAY }).lock_timestamp, null); // no declaration yet
  v.locked_declaration = 'I name this Anchor in my own words';
  assert.equal(calculate(WORKSHEETS.B1_D2V2, v, { today: TODAY }).lock_timestamp, TODAY);
  v.issues[0].recurrence_confirmed = 'Not yet';
  assert.equal(calculate(WORKSHEETS.B1_D2V2, v, { today: TODAY }).lock_timestamp, null);
});

test('M2-A the contradiction test: same subject and not both true gives Contradiction', () => {
  assert.equal(contradictionResult({ same_subject: true, both_can_be_true: false }), 'Contradiction');
  assert.equal(contradictionResult({ same_subject: 'Yes', both_can_be_true: 'No' }), 'Contradiction');
  assert.equal(contradictionResult({ same_subject: false, both_can_be_true: false }), 'Not a contradiction');
  assert.equal(contradictionResult({ same_subject: true, both_can_be_true: true }), 'Not a contradiction');
  assert.equal(contradictionResult({ same_subject: true }), null);
});

test('M2-B distinct people are counted from the entries behind an issue', () => {
  const chain = [
    { issue_id: 'SI1', entry_code_a: 'S1-01', entry_code_b: 'S2-03' },
    { issue_id: 'SI1', entry_code_a: 'S1-04', entry_code_b: 'S3-01' },
    { issue_id: 'SI2', entry_code_a: 'S2-02', entry_code_b: 'S3-02' },
  ];
  assert.equal(distinctPeopleCount('SI1', chain, { S1: 'P3', S2: 'P5', S3: 'P8' }), 3);
  assert.equal(distinctPeopleCount('SI1', chain, { S1: 'P3', S2: 'P3', S3: 'P8' }), 2);
});

test('L4 a chain row is complete only when its contradiction is a Contradiction with entries that exist', () => {
  const contradictions = { C1: { same_subject: true, both_can_be_true: false, entry_code_a: 'S1-01', entry_code_b: 'S2-03' },
    C2: { same_subject: false, both_can_be_true: false, entry_code_a: 'S1-02', entry_code_b: 'S2-01' } };
  const ctx = { issueIds: ['SI1'], contradictions, entryCodes: new Set(['S1-01', 'S2-03', 'S1-02', 'S2-01']) };
  assert.equal(chainRowComplete({ issue_id: 'SI1', contradiction_id: 'C1' }, ctx), true);
  assert.equal(chainRowComplete({ issue_id: 'SI1', contradiction_id: 'C2' }, ctx), false);
  assert.equal(chainRowComplete({ issue_id: 'SI2', contradiction_id: 'C1' }, ctx), false);
  assert.equal(chainRowComplete({ issue_id: 'SI1', contradiction_id: 'C1' }, { ...ctx, entryCodes: new Set(['S1-01']) }), false);
});
