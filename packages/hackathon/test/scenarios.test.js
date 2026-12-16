// docs/hackathon/ACCEPTANCE.md scenarios A to H, end to end through the one door, and the demo cohort.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { world, ok, refused, emptyStore, register, entries, run, testRules, versionB, Q2 } from './world.js';
import { through, doM1, doM2, doM3, doM4, review, pending, state, slot, scanRecord, contradiction, confirmEntries, bottleneckNote,
  fires, scoreRows, fiveQuestions, handover, fourQuestions, passAll, FREEZE, DECLARE } from './journey.js';
import { buildDemoCohort, baselineProfileFile, review as coachReview } from '../src/seed/demo-cohort.js';

const states = async call => Object.fromEntries(ok(await call('home')).missions.map(m => [m.missionId, m.state]));
const rows = (r, t) => r.rows[t].filter(x => !x.withdrawn);

test('Scenario A: enrolment and Day 1 (P1 P2 HK-4 HK-7 HK-29 HK-65 HK-66)', async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  const cohort = ok(await admin('createCohort', { name: 'Cohort 2 (illustrative)', startDate: '2026-12-07' }));
  assert.deepEqual(cohort.calendar.slice(0, 3).map(c => [c.mission, c.from, c.to]), [['M1', '2026-12-07', '2026-12-20'], ['M2', '2026-12-21', '2026-12-27'], ['M3', '2026-12-28', '2027-01-03']]);
  assert.deepEqual(cohort.calendar.filter(c => c.checkpoint).map(c => [c.mission, c.checkpoint]), [['M3', 1]], 'HK-65: Checkpoint 1 only');
  const coach = ok(await admin('addCoach', { name: 'Chitra Das (illustrative)', email: 'chitra.coach@example.com' }));
  refused(await admin('enrolOwner', { name: 'Owner C', email: 'c@example.com', business: 'Chandran Prints', cohortId: cohort.id, coachId: 'u_a' }), 'input', /Choose a coach/);
  const enrolled = ok(await admin('enrolOwner', { name: 'Owner C (illustrative)', email: 'Owner.C@Example.com', business: 'Chandran Prints (illustrative)', city: 'Kannur', cohortId: cohort.id, coachId: coach.userId }));
  refused(await admin('enrolOwner', { name: 'Owner C', email: 'owner.c@example.com', business: 'Again', cohortId: cohort.id, coachId: coach.userId }), 'rule', /^HK-29 /);
  refused(await w.as('asha')('enrolOwner', { name: 'Owner D', email: 'd@example.com', business: 'D', cohortId: cohort.id, coachId: coach.userId }), 'role');
  assert.equal((await w.store.find('users', { email: 'owner.c@example.com' })).length, 1, 'one account per person');

  const c = (fn, args) => w.B.call(fn, enrolled.userId, args);
  assert.deepEqual(ok(await c('me')), { id: enrolled.userId, name: 'Owner C (illustrative)', role: 'owner', ownerId: enrolled.ownerId, cohortId: cohort.id, business: 'Chandran Prints (illustrative)', diamondRole: null, reminders: true, privacy: null });
  ok(await c('home'), 'HK-66: straight in, no notice first');
  assert.deepEqual(await states(c), { M1: 'Open', M2: 'Locked', M3: 'Locked', M4: 'Locked', M5: 'Locked', M6: 'Locked', M7: 'Locked', M8: 'Locked', M9: 'Locked' });
  assert.equal((await w.store.one('hk_missions', { ownerId: enrolled.ownerId, missionId: 'M1' })).state, 'Open', 'enrolment writes Mission 1\'s row');
  assert.deepEqual(ok(await c('getMission', { missionId: 'M1' })).day1.missing, ['npr', 'fires', 'overrides'], 'P2 shows them');
  ok(await c('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The print shop in Kannur' } }), 'and blocks nothing');
  ok(await c('importDay1', { file: JSON.stringify(baselineProfileFile()) })); // D1V3_baseline-profile.json
  assert.deepEqual(ok(await c('getMission', { missionId: 'M1' })).day1.missing, [], 'the Baseline Profile brings all three');
  assert.ok(ok(await w.B.call('owners', coach.userId)).some(o => o.ownerId === enrolled.ownerId), 'the coach sees the new owner');
});

test('Scenario B: the Scan Plan and consent (L1 E3 E4 E6 D3-1 DEC-4)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }), 'rule', /^L1 E3 Pain Scan S1 needs Scan Plan slot 1 to show Agreed/);
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 1, values: slot(1) }));
  const declined = ok(await a('saveRecord', { recordId: 'M1-E', instance: 2, values: { person_ref: 'P4', consent_status: 'Declined' } }));
  assert.deepEqual([declined.data.attempt_no, declined.data.person_ref, declined.attempts.length], [2, undefined, 1], 'no reason stored; attempt 2 opens');
  const twice = ok(await a('saveRecord', { recordId: 'M1-E', instance: 2, values: { person_ref: 'P3' } }));
  assert.deepEqual(twice.flagsOpen.map(f => f.key), ['same_person'], 'E6 warns');
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 2, values: { ...slot(2), person_ref: 'P6' } }));
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 3, values: slot(3) }));
  for (const n of [1, 2, 3]) {
    const { person_ref, ...scan } = scanRecord(n);
    ok(await a('saveRecord', { recordId: 'M1-D1', instance: n, values: scan }));
    ok(await a('saveRecord', { recordId: 'M1-D2', instance: n, values: { entries: entries() } }));
  }
  assert.equal(ok(await a('getRecord', { recordId: 'M1-D1', instance: 2 })).data.person_ref, 'P6');
  const list = ok(await a('getRecord', { recordId: 'M1-D2', instance: 1 })).rows.entries;
  const one = ok(await a('confirmEntry', { instance: 1, rowId: list[0].rowId }));
  assert.deepEqual(one.record.rows.entries.map(r => !!r.data.owner_confirmed), [true, false, false], 'one entry at a time');
  await confirmEntries(a);
  for (const n of [1, 2, 3]) assert.ok(ok(await a('getRecord', { recordId: 'M1-D2', instance: n })).rows.entries.every(r => r.data.owner_confirmed));
});

test('Scenario C: a Mission 1 round trip (P14 L15 K1 K2 K3 R1 R2 R3 K5 R7 P3), and R4 after the one resubmission', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), asha = w.as('asha');
  const r = refused(await a('submitMission', { missionId: 'M1' }), 'rule', /^P14 /);
  assert.deepEqual([...new Set(r.details.gaps.map(g => g.recordId))].sort(), ['M1-A', 'M1-B', 'M1-C', 'M1-D1', 'M1-D2', 'M1-E']);
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  refused(await a('saveRecord', { recordId: 'M1-B', values: { exclusions: 'None' } }), 'rule', /^L15 /);
  const submissionId = await pending(w, 'M1');
  refused(await asha('saveCoachRecord', { submissionId, checks: {}, status: 'Confirmed' }), 'rule', /^K1 /);
  const fix = { ...passAll('M1'), notes_verbatim: 'fix' };
  refused(await asha('saveCoachRecord', { submissionId, checks: fix, status: 'Confirmed' }), 'rule', /^K2 /);
  refused(await asha('saveCoachRecord', { submissionId, checks: fix, status: 'Needs resubmission' }), 'rule', /^K3 R5 /);
  ok(await asha('saveCoachRecord', { submissionId, checks: fix, status: 'Needs resubmission', coachFeedback: 'Scan 2 has no feel entry in the person\'s own words.' }));
  refused(await a('saveRecord', { recordId: 'M1-B', values: { exclusions: 'None' } }), 'rule', /^R7 .*Engagement Boundary was not marked\. You can change: Pain Scan Entries\./);
  ok(await a('addRow', { recordId: 'M1-D2', instance: 2, table: 'entries', values: { layer: Q2, verbatim_text: 'I feel I am always chasing the truck' } }));
  const sub2 = ok(await a('resubmitMission', { missionId: 'M1' }));
  assert.equal(sub2.submission.submissionNo, 2);
  const second = await review(w, 'M1');
  assert.equal(second.resubmissionCount, 1);
  assert.equal(await state(w, 'M2'), 'Open');

  // Owner B: a fix remains after the one resubmission.
  const b = w.as('b'), fixB = { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'Scan 3 has only a say entry.', coach: 'ben', ownerId: 'own_b' };
  await doM1(b);
  ok(await b('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', fixB);
  ok(await b('resubmitMission', { missionId: 'M1' }));
  await review(w, 'M1', fixB);
  refused(await b('resubmitMission', { missionId: 'M1' }), 'rule', /^R4 /);
  assert.equal(await state(w, 'M2', 'b'), 'Locked');
  assert.ok(ok(await w.as('admin')('resubmissionCases')).some(x => x.ownerId === 'own_b' && x.rule === 'R4'));
});

test('Scenario D: Mission 2 and the Anchor (P5 HK-9 L4 L5 L6 L7 F10)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  refused(await a('saveRecord', { recordId: 'M2-A', values: { contradictions: [contradiction('S1-01', 'S2-02')] } }), 'input', /^P5 .*confirm S1-01 first/);
  refused(await a('saveRecord', { recordId: 'M2-A', values: { contradictions: [contradiction('S9-01', 'S2-02')] } }), 'input', /^P5 .*“S9-01” is not in your Pain Scan Entries/);
  await doM2(a);
  assert.ok(rows(ok(await a('getRecord', { recordId: 'M2-A' })), 'contradictions').every(r => r.data.test_result === 'Contradiction'));
  ok(await a('addRow', { recordId: 'M2-A', table: 'contradictions', values: { ...contradiction('S1-03', 'S2-01'), same_subject: 'No' } }));
  refused(await a('addRow', { recordId: 'M2-C', table: 'chain', values: { issue_id: 'SI1', contradiction_id: 'C4' } }), 'input', /^L4 .*C4 is not one/);
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your coach runs the four-question test/);
  const said = 'Suresh needs training because nobody owns the dispatch date';
  const draft = ok(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: said } }));
  assert.equal(draft.data.anchor_text, said, 'F10: never rewritten');
  assert.deepEqual(draft.flagsOpen.filter(f => f.field === 'anchor_text').map(f => f.key).sort(), ['custom:anchor_draft', 'private_name']);
  ok(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'Urgent orders have no written rule for who sets the dispatch date' } }));
  ok(await a('submitMission', { missionId: 'M2' }));
  await review(w, 'M2', { status: 'Needs resubmission', checks: { four_question_test_q2: 'fix' }, coachFeedback: 'Q2: the sentence does not explain fires 3 and 4.' });
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your coach's four-question test has not passed yet/);
  ok(await a('resubmitMission', { missionId: 'M2', ownerNote: 'Fires 3 and 4 were urgent orders too: see C2.' }));
  await review(w, 'M2');
  ok(await a('saveRecord', { recordId: 'M2-F', values: { mistake_too_broad: 'Yes' } }));
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your Anchor is not ready to lock/);
  ok(await a('saveRecord', { recordId: 'M2-F', values: { mistake_too_broad: 'No' } }));
  const locked = ok(await a('lockAnchor', { declaration: DECLARE }));
  assert.equal(locked.notice, 'Locking means that for this round you stop adding scans and stop looking for other Anchors.'); // L7
  refused(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'A quiet edit' } }), 'rule', /^L6 /);
  const decided = ok(await a('recordChange', { recordId: 'M2-F', values: { anchor_text: 'Urgent orders have no written rule for who sets the dispatch date, or when' }, reason: 'The truth check showed the time matters too' }));
  assert.deepEqual([decided.lock.kind, decided.changeLog.at(-1).reason], ['lock', 'The truth check showed the time matters too']);
});

test('Scenario E: Mission 3 and Checkpoint 1 (P8 X1 L3 P10 L14 SC-S3 HK-55)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a);
  ok(await a('submitMission', { missionId: 'M2' }));
  await review(w, 'M2');
  await doM3(w, a);
  for (const [n, codes] of [[1, ['O1-E1', 'O1-E2']], [2, ['O2-E1', 'O2-E2']], [3, ['O3-E1']]])
    assert.deepEqual(rows(ok(await a('getRecord', { recordId: 'M3-D', instance: n })), 'events').map(r => r.code), codes);
  refused(await a('addRow', { recordId: 'M3-E', table: 'pairs', values: { event_id_a: 'O1-E2', event_id_b: 'O2-E2', same_weakness: 'Yes', reason: 'Both waited for a signature', group_id: 'G3' } }), 'input', /^L3 Failure groups are numbered in order: the next new group is G2/);
  ok(await a('addRow', { recordId: 'M3-E', table: 'pairs', values: { event_id_a: 'O1-E2', event_id_b: 'O2-E2', same_weakness: 'Yes', reason: 'Both waited for a signature', group_id: 'G2' } }));
  const note = ok(await a('getRecord', { recordId: 'M3-F' })).data;
  assert.deepEqual([note.group_id, note.incident_count, note.minimum_met], ['G1', 2, true]);
  const asha = w.as('asha'); // the coach scores Checkpoint 1 (HK-55)
  refused(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: [{ parameter: 'P2', agreed_score: 3 }] }), 'rule', /^L14 Checkpoint 1: P2 MVW quality and test/);
  ok(await asha('scoreScorecard', { ownerId: 'own_a', stage: 'checkpoint_1', rows: scoreRows([3, 2, 1, 1, 0, 0], { coach_reason: 'The Anchor is locked and evidenced' }) }));
  refused(await a('submitMission', { missionId: 'M3' }), 'rule', /^P8 /);
  ok(await a('lockAnchor', { declaration: DECLARE }));
  ok(await a('submitMission', { missionId: 'M3' }));
  assert.equal((await w.store.one('hk_coach_records', { ownerId: 'own_a', missionId: 'M2' })).lockVerified, false, 'X1: not the coach\'s tick');
});

test('Scenario F: the Mission 4 test (P10 L9 L10 A3 L11 DEC-2)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a, { note: { status: 'Not yet clustered', forced_pattern_check: true } });
  ok(await a('submitMission', { missionId: 'M3' }));
  await review(w, 'M3'); // K7: an honest Not yet clustered
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB() }));
  ok(await a('saveRecord', { recordId: 'M4-B', values: { five_questions: fiveQuestions() } }));
  ok(await a('saveRecord', { recordId: 'M4-C', values: { handover_checks: [handover()] } }));
  refused(await a('saveRecord', { recordId: 'M4-D', values: testRules() }), 'rule', /^P10 No test can start/);
  ok(await a('saveRecord', { recordId: 'M3-F', values: bottleneckNote() }), 'catch-up tracing done: Mission 3 is confirmed, so the note can change (HK-19)');
  ok(await a('saveRecord', { recordId: 'M4-D', values: testRules() }));
  const r1 = ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-04') }));
  assert.equal(r1.row.testId, 'T1');
  refused(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch lead' } }), 'rule', /^L9 /);
  const restarted = ok(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch lead' }, confirmRestart: true }));
  assert.deepEqual([restarted.versionNo, restarted.restartsTest], [2, 'T1']);
  for (const d of ['2026-12-04', '2026-12-04', '2026-12-04']) ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run(d) }));
  const log = ok(await a('getRecord', { recordId: 'M4-E' }));
  assert.deepEqual(log.rows.test_log.map(r => [r.code, r.testId]), [['R1', 'T1'], ['R2', 'T2'], ['R3', 'T2'], ['R4', 'T2']]);
  refused(await a('withdrawRow', { recordId: 'M4-E', table: 'test_log', rowId: log.rows.test_log[1].rowId, reason: 'Wrong order' }), 'rule', /^L10 /);
  const edited = ok(await a('editRow', { recordId: 'M4-E', table: 'test_log', rowId: log.rows.test_log[1].rowId, values: { order_ref: 'Order 4511' } }));
  assert.equal(edited.row.history[0].data.order_ref, 'Order 4501', 'the coach still sees what it said');
  w.tick(3);
  const late = ok(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-06') }));
  assert.equal(late.row.backDated, true, 'A3');
  ok(await a('saveRecord', { recordId: 'M4-F', values: fourQuestions() }));
  assert.deepEqual([ok(await a('getRecord', { recordId: 'M4-F' })).data.result, ok(await a('getRecord', { recordId: 'M4-F' })).data.runs_logged], ['Held', 4]);
  refused(await a('freezeWorkflow', { declaration: 'Frozen' }), 'input', /^L11 Type the declaration/);
  ok(await a('freezeWorkflow', { declaration: FREEZE }));
  ok(await a('submitMission', { missionId: 'M4' }));
});

test('Scenario F: a rescue gives Did not hold and a Failure Note is always allowed (L13); two runs after a standby week can be submitted (S8)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08', { owner_rescue: 'Yes', rescue_note: 'I set the date myself' }), run('2026-12-09')] });
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 .*Did not hold/);
  ok(await a('saveRecord', { recordId: 'M4-G', values: { what_broke: 'The cut-off was not known', where_owner_stepped_in: 'Run R2', what_i_would_change: 'Post the cut-off', revised_version_no: 2 } }));
  ok(await a('saveRecord', { recordId: 'M4-A', values: { line2_smallest_change: 'A 2 pm cut-off, posted at the desk' } }));
  ok(await a('submitMission', { missionId: 'M4' }));

  const w2 = await world({ fresh: true }), b = w2.as('a');
  await through(w2, 'M3');
  await doM4(b, { runs: [run('2026-12-07'), run('2026-12-08')] });
  ok(await b('requestStandby', { missionId: 'M4', note: 'Only two urgent orders came in this week.' }));
  assert.equal(ok(await b('getRecord', { recordId: 'M4-F' })).data.result, 'Too few runs to say');
  refused(await b('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 .*Too few runs to say/);
  ok(await b('submitMission', { missionId: 'M4' }));
});

test('Scenario G: privacy (V1 V8 F8 F7 F3 V3 V6)', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  refused(await w.as('b')('getRecord', { recordId: 'M1-C', ownerId: 'own_a' }), 'assign');
  refused(await w.as('ben')('getRecord', { recordId: 'M1-C', ownerId: 'own_a' }), 'assign');
  const fire = ok(await a('saveRecord', { recordId: 'M1-A', values: { fires: [{ ...fires()[0], what_happened: 'Suresh sent order 4471 two days late, a ₹ 2 lakh order, because he is lazy' }] } }));
  for (const key of ['private_name', 'money_figure', 'verdict_word']) assert.ok(fire.flagsOpen.some(f => f.key === key), key); // F8 F7
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 1, values: slot(1) }));
  ok(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }));
  const said = ok(await a('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: [{ layer: Q2, verbatim_text: 'They say the floor is lazy about the dispatch list' }] } }));
  assert.ok(!said.flagsOpen.some(f => f.key === 'verdict_word'), 'F3: the person\'s own words are not checked for verdicts');
  // V3, V6: nothing in the Hackathon sends owner text out of the app. (exportOwner answers the admin inside the app,
  // logged; D5-4.) The one module that reaches the network is the mailer, notify/resend.js, and it sends only outbox
  // rows, which carry no owner content (the HK-5 tests); sendAgain resends one of them.
  assert.deepEqual(w.B.functions().filter(n => /^(send|post|share|notify|email|publish|sync)/i.test(n)), ['sendAgain']);
  const src = new URL('../src/', import.meta.url);
  const files = dir => readdirSync(dir).flatMap(f => (statSync(new URL(f, dir)).isDirectory() ? files(new URL(f + '/', dir)) : [new URL(f, dir)]));
  for (const f of files(src).filter(u => u.pathname.endsWith('.js') && !u.pathname.endsWith('/notify/resend.js')))
    assert.doesNotMatch(readFileSync(f, 'utf8'), /\bfetch\(|XMLHttpRequest|node:https?['"]|WebSocket/, f.pathname);
});

test('Scenario H: the coach patterns view counts fix and flag per check across the cohort, with no names (K9 V9)', async () => {
  const d = await buildDemoCohort({ store: await emptyStore() });
  const [coach1] = d.ids.coaches, owner3 = d.ids.owners[2];
  await coachReview((fn, args) => d.B.call(fn, coach1, args), owner3.ownerId, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix', rules_kept: 'flag' }, coachFeedback: 'Suresh is named in scan 2.' });
  const p = ok(await d.B.call('patterns', coach1, { cohortId: d.ids.cohortId, missionId: 'M1' }));
  assert.equal(p.reviews, 9); // owners 4 to 11 confirmed, and owner 3's resubmission asked for
  assert.deepEqual(p.checks.filter(c => c.fix || c.flag).map(c => [c.name, c.fix, c.flag]), [['notes_verbatim', 1, 0], ['rules_kept', 0, 1]]);
  const text = JSON.stringify(p);
  for (const secret of ['Suresh', 'illustrative', ...d.ids.owners.flatMap(o => [o.ownerId, o.userId])]) assert.ok(!text.includes(secret), secret);
});

test('The demo cohort builds through the one door in under 5 seconds: eleven owners at different points of Missions 1 to 9 (U3)', async () => {
  const store = await emptyStore(), t = Date.now();
  const d = await buildDemoCohort({ store });
  const ms = Date.now() - t;
  if (!process.env.DIAMOND_TEST_STORE) assert.ok(ms < 5000, `built in ${ms} ms`);
  const as = i => (fn, args) => d.B.call(fn, d.ids.owners[i].userId, args);
  const home = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(async i => ok(await as(i)('home'))));
  assert.ok(home.every(h => h.business.endsWith('(illustrative)')));
  assert.deepEqual(home.map(h => [h.current.missionId, h.current.state]), [['M1', 'Open'], ['M1', 'Open'], ['M1', 'Submitted'], ['M2', 'Submitted'], ['M3', 'Submitted'], ['M4', 'Open'], ['M5', 'Open'], ['M8', 'Open'], ['M6', 'Open'], ['M7', 'Open'], ['M9', 'Open']]);
  assert.deepEqual(home[0].day1.missing, [], '1: Day 1 imported');
  const slot2 = ok(await as(1)('getRecord', { recordId: 'M1-E', instance: 2 }));
  assert.deepEqual([slot2.data.attempt_no, slot2.attempts.length], [2, 1], '2: a decline');
  assert.equal(ok(await d.B.call('owners', d.ids.coaches[0])).find(o => o.ownerId === d.ids.owners[1].ownerId).checkinAlert, false, 'the check-in is switched off (HK-1)');
  assert.equal(ok(await as(3)('getRecord', { recordId: 'M2-F' })).lock, null, '4: the Anchor waits for the coach');
  const six = await d.store.get('hk_owners', d.ids.owners[5].ownerId);
  assert.equal(ok(await d.B.call('getScorecard', six.coachId, { ownerId: six.id, stage: 'checkpoint_1' })).status, 'Agreed', '6: the coach scored Checkpoint 1');
  const log = ok(await as(5)('getRecord', { recordId: 'M4-E' })).rows.test_log;
  assert.deepEqual(log.map(r => r.backDated), [false, true], '6: a back-dated entry');
  assert.ok(home[5].current.standbyUntil, '6: a standby week');
  const test7 = ok(await as(6)('handoverView', {}));
  assert.deepEqual([test7.testId, test7.observed.length, test7.overrides.length, test7.daysLeft], ['H1', 2, 1, 7], '7: mid-test, seven of its ten days left');
  assert.equal(home[7].missions.find(m => m.missionId === 'M5').state, 'Confirmed', '8: Mission 5 confirmed');
  const m5h = ok(await as(7)('getRecord', { recordId: 'M5-H' }));
  assert.match(m5h.data.card_status, /^Adjusted/);
  assert.equal(m5h.data.adjusted_version_no, ok(await as(7)('getRecord', { recordId: 'M5-C' })).versionNo, '8: the Adjusted card is the newer version, not yet tested');
  assert.equal(home[7].missions.find(m => m.missionId === 'M6').state, 'Confirmed', '8: Mission 6 confirmed');
  assert.equal(ok(await as(7)('timelineView', {})).onFile, 2, '8: the second timeline instance opened Mission 7 (P20)');
  assert.equal(home[7].missions.find(m => m.missionId === 'M7').state, 'Confirmed', '8: Mission 7 confirmed');
  assert.deepEqual([ok(await as(7)('baselineView', {})).frozen.npr], ['6.6'], '8: the baseline frozen');
  assert.deepEqual([...new Set(home[8].current.missing.map(g => g.recordId))], ['M6-F', 'M6-G', 'M6-H'], '9: part way through Mission 6');
  assert.deepEqual([...new Set(home[9].current.missing.map(g => g.recordId))], ['M7-C', 'M7-D', 'M7-E', 'M7-F', 'M7-G', 'M7-I', 'M7-H'], '10: part way through Mission 7');
  assert.deepEqual([...new Set(home[7].current.missing.map(g => g.recordId))], ['M8-C', 'M8-D', 'M8-F', 'M8-G'], '8: part way through Mission 8');
  assert.deepEqual(home[10].missions.filter(m => ['M8', 'M9'].includes(m.missionId)).map(m => m.state), ['Confirmed', 'Open'], '11: Mission 8 confirmed');
  assert.equal(ok(await as(10)('loopsView', {})).loops.flatMap(l => l.deviations).length, 3, '11: three deviations in the window');
  const climb = ok(await as(10)('climbView', {}));
  assert.deepEqual([climb.sheet.status, climb.window.day, climb.progress.length], ['Locked', 1, 1], '11: Mission 9 locked, day 1 of the window');
  assert.deepEqual([...new Set(home[10].current.missing.map(g => g.recordId))], ['M9-I', 'M9-J'], '11: part way through Mission 9');
});
