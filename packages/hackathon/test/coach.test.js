// Coach confirmation records (K1 to K8), the coach's queue (HK-2), the review data (K10, F5, F9, F11), what the
// owner sees of it (D4-4) and the patterns view (K9, V9).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, run } from './world.js';
import { doM1, doM2, doM3, doM4, through, review, pending, passAll, state, fires, FREEZE, DECLARE } from './journey.js';
import { COPY } from '../src/config/copy.js';

async function m1Submitted(w, who = 'a', note) {
  await doM1(w.as(who));
  return ok(await w.as(who)('submitMission', { missionId: 'M1', ownerNote: note })).submission.id;
}

test('K1 every check must be answered before the coach saves a status; a partial record is a draft', async () => {
  const w = await world({ fresh: true }), asha = w.as('asha');
  const sid = await m1Submitted(w);
  const started = ok(await asha('startReview', { submissionId: sid }));
  assert.equal(started.status, null);
  assert.equal(started.recordCode, 'M1-F');
  assert.equal(ok(await asha('startReview', { submissionId: sid })).id, started.id, 'one coach record per submission');
  const draft = ok(await asha('saveCoachRecord', { submissionId: sid, checks: { notes_verbatim: 'pass', consent_complete: 'pass' }, minutes: 25 }));
  assert.deepEqual(draft.checks, { notes_verbatim: 'pass', consent_complete: 'pass' });
  assert.equal(await state(w, 'M1'), 'Submitted');
  refused(await asha('saveCoachRecord', { submissionId: sid, status: 'Confirmed' }), 'rule',
    /^K1 Answer every check before you save a status\. Not answered: Say, feel and do are all present; Fires are observations; Pain Scan rules kept\./);
  refused(await asha('saveCoachRecord', { submissionId: sid, checks: { notes_verbatim: 'flag' } }), 'input', /Notes are verbatim: choose Pass or Needs fixing/);
  refused(await asha('saveCoachRecord', { submissionId: sid, checks: { not_a_check: 'pass' } }), 'input', /no check/);
  refused(await asha('saveCoachRecord', { submissionId: sid, checks: passAll('M1'), status: 'Approved' }), 'input', /Confirmed or Needs resubmission/);
});

test('K2 Confirmed needs no check marked fix; a flag does not stop a confirmation', async () => {
  const w = await world({ fresh: true }), asha = w.as('asha');
  const sid = await m1Submitted(w);
  refused(await asha('saveCoachRecord', { submissionId: sid, checks: { ...passAll('M1'), notes_verbatim: 'fix' }, status: 'Confirmed' }), 'rule',
    /^K2 Confirmed needs no check marked “Needs fixing”\. Marked: Notes are verbatim\. A flag does not stop a confirmation\./);
  assert.equal((await w.store.find('hk_coach_records', { submissionId: sid }))[0].checks.notes_verbatim, undefined, 'a refused save stores nothing');
  const cr = ok(await asha('saveCoachRecord', { submissionId: sid, checks: { ...passAll('M1'), rules_kept: 'flag' }, status: 'Confirmed' }));
  assert.equal(cr.status, 'Confirmed');
  assert.equal(cr.confirmedAt, cr.decidedAt);
  assert.equal(await state(w, 'M2'), 'Open', 'K6: Confirmed opens the next mission');
});

test('K3 R5 Needs resubmission needs at least one fix or flag, and the coach\'s feedback', async () => {
  const w = await world({ fresh: true }), asha = w.as('asha');
  const sid = await m1Submitted(w);
  refused(await asha('saveCoachRecord', { submissionId: sid, checks: passAll('M1'), status: 'Needs resubmission', coachFeedback: 'x' }), 'rule', /^K3 .*at least one check marked/);
  ok(await asha('saveCoachRecord', { submissionId: sid, checks: { ...passAll('M1'), notes_verbatim: 'fix' } }));
  refused(await asha('saveCoachRecord', { submissionId: sid, status: 'Needs resubmission' }), 'rule', /^K3 R5 Write your feedback/);
  refused(await asha('saveCoachRecord', { submissionId: sid, status: 'Needs resubmission', coachFeedback: '   ' }), 'rule', /^K3 R5/);
  const cr = ok(await asha('saveCoachRecord', { submissionId: sid, status: 'Needs resubmission', coachFeedback: 'S2-01 reads as a summary. Write their exact words.' }));
  assert.equal(cr.status, 'Needs resubmission');
  assert.equal(cr.confirmedAt, null);
  assert.equal(await state(w, 'M1'), 'Needs resubmission');
  assert.equal(await state(w, 'M2'), 'Locked', 'K6');
});

test('K4 L16 only the owner\'s assigned coach writes the coach record', async () => {
  const w = await world({ fresh: true });
  const sid = await m1Submitted(w);
  refused(await w.as('ben')('saveCoachRecord', { submissionId: sid, checks: passAll('M1'), status: 'Confirmed' }), 'assign');
  refused(await w.as('ben')('reviewView', { submissionId: sid }), 'assign');
  refused(await w.as('admin')('saveCoachRecord', { submissionId: sid, checks: passAll('M1'), status: 'Confirmed' }), 'role');
  refused(await w.as('a')('saveCoachRecord', { submissionId: sid, checks: passAll('M1'), status: 'Confirmed' }), 'role');
  refused(await w.as('asha')('saveCoachRecord', { submissionId: 'sub_none', checks: passAll('M1'), status: 'Confirmed' }), 'assign');
  assert.equal(await state(w, 'M1'), 'Submitted');
  assert.equal((await w.store.find('hk_audit', { userId: 'u_ben' })).length, 2, 'refusals are audited');
});

test('HK-20 a saved status is final; minutes can be added, and lock verified is ticked only after the owner locks the Anchor', async () => {
  const w = await world({ fresh: true }), asha = w.as('asha'), a = w.as('a');
  await through(w, 'M1');
  const m1 = (await w.store.find('hk_coach_records', { ownerId: 'own_a', missionId: 'M1' }))[0];
  refused(await asha('saveCoachRecord', { submissionId: m1.submissionId, checks: { notes_verbatim: 'fix' } }), 'rule', /M1-F is complete: its status was saved on 2026-12-04/);
  refused(await asha('saveCoachRecord', { submissionId: m1.submissionId, status: 'Needs resubmission', coachFeedback: 'x' }), 'rule', /complete/);
  assert.equal(ok(await asha('saveCoachRecord', { submissionId: m1.submissionId, minutes: 40 })).minutes, 40);
  refused(await asha('saveCoachRecord', { submissionId: m1.submissionId, lockVerified: true }), 'input', /Only the Mission 2 coach record/);
  await doM2(a);
  ok(await a('submitMission', { missionId: 'M2' }));
  const m2 = await review(w, 'M2');
  assert.equal(m2.lockVerified, false);
  refused(await asha('saveCoachRecord', { submissionId: m2.submissionId, lockVerified: true }), 'rule', /after the owner locks the Anchor/);
  ok(await a('lockAnchor', { declaration: DECLARE }));
  assert.equal(ok(await asha('saveCoachRecord', { submissionId: m2.submissionId, lockVerified: true })).lockVerified, true);
});

test('K7 an honest result is not a fix on its own: the coach may confirm "Not yet clustered" and "Did not hold"', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a, { note: { status: 'Not yet clustered', forced_pattern_check: true } });
  ok(await a('submitMission', { missionId: 'M3' }));
  const m3 = await review(w, 'M3');
  assert.equal(m3.status, 'Confirmed');
  assert.ok(Object.values(m3.checks).every(v => v === 'pass'), 'nothing is marked for the coach: the honest result is not a fix');
  assert.equal(await state(w, 'M4'), 'Open');
});

test('K8 F1 coach feedback with a staff name, a money figure or a verdict word is flagged, never refused', async () => {
  const w = await world({ fresh: true });
  const sid = await m1Submitted(w);
  const cr = ok(await w.as('asha')('saveCoachRecord', { submissionId: sid, checks: { ...passAll('M1'), notes_verbatim: 'fix' }, status: 'Needs resubmission',
    coachFeedback: 'Suresh sounds lazy in S1-02, and the ₹ 2 lakh figure does not belong here.' }));
  assert.deepEqual(cr.feedbackFlags.map(f => f.key).sort(), ['money_figure', 'private_name', 'verdict_word']);
});

test('K10 F5 F11 the review shows each check\'s criterion, evidence, hint and open flags, with self-checks marked as no penalty', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  const fire = ok(await a('getRecord', { recordId: 'M1-A' })).rows.fires[2];
  ok(await a('editRow', { recordId: 'M1-A', table: 'fires', rowId: fire.rowId, values: { what_happened: 'The careless clerk forgot order 4473.' } }));
  const sid = ok(await a('submitMission', { missionId: 'M1', ownerNote: 'Scan 3 was short.' })).submission.id;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sid }));
  assert.equal(view.record.code, 'M1-F');
  assert.equal(view.owner.business, 'Lakshmi Packaging (illustrative)');
  assert.equal(view.submission.ownerNoteToCoach, 'Scan 3 was short.');
  assert.equal(view.coachRecord, null, 'no review started yet');
  const firesCheck = view.checks.find(c => c.name === 'fires_are_observations');
  assert.equal(firesCheck.criterion, 'No verdict words; each fire has a date, a seat and an event.');
  assert.equal(firesCheck.hint, 'Look at the verdict-word warning count per fire.'); // the spec's app_hint, as the coach reads it
  assert.ok(view.checks.every(c => !/_/.test(c.hint ?? '')), 'field names read as their labels');
  assert.deepEqual(firesCheck.choices, [{ value: 'pass', label: 'Pass' }, { value: 'fix', label: 'Needs fixing' }]);
  const happened = firesCheck.evidence.find(e => e.ref === 'M1-A.what_happened');
  assert.equal(happened.values.length, 5);
  assert.deepEqual(happened.values[2], { instance: null, code: 3, rowId: fire.rowId, value: 'The careless clerk forgot order 4473.', withdrawn: false });
  assert.ok(firesCheck.flags.some(f => f.recordId === 'M1-A' && f.field === 'what_happened' && f.key === 'verdict_word' && f.rowId === fire.rowId), 'F5');
  const rules = view.checks.find(c => c.name === 'rules_kept');
  const why = rules.evidence.find(e => e.ref === 'M1-D1.why_question_used');
  assert.equal(why.selfCheck, true);
  assert.equal(why.note, COPY.selfCheck);
  assert.deepEqual(why.values.map(v => [v.instance, v.value]), [[1, false], [2, false], [3, false]]);
  assert.ok(!view.checks.find(c => c.name === 'notes_verbatim').evidence.some(e => e.selfCheck));
  assert.equal(view.records.length, 12, 'the versions submitted, private fields included for the coach (V8)');
  assert.equal(view.records.find(r => r.recordId === 'M1-C').rows.register[0].data.name_private, 'Suresh Kumar');
});

test('F9 the review raises the coach prompts: a memory-only trace, back-dated runs, a rescue and an escalation both ticked, a clean log', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a);
  ok(await a('saveRecord', { recordId: 'M3-B', instance: 2, values: { trace_method: 'Memory only' } }));
  const s3 = ok(await a('submitMission', { missionId: 'M3' })).submission.id;
  const v3 = ok(await w.as('asha')('reviewView', { submissionId: s3 }));
  const memory = v3.prompts.find(p => p.key === 'memory_only');
  assert.equal(memory.message, 'Order 2 was traced from memory only. ' + COPY.memoryOnly);
  assert.deepEqual(v3.checks.filter(c => c.prompts.some(p => p.key === 'memory_only')).map(c => c.name), ['map_is_real', 'orders_traced']);
  assert.deepEqual(v3.checks.find(c => c.name === 'bottleneck_backed').evidence.find(e => e.ref === 'M3-F.incident_count').values.map(v => v.value), [2]);
  await review(w, 'M3');

  w.tick(10); // 14 December: the run on 7 December is logged a week late
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-14', { owner_rescue: 'Yes', rescue_note: 'I called the transporter', escalated_by_condition: 'Yes' }), run('2026-12-14')] });
  ok(await a('freezeWorkflow', { declaration: FREEZE }));
  const s4 = ok(await a('submitMission', { missionId: 'M4' })).submission.id;
  const v4 = ok(await w.as('asha')('reviewView', { submissionId: s4 }));
  assert.deepEqual(v4.prompts.map(p => [p.key, p.code ?? null]), [['back_dated', 'R1'], ['rescue_and_escalation', 'R2']]);
  assert.equal(v4.prompts[0].message, 'R1 was saved on 2026-12-14, a later day than its log date, 2026-12-07.');
  assert.equal(v4.prompts[1].message, 'R2: ' + COPY.rescueAndEscalation);
  assert.equal(v4.prompts[1].owner, true, 'the owner is asked which it was');
  assert.deepEqual(v4.checks.find(c => c.name === 'rescue_log_honest').prompts.map(p => p.key), ['back_dated', 'rescue_and_escalation']);
  assert.deepEqual(v4.checks.find(c => c.name === 'result_matches_log').evidence.find(e => e.ref === 'M4-F.result').values.map(v => v.value), ['Held'],
    'DEC-2: a rescue escalated by the stated condition is the system working');

  const clean = await world({ fresh: true });
  await through(clean, 'M3');
  await doM4(clean.as('a'));
  ok(await clean.as('a')('freezeWorkflow', { declaration: FREEZE }));
  const sc = ok(await clean.as('a')('submitMission', { missionId: 'M4' })).submission.id;
  const vc = ok(await clean.as('asha')('reviewView', { submissionId: sc }));
  assert.deepEqual(vc.prompts.map(p => [p.key, p.message, p.owner]), [['clean_log', COPY.cleanLog, true]]);
});

test('HK-2 the coach\'s queue: oldest first, with working days waiting against the 3-working-day target, shown and never enforced', async () => {
  const w = await world({ fresh: true });
  await w.store.insert('users', { id: 'u_c', name: 'Owner C', email: 'u_c@example.com', role: null, active: true });
  await w.store.insert('hk_owners', { id: 'own_c', userId: 'u_c', cohortId: 'coh_1', coachId: 'u_asha', business: 'Meena Prints (illustrative)', city: 'Kochi', status: 'Active', enrolledAt: '2026-11-30' });
  await w.store.insert('hk_people', { id: 'hp_c', userId: 'u_c', role: 'owner', ownerId: 'own_c' });
  const c = (fn, args) => w.B.call(fn, 'u_c', args);
  ok(await c('acknowledgePrivacy'));
  await m1Submitted(w); // Friday 4 December
  w.tick(3);
  await doM1(c);
  ok(await c('submitMission', { missionId: 'M1' })); // Monday 7 December
  let q = ok(await w.as('asha')('queue'));
  assert.deepEqual(q.map(i => [i.business, i.round, i.submittedOn, i.workingDaysWaiting, i.dueBy, i.overdue]), [
    ['Lakshmi Packaging (illustrative)', 1, '2026-12-04', 1, '2026-12-09', false],
    ['Meena Prints (illustrative)', 1, '2026-12-07', 0, '2026-12-10', false]]);
  w.tick(3); // Thursday 10 December
  q = ok(await w.as('asha')('queue'));
  assert.deepEqual(q.map(i => [i.workingDaysWaiting, i.overdue, i.targetWorkingDays]), [[4, true, 3], [3, false, 3]]);
  assert.deepEqual(ok(await w.as('ben')('queue')), []);
  await review(w, 'M1'); // a late review is still accepted: the target is never enforced
  assert.deepEqual(ok(await w.as('asha')('queue')).map(i => i.ownerId), ['own_c']);
  const owners = ok(await w.as('asha')('owners')).sort((x, y) => x.ownerId.localeCompare(y.ownerId));
  assert.deepEqual(owners.map(o => [o.ownerId, o.current.missionId, o.current.state]), [['own_a', 'M2', 'Open'], ['own_c', 'M1', 'Submitted']]);
});

test('D4-4 the owner sees the status, the feedback and which checks were marked; the coach\'s hints stay with the coach', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await m1Submitted(w);
  assert.equal(ok(await a('home')).feedback, null);
  const sid = await pending(w, 'M1');
  ok(await w.as('asha')('saveCoachRecord', { submissionId: sid, checks: { notes_verbatim: 'fix' } }));
  assert.equal(ok(await a('home')).feedback, null, 'a draft is not shown to the owner');
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix', rules_kept: 'flag' }, coachFeedback: 'S2-01 reads as a summary.' });
  const fb = ok(await a('home')).feedback;
  assert.deepEqual(fb.marked, [
    { name: 'notes_verbatim', label: 'Notes are verbatim', outcome: 'fix', outcomeLabel: 'Needs fixing' },
    { name: 'rules_kept', label: 'Pain Scan rules kept', outcome: 'flag', outcomeLabel: 'Flag' }]);
  assert.equal(fb.status, 'Needs resubmission');
  assert.equal(fb.feedback, 'S2-01 reads as a summary.');
  const text = JSON.stringify(fb);
  assert.ok(!/criterion|hint|Show each entry/.test(text), 'no coach hints or criteria');
});

test('K9 V9 patterns count fix and flag per check across the cohort, with no owner names and nothing from private fields', async () => {
  const w = await world({ fresh: true });
  await doM1(w.as('a'));
  const fireRow = ok(await w.as('a')('getRecord', { recordId: 'M1-A' })).rows.fires[0];
  ok(await w.as('a')('editRow', { recordId: 'M1-A', table: 'fires', rowId: fireRow.rowId, values: { seat_involved: 'Suresh at dispatch' } }));
  ok(await w.as('a')('submitMission', { missionId: 'M1' }));
  await m1Submitted(w, 'b');
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix', rules_kept: 'flag' }, coachFeedback: 'S2-01 reads as a summary.' });
  await review(w, 'M1', { coach: 'ben', ownerId: 'own_b', checks: { rules_kept: 'flag' } });
  for (const who of ['asha', 'ben', 'admin']) {
    const p = ok(await w.as(who)('patterns', { cohortId: 'coh_1', missionId: 'M1' }));
    assert.equal(p.reviews, 2);
    assert.deepEqual(p.checks.map(c => [c.name, c.fix, c.flag]), [
      ['notes_verbatim', 1, 0], ['three_layers_present', 0, 0], ['fires_are_observations', 0, 0], ['rules_kept', 0, 2], ['consent_complete', 0, 0]]);
    assert.deepEqual(p.flags, [{ key: 'private_name', count: 1 }], 'F5: open flags counted by kind');
    const text = JSON.stringify(p);
    for (const secret of ['Owner A', 'Owner B', 'own_a', 'own_b', 'u_a', 'u_b', 'Lakshmi', 'Varma', 'Suresh', 'Anitha', 'S2-01'])
      assert.ok(!text.includes(secret), `patterns must not contain ${secret}`);
  }
  refused(await w.as('a')('patterns', { cohortId: 'coh_1', missionId: 'M1' }), 'role');
  await w.store.insert('hk_cohorts', { id: 'coh_2', name: 'Cohort 2 (illustrative)', startDate: '2027-01-04', status: 'Planned' });
  refused(await w.as('asha')('patterns', { cohortId: 'coh_2', missionId: 'M1' }), 'assign', /no one in this cohort/);
  refused(await w.as('asha')('patterns', { cohortId: 'coh_1', missionId: 'M7' }), 'input');
});
