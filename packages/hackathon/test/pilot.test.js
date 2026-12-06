// The pilot's measures for the admin (Phase 6b): counts, dates and states, no owner content (D5-4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { doM1, doM2, doM3, review, DECLARE } from './journey.js';

test('D5-4 the admin\'s pilot measures: missions confirmed, review days, resubmission rates per check, standby and extra attempts, flags, score movement, check-ins and emails', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), admin = w.as('admin');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice.' });
  ok(await a('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 3, overridesThisWeek: 1, slotDaysKept: 4 }));
  ok(await w.as('b')('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 5, overridesThisWeek: 3, slotDaysKept: 2 }));
  w.tick(2);
  ok(await a('resubmitMission', { missionId: 'M1' }));
  w.tick(1); // reviewed a day later
  await review(w, 'M1');
  ok(await a('saveCheckin', { weekStart: '2026-12-07', firesThisWeek: 1, overridesThisWeek: 0, slotDaysKept: 6 }));
  await doM2(a); ok(await a('submitMission', { missionId: 'M2' })); await review(w, 'M2');
  ok(await a('lockAnchor', { declaration: DECLARE }));
  await doM3(w, a); ok(await a('submitMission', { missionId: 'M3' })); await review(w, 'M3');
  ok(await a('requestStandby', { missionId: 'M4', note: 'The plant was shut for a week.' }));

  refused(await w.as('asha')('pilotMeasures'), 'role');
  refused(await admin('pilotMeasures', { cohortId: 'nope' }), 'input');
  const p = ok(await admin('pilotMeasures', { cohortId: 'coh_1' }));
  assert.deepEqual(p.confirmed.map(o => [o.ownerId, o.confirmed]), [['own_a', 3], ['own_b', 0]]);
  assert.deepEqual(p.review, { decided: 4, medianDays: 0, waiting: 0 });
  const m1 = p.reviews.find(r => r.missionId === 'M1');
  assert.deepEqual([m1.reviews, m1.needsResubmission, m1.rate], [2, 1, 50]);
  assert.deepEqual(m1.checks.find(c => c.name === 'rules_kept'), { name: 'rules_kept', label: m1.checks.find(c => c.name === 'rules_kept').label, fix: 0, flag: 1, rate: 50 });
  assert.deepEqual([p.standby, p.extraAttempts], [{ used: 1, byMission: [{ missionId: 'M4', count: 1 }] }, { granted: 0, byMission: [] }]);
  assert.ok(p.flags.length && p.flags.every(f => f.submitted >= 1 && f.perRecord === Math.round((10 * f.flags) / f.submitted) / 10));
  assert.deepEqual(p.movement, [{ ownerId: 'own_a', business: 'Lakshmi Packaging (illustrative)', baseline: 4, checkpoint1: 6, agreed: true, change: 2 }]);
  assert.equal(p.movementMedian, 2);
  assert.deepEqual(p.checkins, [
    { weekStart: '2026-11-30', checkins: 2, fires: 8, overrides: 4, firesEach: 4, overridesEach: 2 },
    { weekStart: '2026-12-07', checkins: 1, fires: 1, overrides: 0, firesEach: 1, overridesEach: 0 }]);
  assert.deepEqual([p.emails.sent, p.emails.failed, p.emails.since], [0, 0, '2026-12-01']);
  assert.ok(p.emails.held >= 4, 'no key in the tests: every email is held');
  const text = JSON.stringify(p);
  for (const word of ['Suresh Kumar', 'Urgent orders', 'Scan 2 asks', 'plant was shut']) assert.ok(!text.includes(word), word);
});
