// The reusable scorecard (Deliverable 3): rules S1 to S10, cited as SC-S1 to SC-S10 (standby has its own S1 to S9),
// and every stage limit (L14, D3-2, D3-3, D3-4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { through, doM2, doM3, review, pending, baseline, scoreRows, passAll } from './journey.js';
import { baselineProfileFile } from '../src/seed/demo-cohort.js';
import { stageLimits, STAGES } from '../src/engine/scorecard.js';

const save = (a, stage, extra) => a('saveScorecard', { stage, ...extra });
const card = async (a, stage, ownerId) => ok(await a('getScorecard', { stage, ...(ownerId ? { ownerId } : {}) }));
const CP1 = { owner_only_fires_this_week: 3, owner_overrides_this_week: 1 };
const cp1Rows = (scores, extra = {}) => scoreRows(scores, { next_improvement: 'Log every rescue on the day', ...extra });

test('SC-S1 SC-S2 six rows, P1 to P6, each scored as a whole number from 0 to 5', async () => {
  const w = await world(), a = w.as('a');
  const blank = await card(a, 'baseline');
  assert.deepEqual(blank.rows.map(r => r.parameter), ['P1 Anchor quality and evidence', 'P2 MVW quality and test', 'P3 Authority architecture',
    'P4 Profit visibility evidence', 'P5 Performance review and action closure', 'P6 Growth gate and rollback logic']);
  for (const bad of [6, -1, 2.5, 'three']) refused(await save(a, 'baseline', { rows: [{ parameter: 'P1', self_score: bad }] }), 'input', /^SC-S2 P1 Anchor quality and evidence, My score: A whole number from 0 to 5\./);
  refused(await save(a, 'baseline', { rows: [{ parameter: 'P7', self_score: 1 }] }), 'input', /^SC-S1 /);
  ok(await save(a, 'baseline', { rows: scoreRows([1, 1, 0, 1, 0]) }));
  const r = refused(await a('submitScorecard', { stage: 'baseline' }), 'rule', /^SC-S1 Your baseline scorecard is not ready to submit\. P6 Growth gate and rollback logic: give your score\./);
  assert.deepEqual(r.details.gaps.map(g => g.code), ['P6']);
});

test('SC-S3 one scorecard per owner per stage, in order: baseline, then Checkpoints 1, 2 and 3', async () => {
  const w = await world(), a = w.as('a');
  refused(await save(a, 'day_90', { rows: [] }), 'input', /^SC-S3 Stage: baseline, checkpoint_1, checkpoint_2, checkpoint_3/);
  refused(await save(a, 'checkpoint_1', { rows: cp1Rows([1, 1, 0, 1, 0, 0]) }), 'rule', /^SC-S3 Submit your baseline scorecard first/);
  await baseline(a);
  ok(await save(a, 'checkpoint_1', { ...CP1, rows: cp1Rows([1, 1, 0, 1, 0, 0]) }));
  ok(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', self_score: 2 }] }));
  assert.equal((await w.store.find('hk_scorecards', { ownerId: 'own_a', stage: 'checkpoint_1' })).length, 1);
  refused(await save(a, 'checkpoint_2', { rows: [] }), 'rule', /^SC-S3 Submit your Checkpoint 1 scorecard first/);
  ok(await a('submitScorecard', { stage: 'checkpoint_1' }));
  refused(await save(a, 'checkpoint_2', { rows: [] }), 'rule', /^Checkpoint 2 is part of Mission 6, which is not in the app yet/);
});

test('SC-S9 there are four stages only: the baseline and Checkpoints 1, 2 and 3 (the last is the final scorecard)', () => {
  assert.deepEqual(STAGES, ['baseline', 'checkpoint_1', 'checkpoint_2', 'checkpoint_3']);
});

test('SC-S4 L14 earlier scores show on a later scorecard and cannot be changed; a submitted baseline is read-only', async () => {
  const w = await world(), a = w.as('a');
  await baseline(a, [1, 2, 0, 1, 0, 0]);
  refused(await save(a, 'baseline', { rows: [{ parameter: 'P1', self_score: 2 }] }), 'rule', /^L14 Your baseline scorecard was submitted\. It is read-only now\./);
  const cp1 = await card(a, 'checkpoint_1');
  assert.deepEqual(cp1.rows.map(r => r.prior_baseline_score), [1, 2, 0, 1, 0, 0]);
  assert.ok(cp1.rows.every(r => !('prior_cp1_score' in r)), 'Checkpoint 1 shows the baseline only');
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', prior_baseline_score: 3 }] }), 'rule', /^SC-S4 Baseline score: earlier scores are shown here and cannot be changed/);
});

test('SC-S5 the coach writes coach_score, agreed_score and coach_reason; the owner writes the self score', async () => {
  const w = await world(), a = w.as('a'), asha = w.as('asha');
  await baseline(a);
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', agreed_score: 2 }] }), 'rule', /^SC-S5 Agreed score is written by your coach/);
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', coach_reason: 'x' }] }), 'rule', /^SC-S5 /);
  ok(await save(a, 'checkpoint_1', { ...CP1, rows: cp1Rows([2, 1, 0, 1, 0, 0]) }));
  refused(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P1', agreed_score: 2 }] }), 'rule', /has not submitted the Checkpoint 1 scorecard yet/);
  ok(await a('submitScorecard', { stage: 'checkpoint_1' }));
  refused(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P1', self_score: 3 }] }), 'rule', /^SC-S5 My score is the owner's own/);
  refused(await w.as('ben')('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P1', agreed_score: 2 }] }), 'assign');
  refused(await w.as('admin')('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [] }), 'role');
  refused(await a('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [] }), 'role');
  refused(await w.as('b')('getScorecard', { ownerId: 'own_a', stage: 'checkpoint_1' }), 'assign', null, 'V1');
  const scored = ok(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P1', coach_score: 1, agreed_score: 2, coach_reason: 'The Anchor is locked; the chain is complete' }] }));
  assert.deepEqual([scored.rows[0].coach_score, scored.rows[0].agreed_score, scored.status], [1, 2, 'Submitted']);
});

test('SC-S6 a total out of 30 is blank until all six rows have a value', async () => {
  const w = await world(), a = w.as('a');
  assert.equal((ok(await save(a, 'baseline', { rows: scoreRows([1, 2, 0, 1, 0]) }))).total_self, null);
  const six = ok(await save(a, 'baseline', { rows: [{ parameter: 'P6', self_score: 1 }] }));
  assert.deepEqual([six.total_self, six.total_coach, six.total_agreed], [5, null, null]);
});

test('SC-S7 SC-S10 the coach agrees all six scores, the card is Agreed and read-only, and only then can “scorecard confirmed” pass', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), asha = w.as('asha');
  await through(w, 'M2');
  await doM3(w, a);
  ok(await a('submitMission', { missionId: 'M3' }));
  const submissionId = await pending(w, 'M3');
  refused(await asha('saveCoachRecord', { submissionId, checks: { scorecard_confirmed: 'pass' } }), 'rule', /^SC-S10 Set all six agreed scores on the Checkpoint 1 scorecard/);
  ok(await asha('saveCoachRecord', { submissionId, checks: { scorecard_confirmed: 'fix' } }), 'a fix needs no agreement');
  const cp1 = await card(asha, 'checkpoint_1', 'own_a');
  const half = ok(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: cp1.rows.slice(0, 3).map(r => ({ parameter: r.code, coach_score: r.self_score, agreed_score: r.self_score })) }));
  assert.deepEqual([half.status, half.total_agreed], ['Submitted', null]);
  const all = ok(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: cp1.rows.slice(3).map(r => ({ parameter: r.code, coach_score: r.self_score, agreed_score: r.self_score })) }));
  assert.deepEqual([all.status, all.total_agreed, all.total_coach, all.total_self], ['Agreed', 6, 6, 6]);
  refused(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P1', agreed_score: 1 }] }), 'rule', /^L14 The Checkpoint 1 scorecard is agreed/);
  ok(await asha('saveCoachRecord', { submissionId, checks: { ...passAll('M3') }, status: 'Confirmed' }));
});

test('SC-S8 baseline counts come from Day 1; later stages enter this week\'s counts, with Day 1\'s beside them', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('importDay1', { file: baselineProfileFile() }));
  const base = await card(a, 'baseline');
  assert.deepEqual([base.owner_only_fires_this_week, base.owner_overrides_this_week, base.day1_fires, base.day1_overrides], [9, 6, 9, 6]);
  refused(await save(a, 'baseline', { owner_only_fires_this_week: 2 }), 'input', /^SC-S8 At baseline, owner-only fires this week comes from your Day 1 Baseline Profile/);
  await baseline(a);
  assert.equal((await w.store.one('hk_scorecards', { ownerId: 'own_a', stage: 'baseline' })).owner_only_fires_this_week, 9, 'kept on the card when submitted');
  ok(await save(a, 'checkpoint_1', { rows: cp1Rows([1, 1, 1, 1, 0, 0]) }));
  const r = refused(await a('submitScorecard', { stage: 'checkpoint_1' }), 'rule', /^P14 /);
  assert.deepEqual(r.details.gaps.map(g => g.field), ['owner_only_fires_this_week', 'owner_overrides_this_week']);
  refused(await save(a, 'checkpoint_1', { owner_only_fires_this_week: -1 }), 'input', /Owner-only fires this week/);
  const cp1 = ok(await save(a, 'checkpoint_1', CP1));
  assert.deepEqual([cp1.owner_only_fires_this_week, cp1.day1_fires, cp1.day1_overrides], [3, 9, 6]);
});

test('L14 D3-4 Checkpoint 1 blocks P2 above 2, for the owner and the agreed score, and warns when P3 to P6 rise above baseline', async () => {
  const w = await world(), a = w.as('a');
  await baseline(a, [1, 1, 0, 1, 0, 0]);
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P2', self_score: 3 }] }), 'rule', /^L14 Checkpoint 1: P2 MVW quality and test, my score 3\. P2 is 2 at most/);
  const warned = ok(await save(a, 'checkpoint_1', { ...CP1, rows: cp1Rows([1, 2, 2, 1, 0, 0]) }));
  assert.deepEqual(warned.flagsOpen.map(f => [f.rule, f.code, f.message]), [['L14', 'P3', 'Checkpoint 1: P3 Authority architecture, my score 2, is above your baseline of 0. Not done yet: it may stay at baseline.']]);
  ok(await a('submitScorecard', { stage: 'checkpoint_1' }), 'a warning never blocks');
  refused(await w.as('asha')('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P2', agreed_score: 3 }] }), 'rule', /^L14 Checkpoint 1: P2 MVW quality and test, agreed score 3/);
});

test('L14 at checkpoints a self score of 3 or more needs an evidence link, to one of the records allowed for its parameter', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a, { card: false });
  await baseline(a);
  ok(await save(a, 'checkpoint_1', { ...CP1, rows: cp1Rows([3, 2, 1, 1, 0, 0]) }));
  const r = refused(await a('submitScorecard', { stage: 'checkpoint_1' }), 'rule', /^L14 .*P1 Anchor quality and evidence: a self score of 3 or more needs at least one evidence link/);
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.code]), [['L14', 'P1']]);
  const flow = (await w.store.one('hk_records', { ownerId: 'own_a', recordId: 'M3-A' })).id, anchor = (await w.store.one('hk_records', { ownerId: 'own_a', recordId: 'M2-F' })).id;
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', evidence_links: [flow] }] }), 'input', /^P1 Anchor quality and evidence, Records that prove it: link one of your Pain Scan Entries, Contradiction Log, Evidence Chain, Anchor Draft and Lock/);
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', evidence_links: ['hk_nothing'] }] }), 'input');
  const theirs = (await w.store.insert('hk_records', { ownerId: 'own_b', recordId: 'M2-F', instance: null, data: {}, rows: {} })).id;
  refused(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', evidence_links: [theirs] }] }), 'input', /link one of your/);
  const linked = ok(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', evidence_links: [anchor] }] }));
  assert.deepEqual(linked.rows[0].evidence.map(e => e.title), ['Anchor Draft and Lock']);
  ok(await a('submitScorecard', { stage: 'checkpoint_1' }));
  ok(await a('submitMission', { missionId: 'M3' }));
});

test('L14 D3-3 the baseline is the owner\'s alone: a 3 with no evidence link only warns, and the coach cannot score it', async () => {
  const w = await world(), a = w.as('a');
  const out = ok(await save(a, 'baseline', { rows: scoreRows([3, 1, 0, 1, 0, 0]) }));
  assert.deepEqual(out.flagsOpen.map(f => [f.code, f.field]), [['P1', 'evidence_links']]);
  ok(await a('submitScorecard', { stage: 'baseline' }));
  refused(await w.as('asha')('scoreScorecard', { ownerId: 'own_a', stage: 'baseline', rows: [{ parameter: 'P1', agreed_score: 1 }] }), 'rule', /^D3-3 The baseline scorecard is the owner's alone/);
});

test('L14 the next improvement and the coach\'s reason are flagged for money and staff names, never refused (F1)', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: [{ function: 'Dispatch', step_in_chain: 'Delivery', what_they_touch: 'Order book', name_private: 'Suresh Kumar' }] } }));
  await baseline(a);
  const out = ok(await save(a, 'checkpoint_1', { rows: [{ parameter: 'P1', self_score: 1, next_improvement: 'Ask Suresh to log the ₹ 2 lakh orders' }] }));
  assert.deepEqual(out.flagsOpen.map(f => [f.code, f.field, f.key]).sort(), [['P1', 'next_improvement', 'money_figure'], ['P1', 'next_improvement', 'private_name']]);
});

test('L14 Checkpoint 2 blocks P4 above 2 and P5 and P6 above baseline; Checkpoint 3 blocks any 5, and an agreed 4 needs a coach reason (D3-2)', () => {
  const rows = (code, v, extra = {}) => [{ code, self_score: v, agreed_score: null, ...extra }];
  const base = { P1: 1, P2: 1, P3: 0, P4: 1, P5: 0, P6: 1 };
  assert.equal(stageLimits('checkpoint_2', rows('P4', 3), base).block.length, 1);
  assert.equal(stageLimits('checkpoint_2', rows('P4', 2), base).block.length, 0);
  assert.match(stageLimits('checkpoint_2', rows('P5', 1), base).block[0].message, /^Checkpoint 2: P5 Performance review and action closure, my score 1\. P5 stays at your baseline of 0/);
  assert.equal(stageLimits('checkpoint_2', rows('P6', 1), base).block.length, 0, 'P6 at its baseline is allowed');
  assert.equal(stageLimits('checkpoint_2', rows('P6', 2), base).block.length, 1);
  assert.equal(stageLimits('checkpoint_2', rows('P3', 3), base).block.length, 0, 'P3 may rise at Checkpoint 2');
  assert.match(stageLimits('checkpoint_3', rows('P2', 5), base).block[0].message, /A 5 is blocked: the score is capped at 4/);
  assert.equal(stageLimits('checkpoint_3', rows('P2', 4), base).block.length, 0, 'the owner may self-rate 4');
  assert.match(stageLimits('checkpoint_3', rows('P2', 4, { agreed_score: 4 }), base).block[0].message, /a 4 needs a written coach reason/);
  assert.equal(stageLimits('checkpoint_3', rows('P2', 4, { agreed_score: 4, coach_reason: 'Held across two cycles' }), base).block.length, 0);
  assert.deepEqual(stageLimits('baseline', rows('P2', 5), {}), { block: [], warn: [] }, 'no limit at baseline');
});
