// D4-2: the admin's one extra attempt per mission, with a written reason, after the final review (R4) or when the
// resubmission window closed unused (R2). Without a grant, R2 and R4 still refuse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { doM1, review, pending, state } from './journey.js';

// Owner A's Mission 1, sent back twice: the one resubmission is used and a fix remains (R4).
async function finalNo(w) {
  const a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'S2-01 is a summary.' });
  ok(await a('resubmitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'S2-01 is still a summary.' });
}

test('D4-2 R4 after the final review the admin grants one extra attempt: a new 7-day window, one more resubmission, logged and shown to the coach', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), admin = w.as('admin');
  await finalNo(w);
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R4 /); // without a grant, R4 still refuses
  refused(await a('saveRecord', { recordId: 'M1-D2', instance: 2, values: { entries: [] } }), 'rule', /^R4/);
  assert.equal(ok(await admin('resubmissionCases'))[0].extraAttempt, null);

  refused(await admin('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: ' ' }), 'input', /^D4-2 Write the reason/);
  refused(await w.as('asha')('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'Ill for a week' }), 'role');
  refused(await a('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'Please' }), 'role');
  w.tick(1); // Saturday 5 December
  const g = ok(await admin('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'One entry left to fix; ill during the window.' }));
  assert.deepEqual([g.state, g.resubmissionDueOn, g.extraAttempt.rule, g.extraAttempt.reason], ['Needs resubmission', '2026-12-12', 'R4', 'One entry left to fix; ill during the window.']);

  // The owner's next step changes to the new due date, and the marked records open again.
  const home = ok(await a('home')).current;
  assert.deepEqual([home.final, home.canResubmit, home.resubmissionDueOn], [false, true, '2026-12-12']);
  assert.match(home.nextAction, /resubmit by 2026-12-12/);
  // The mission's history records the grant; hk_audit logs it; the owner and the coach are emailed (HK-5).
  const m = await w.store.one('hk_missions', { ownerId: 'own_a', missionId: 'M1' });
  assert.deepEqual(m.history.at(-1), { from: 'Needs resubmission', to: 'Needs resubmission', at: m.extraAttempt.at, by: 'u_admin', grant: 'Extra attempt', reason: 'One entry left to fix; ill during the window.' });
  assert.ok((await w.store.find('hk_audit', { action: 'Granted an extra attempt', ownerId: 'own_a' })).length === 1);
  assert.deepEqual((await w.store.find('hk_outbox', { kind: 'extraAttempt' })).map(r => [r.userId, r.body.split('\n')[0]]).sort(), [
    ['u_a', 'The programme team has given one more attempt at Mission 1. The new window closes on 12 December 2026: /hackathon#/hk/mission/M1'],
    ['u_asha', 'The programme team has given one more attempt at Mission 1. The new window closes on 12 December 2026: /hackathon#/hk/owner/own_a']]);
  assert.ok(ok(await admin('resubmissionCases')).length === 0, 'the case is no longer stuck');

  // Submission 3; the coach sees the grant with its reason, in the queue and on the owner.
  ok(await a('resubmitMission', { missionId: 'M1' }));
  const item = ok(await w.as('asha')('queue')).find(i => i.ownerId === 'own_a');
  assert.deepEqual([item.round, item.extraAttempt.reason], [3, 'One entry left to fix; ill during the window.']);
  assert.equal(ok(await w.as('asha')('ownerFile', { ownerId: 'own_a' })).missions[0].extraAttempt.reason, 'One entry left to fix; ill during the window.');
  assert.equal(ok(await w.as('asha')('owners')).find(o => o.ownerId === 'own_a').current.extraAttempt.dueOn, '2026-12-12');

  // A fix after the extra attempt is final again, and a second grant is refused.
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'S2-01 is a summary.' });
  assert.equal((await w.store.one('hk_missions', { ownerId: 'own_a', missionId: 'M1' })).final, true);
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R4 /);
  refused(await admin('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'Again' }), 'rule', /^D4-2 Mission 1 has had its one extra attempt already/);
  assert.equal(ok(await admin('resubmissionCases'))[0].extraAttempt.reason, 'One entry left to fix; ill during the window.');
  assert.equal(await state(w, 'M2'), 'Locked');
});

test('D4-2 R2 the extra attempt reopens a resubmission window that closed unused; a confirmation then opens the next mission', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), admin = w.as('admin');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice.' });
  refused(await admin('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'Too early' }), 'rule', /^D4-2 An extra attempt is for a mission that cannot move on/);
  w.tick(8);
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R2 The resubmission window closed on 2026-12-11/); // without a grant, R2 still refuses
  const g = ok(await admin('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'The owner was travelling all week.' }));
  assert.deepEqual([g.extraAttempt.rule, g.resubmissionDueOn], ['R2', '2026-12-19']);
  const sub = ok(await a('resubmitMission', { missionId: 'M1' }));
  assert.equal(sub.submission.submissionNo, 2, 'the one resubmission is still the one to make');
  const sid = await pending(w, 'M1');
  ok(await w.as('asha')('saveCoachRecord', { submissionId: sid, checks: Object.fromEntries(Object.keys((await w.store.one('hk_coach_records', { ownerId: 'own_a', submissionNo: 1 })).checks).map(k => [k, 'pass'])), status: 'Confirmed' }));
  assert.equal(await state(w, 'M2'), 'Open');
  refused(await admin('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M2', reason: 'Nothing to grant' }), 'rule', /^D4-2 /);
});
