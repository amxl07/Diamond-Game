// The scorecard (Deliverable 3): rules S1 to S10, cited as SC-S1 to SC-S10 (standby has its own S1 to S9), every
// stage limit (L14, D3-2), and HK-55: the coach alone enters the six scores, there is no baseline, and owners do not
// see the card for now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { through, doM3, pending, scoreRows, passAll } from './journey.js';
import { stageLimits, STAGES } from '../src/engine/scorecard.js';
import { SETTINGS } from '../src/config/settings.js';

const score = (c, rows, stage = 'checkpoint_1', ownerId = 'own_a') => c('scoreScorecard', { ownerId, stage, rows });
const card = async (c, stage = 'checkpoint_1', ownerId = 'own_a') => ok(await c('getScorecard', { stage, ownerId }));

test('SC-S1 SC-S2 six rows, P1 to P6, each scored by the coach as a whole number from 0 to 5', async () => {
  const w = await world(), asha = w.as('asha');
  const blank = await card(asha);
  assert.deepEqual(blank.rows.map(r => r.parameter), ['P1 Anchor quality and evidence', 'P2 MVW quality and test', 'P3 Authority architecture',
    'P4 Profit visibility evidence', 'P5 Performance review and action closure', 'P6 Growth gate and rollback logic']);
  assert.deepEqual([blank.status, blank.total], ['Draft', null]);
  for (const bad of [6, -1, 2.5, 'three']) refused(await score(asha, [{ parameter: 'P1', agreed_score: bad }]), 'input', /^SC-S2 P1 Anchor quality and evidence, Score: A whole number from 0 to 5\./);
  refused(await score(asha, [{ parameter: 'P7', agreed_score: 1 }]), 'input', /^SC-S1 /);
  const five = ok(await score(asha, scoreRows([1, 1, 0, 1, 0])));
  assert.deepEqual([five.status, five.rows.map(r => r.agreed_score)], ['Draft', [1, 1, 0, 1, 0, null]]);
});

test('SC-S3 SC-S9 three stages, Checkpoints 1, 2 and 3, in order; no baseline (HK-55)', async () => {
  assert.deepEqual(STAGES, ['checkpoint_1', 'checkpoint_2', 'checkpoint_3']);
  const w = await world(), asha = w.as('asha');
  refused(await score(asha, [], 'baseline'), 'input', /^SC-S3 Stage: checkpoint_1, checkpoint_2, checkpoint_3/);
  refused(await asha('getScorecard', { ownerId: 'own_a', stage: 'baseline' }), 'input', /^SC-S3 /);
  refused(await score(asha, [], 'checkpoint_2'), 'rule', /^SC-S3 Agree the Checkpoint 1 scorecard first/);
  ok(await score(asha, scoreRows([1, 1, 0, 1, 0, 0])));
  assert.equal((await w.store.find('hk_scorecards', { ownerId: 'own_a', stage: 'checkpoint_1' })).length, 1);
  refused(await score(asha, [], 'checkpoint_2'), 'rule', /^Checkpoint 2 is part of Mission 6, which is not in the app yet/);
});

test('HK-55 Checkpoint 1 can be scored once the owner reaches Mission 3', async () => {
  const w = await world({ fresh: true }), asha = w.as('asha');
  refused(await score(asha, scoreRows([1, 1, 0, 1, 0, 0])), 'rule', /^Checkpoint 1 is scored in Mission 3\. The owner has not reached it yet\./);
  await through(w, 'M2');
  ok(await score(asha, scoreRows([1, 1, 0, 1, 0, 0])));
});

test('SC-S5 HK-55 only the owner\'s coach scores; the owner neither writes nor sees the card while scorecard.ownerSees is off', async () => {
  const w = await world(), a = w.as('a'), asha = w.as('asha');
  refused(await w.as('ben')('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P1', agreed_score: 2 }] }), 'assign');
  refused(await w.as('admin')('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [] }), 'role');
  refused(await a('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [] }), 'role');
  refused(await w.as('b')('getScorecard', { ownerId: 'own_a', stage: 'checkpoint_1' }), 'rule', /^HK-55 /);
  for (const fn of ['saveScorecard', 'submitScorecard']) refused(await a(fn, { stage: 'checkpoint_1', rows: [] }), 'nofn');
  refused(await score(asha, [{ parameter: 'P1', self_score: 3 }]), 'input', /^HK-55 The scorecard takes a score and a written reason/);
  refused(await score(asha, [{ parameter: 'P1', coach_score: 3 }]), 'input', /^HK-55 /);
  const scored = ok(await score(asha, [{ parameter: 'P1', agreed_score: 2, coach_reason: 'The Anchor is locked; the chain is complete' }]));
  assert.deepEqual([scored.rows[0].agreed_score, scored.rows[0].coach_reason, scored.status], [2, 'The Anchor is locked; the chain is complete', 'Draft']);
  refused(await a('getScorecard', { stage: 'checkpoint_1' }), 'rule', /^HK-55 Your coach keeps the scorecard\. It is not shown to owners for now\./);
  const before = SETTINGS['scorecard.ownerSees'].value;
  try {
    SETTINGS['scorecard.ownerSees'].value = true;
    assert.equal(ok(await a('getScorecard', { stage: 'checkpoint_1' })).rows[0].agreed_score, 2, 'switched on, the owner reads the coach\'s scores');
  } finally { SETTINGS['scorecard.ownerSees'].value = before; }
});

test('SC-S4 earlier checkpoints\' scores are shown, never written', async () => {
  const w = await world(), asha = w.as('asha');
  refused(await score(asha, [{ parameter: 'P1', prior_cp1_score: 3 }]), 'rule', /^SC-S4 Checkpoint 1 score: earlier scores are shown here and cannot be changed/);
  const cp1 = await card(asha);
  assert.ok(cp1.rows.every(r => !('prior_cp1_score' in r)), 'Checkpoint 1 has nothing before it');
});

test('SC-S6 SC-S7 a total out of 30 is blank until all six are scored; then the card is Agreed and read-only (L14)', async () => {
  const w = await world(), asha = w.as('asha');
  const half = ok(await score(asha, scoreRows([1, 2, 0])));
  assert.deepEqual([half.status, half.total], ['Draft', null]);
  const all = ok(await score(asha, scoreRows([1, 2, 0, 1, 0, 1]).slice(3)));
  assert.deepEqual([all.status, all.total], ['Agreed', 5]);
  refused(await score(asha, [{ parameter: 'P1', agreed_score: 1 }]), 'rule', /^L14 The Checkpoint 1 scorecard is agreed\. It is read-only now\./);
  assert.equal((await w.store.one('hk_scorecards', { ownerId: 'own_a', stage: 'checkpoint_1' })).history.length, 1, 'the earlier rows are kept');
});

test('SC-S10 HK-55 Mission 3 is submitted without a scorecard; the coach scores all six before “scorecard confirmed” can pass', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), asha = w.as('asha');
  await through(w, 'M2');
  await doM3(w, a);
  ok(await a('submitMission', { missionId: 'M3' }));
  const submissionId = await pending(w, 'M3');
  refused(await asha('saveCoachRecord', { submissionId, checks: { scorecard_confirmed: 'pass' } }), 'rule', /^SC-S10 Score all six parameters on the Checkpoint 1 scorecard/);
  ok(await asha('saveCoachRecord', { submissionId, checks: { scorecard_confirmed: 'fix' } }), 'a fix needs no agreement');
  const review = ok(await asha('reviewView', { submissionId }));
  const evidence = review.checks.find(c => c.name === 'scorecard_confirmed').evidence.map(e => e.ref);
  assert.ok(!evidence.some(r => ['SCORECARD.self_score', 'SCORECARD.evidence_links', 'SCORECARD.coach_score'].includes(r)), 'only the coach\'s fields are evidence');
  ok(await score(asha, scoreRows([2, 2, 1, 1, 0, 0])));
  ok(await asha('saveCoachRecord', { submissionId, checks: { ...passAll('M3') }, status: 'Confirmed' }));
});

test('L14 Checkpoint 1 refuses P2 above 2; Checkpoint 2 refuses P4 above 2; Checkpoint 3 refuses any 5, and a 4 needs a coach reason (D3-2)', async () => {
  const w = await world(), asha = w.as('asha');
  refused(await score(asha, [{ parameter: 'P2', agreed_score: 3 }]), 'rule', /^L14 Checkpoint 1: P2 MVW quality and test, score 3\. P2 is 2 at most/);
  ok(await score(asha, [{ parameter: 'P3', agreed_score: 4 }]), 'P3 to P6 have no limit at Checkpoint 1');
  const rows = (code, v, extra = {}) => [{ code, agreed_score: v, ...extra }];
  assert.equal(stageLimits('checkpoint_2', rows('P4', 3)).length, 1);
  assert.equal(stageLimits('checkpoint_2', rows('P4', 2)).length, 0);
  assert.equal(stageLimits('checkpoint_2', rows('P5', 3)).length, 0, 'no baseline to stay at');
  assert.match(stageLimits('checkpoint_3', rows('P2', 5))[0].message, /A 5 is blocked: the score is capped at 4/);
  assert.match(stageLimits('checkpoint_3', rows('P2', 4))[0].message, /a 4 needs a written coach reason/);
  assert.equal(stageLimits('checkpoint_3', rows('P2', 4, { coach_reason: 'Held across two cycles' })).length, 0);
});

test('F1 the coach\'s reason is flagged for money and staff names, never refused', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: [{ function: 'Dispatch', step_in_chain: 'Delivery', what_they_touch: 'Order book', name_private: 'Suresh Kumar' }] } }));
  const out = ok(await score(w.as('asha'), [{ parameter: 'P1', agreed_score: 1, coach_reason: 'Suresh logs the ₹ 2 lakh orders' }]));
  assert.deepEqual(out.flagsOpen.map(f => [f.code, f.field, f.key]).sort(), [['P1', 'coach_reason', 'money_figure'], ['P1', 'coach_reason', 'private_name']]);
});

test('HK-55 a card saved before the change keeps its rows; the coach sees and scores only the coach\'s fields', async () => {
  const w = await world(), asha = w.as('asha');
  const old = r => ({ code: r, parameter: r, self_score: 3, evidence_links: [], next_improvement: 'x', coach_score: null, agreed_score: null, coach_reason: null });
  await w.store.insert('hk_scorecards', { ownerId: 'own_a', cohortId: 'coh_1', stage: 'baseline', status: 'Submitted', rows: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map(old), history: [], flagsOpen: [] });
  await w.store.insert('hk_scorecards', { ownerId: 'own_a', cohortId: 'coh_1', stage: 'checkpoint_1', missionId: 'M3', status: 'Submitted', owner_only_fires_this_week: 3,
    rows: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map(old), history: [], flagsOpen: [] });
  const c = await card(asha);
  assert.deepEqual([c.status, Object.keys(c.rows[0]).sort()], ['Draft', ['agreed_score', 'coach_reason', 'code', 'parameter']]);
  assert.ok(!('owner_only_fires_this_week' in c));
  const agreed = ok(await score(asha, scoreRows([1, 1, 1, 1, 0, 0])));
  assert.equal(agreed.status, 'Agreed');
  const kept = await w.store.one('hk_scorecards', { ownerId: 'own_a', stage: 'checkpoint_1' });
  assert.deepEqual([kept.rows[0].self_score, kept.owner_only_fires_this_week], [3, 3], 'nothing is deleted');
  assert.deepEqual(ok(await asha('ownerFile', { ownerId: 'own_a' })).scorecards.map(s => [s.stage, s.status]), [['checkpoint_1', 'Agreed']], 'the baseline is not listed');
});
