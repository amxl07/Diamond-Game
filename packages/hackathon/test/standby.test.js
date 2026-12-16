// Standby weeks (S1 to S9, D5-1): Missions 3 and 4 only, once per mission, 7 days, asked for with a note; never a
// penalty, never fewer than 3 runs, never a test restart, and no longer resubmission window.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, run, register, versionB, testRules, NOW } from './world.js';
import { doM3, doM4, through, review, pending, state, named, FREEZE } from './journey.js';
import { engineCtx } from '../src/backend.js';
import * as V from '../src/engine/versions.js';
import { COPY } from '../src/config/copy.js';

const NOTE = 'Only one urgent order came in: the plant was shut for two days.';

test('S1 S10 a standby week is for Missions 3, 4, 5, 6, 8 and 9 only, while the mission is being worked on', async () => {
  const fresh = await world({ fresh: true });
  refused(await fresh.as('a')('requestStandby', { missionId: 'M1', note: NOTE }), 'rule', /^S1 A standby week is for Missions 3, 4, 5, 6, 8 and 9, where/);
  refused(await fresh.as('a')('requestStandby', { missionId: 'M3', note: NOTE }), 'rule', /^S1 A standby week is for a mission you are still working on\. Mission 3 is locked/);
  const w = await world(), a = w.as('a');
  refused(await a('requestStandby', { missionId: 'M2', note: NOTE }), 'rule', /^S1/);
  refused(await a('requestStandby', { missionId: 'M9', note: NOTE }), 'rule', /^S1/);
  refused(await a('requestStandby', { missionId: 'M0', note: NOTE }), 'input');
  ok(await a('requestStandby', { missionId: 'M3', note: NOTE }));
  ok(await a('requestStandby', { missionId: 'M4', note: NOTE }));
  refused(await w.as('asha')('requestStandby', { ownerId: 'own_a', missionId: 'M3', note: NOTE }), 'role');
});

test('S2 S3 the owner asks with a note to the coach; it is one extra 7-day period, once per mission', async () => {
  const w = await world(), a = w.as('a');
  refused(await a('requestStandby', { missionId: 'M3' }), 'input', /^S2 Write a short note to your coach/);
  refused(await a('requestStandby', { missionId: 'M3', note: '  ' }), 'input', /^S2/);
  const out = ok(await a('requestStandby', { missionId: 'M3', note: NOTE }));
  assert.deepEqual([out.standby.from, out.standby.until, out.standby.note], ['2026-12-04', '2026-12-10', NOTE]);
  assert.equal(out.notice, COPY.standbyNotPenalty);
  w.tick(10);
  refused(await a('requestStandby', { missionId: 'M3', note: 'Another week, please' }), 'rule', /^S3 You have used the standby week for Mission 3\. It is one extra 7-day period, once per mission\./);
  const m3 = ok(await a('getMission', { missionId: 'M3' }));
  assert.equal(m3.standbyUntil, '2026-12-10');
  assert.equal(m3.state, 'Open', 'dates never close a mission (P1)');
});

test('S4 S7 in Mission 4 the end of the practice window moves out by 7 days; the test does not restart and test_length_days stays', async () => {
  const w = await world(), a = w.as('a');
  await named(a);
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB('Urgent orders wait for the owner') }));
  ok(await a('saveRecord', { recordId: 'M4-D', values: { ...testRules(), test_length_days: 10 } })); // S7: a 10-day test is not a standby week
  const ctx = await engineCtx(w.store, () => NOW, 'u_a');
  await V.pin(ctx, 'own_a', 'T1', ['M4-A', 'M4-D']);
  const out = ok(await a('requestStandby', { missionId: 'M4', note: NOTE }));
  assert.deepEqual(out.practiceWindow, { start: '2026-12-07', lengthDays: 10, end: '2026-12-16', standbyDays: 7, endWithStandby: '2026-12-23' });
  assert.equal(out.standby.until, '2026-12-23');
  const rules = ok(await a('getRecord', { recordId: 'M4-D' }));
  assert.equal(rules.data.test_length_days, 10, 'test_length_days is not edited');
  assert.equal(rules.pinnedBy, 'T1', 'the test does not restart: the pins stay');
  assert.equal(ok(await a('getRecord', { recordId: 'M4-A' })).pinnedBy, 'T1');
  ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-20') }), 'runs go into the same log');
});

test('S5 S8 a standby week never lowers the 3-run minimum: two runs are Too few runs to say, cannot be frozen, and can be submitted', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08')] });
  ok(await a('requestStandby', { missionId: 'M4', note: NOTE }));
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 A freeze needs the result Held: .* at least 3 real runs\. Your log says “Too few runs to say”\./);
  const sub = ok(await a('submitMission', { missionId: 'M4' })).submission; // P11: after a standby week
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  assert.deepEqual(view.checks.find(c => c.name === 'result_matches_log').evidence.find(e => e.ref === 'M4-F.result').values.map(v => v.value), ['Too few runs to say']);
  assert.deepEqual(view.checks.find(c => c.name === 'runs_were_real').evidence.find(e => e.ref === 'M4-F.runs_logged').values.map(v => v.value), [2]);
});

test('S6 the coach sees that a standby week was used, and it is never a penalty', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a);
  ok(await a('requestStandby', { missionId: 'M3', note: NOTE }));
  const sub = ok(await a('submitMission', { missionId: 'M3' })).submission;
  const item = ok(await w.as('asha')('queue')).find(i => i.submissionId === sub.id);
  assert.equal(item.standby, true);
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  assert.deepEqual(view.standby, { note: NOTE, from: '2026-12-04', until: '2026-12-10', notice: 'Standby weeks are there for this.' });
  assert.equal(view.coachRecord, null, 'nothing is marked for it');
  assert.ok(view.checks.every(c => c.answer === null));
  await review(w, 'M3');
  assert.equal(await state(w, 'M4'), 'Open');
});

test('S9 a standby week does not extend the resubmission window', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a);
  ok(await a('submitMission', { missionId: 'M3' }));
  await review(w, 'M3', { status: 'Needs resubmission', checks: { orders_traced: 'fix' }, coachFeedback: 'Order 3 is the same customer as order 1.' });
  ok(await a('requestStandby', { missionId: 'M3', note: 'I need a week to trace a different customer\'s order.' }));
  const home = ok(await a('home')).current;
  assert.equal(home.resubmissionDueOn, '2026-12-11');
  assert.equal(home.standbyUntil, '2026-12-10');
  w.tick(8);
  refused(await a('resubmitMission', { missionId: 'M3' }), 'rule', /^R2 The resubmission window closed on 2026-12-11/);
});

test('R7 S4 in a standby week a resubmission may add runs to the Test Log', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08')] });
  ok(await a('submitMission', { missionId: 'M4', ownerNote: 'Two runs so far.' }));
  await review(w, 'M4', { status: 'Needs resubmission', checks: { runs_were_real: 'fix' }, coachFeedback: 'Two runs are fewer than the minimum of 3.' });
  refused(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-09') }), 'rule', /^R7 .*except in a standby week/);
  ok(await a('requestStandby', { missionId: 'M4', note: 'One more urgent order is due next week.' }));
  ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-09') }));
  ok(await a('freezeWorkflow', { declaration: FREEZE }));
  ok(await a('resubmitMission', { missionId: 'M4' }));
  await review(w, 'M4');
  assert.equal(await state(w, 'M5'), 'Open');
});
