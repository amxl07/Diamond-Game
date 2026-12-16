// The mission state machine through the one door: opening (P1, P3, P7, P9, P12, P13), submitting (P4, P8, P10, P11,
// P14), read-only under review (L15), resubmission (R1 to R7) and the locks that need the coach (L4, L5, L7, L11, L13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, run, register, anchor, entries, testRules } from './world.js';
import { doM1, doM2, doM3, doM4, through, review, pending, state, slot, scanRecord, contradiction, confirmEntries, bottleneckNote, FREEZE, DECLARE, PAIRS } from './journey.js';

const states = async w => Object.fromEntries(ok(await w.as('a')('home')).missions.map(m => [m.missionId, m.state]));
const gapRules = r => r.details?.gaps?.map(g => g.rule) || [];

test('P1 enrolment opens Mission 1; Missions 2 to 9 start Locked, and no date opens or closes a mission', async () => {
  const w = await world({ fresh: true });
  assert.deepEqual(await states(w), { M1: 'Open', M2: 'Locked', M3: 'Locked', M4: 'Locked', M5: 'Locked', M6: 'Locked', M7: 'Locked', M8: 'Locked', M9: 'Locked' });
  w.tick(120);
  assert.deepEqual(Object.values(await states(w)).filter(s => s === 'Open'), ['Open'], 'four months on, still only Mission 1 is open');
  const m2 = ok(await w.as('a')('getMission', { missionId: 'M2' }));
  assert.equal(m2.state, 'Locked');
});

test('P3 P7 P9 P12 P13 each mission opens only when the coach confirms the one before', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  refused(await a('saveRecord', { recordId: 'M2-B', values: { issues: [{ issue_line: 'x' }] } }), 'rule', /^P3 Mission 2 opens when your coach confirms Mission 1/);
  refused(await a('submitMission', { missionId: 'M2' }), 'rule', /^P3/);
  refused(await a('saveRecord', { recordId: 'M3-A', values: { flow_name: 'x' } }), 'rule', /^P7/);
  refused(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'x' } }), 'rule', /^P9/);
  await through(w, 'M1');
  assert.deepEqual([await state(w, 'M1'), await state(w, 'M2'), await state(w, 'M3')], ['Confirmed', 'Open', 'Locked']);
  refused(await a('submitMission', { missionId: 'M1' }), 'rule', /submitted already/);
  refused(await a('saveRecord', { recordId: 'M3-A', values: { flow_name: 'x' } }), 'rule', /^P7 Mission 3 opens when your coach confirms Mission 2/);
  const w2 = await world({ fresh: true });
  await through(w2, 'M4');
  assert.deepEqual(Object.values(await states(w2)), ['Confirmed', 'Confirmed', 'Confirmed', 'Confirmed', 'Open', 'Locked', 'Locked', 'Locked', 'Locked'], 'P12: Mission 5 opens on M4-H Confirmed');
  refused(await w2.as('a')('submitMission', { missionId: 'M5' }), 'rule', /^P17 Mission 5 is not ready to submit/);
  refused(await w2.as('a')('submitMission', { missionId: 'M6' }), 'rule', /^P18 Mission 6 opens when your coach confirms Mission 5\./); // Mission 6 is in the app (Phase 9)
  refused(await w2.as('a')('submitMission', { missionId: 'M7' }), 'rule', /^P20 Mission 7 opens when your coach confirms Mission 6/); // Mission 7 is in the app (Phase 9)
  refused(await w2.as('a')('submitMission', { missionId: 'M8' }), 'rule', /^P22 Mission 8 opens when your coach confirms Mission 7\./); // Mission 8 is in the app (Phase 9)
  refused(await w2.as('a')('submitMission', { missionId: 'M9' }), 'rule', /^P24 Mission 9 opens when your coach confirms Mission 8\./); // every mission is in the app (Phase 9)
});

test('P13 K6 no sequence of calls reaches Mission 2 Open without Mission 1 Confirmed', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const stillLocked = async () => assert.equal(await state(w, 'M2'), 'Locked');
  await doM1(a);
  // Nobody else can move it: not the coach, not the admin, not owner B, and no function sets a state.
  for (const [who, fn, args] of [['a', 'submitMission', { missionId: 'M2' }], ['a', 'resubmitMission', { missionId: 'M1' }], ['a', 'requestStandby', { missionId: 'M2', note: 'x' }],
    ['a', 'saveRecord', { recordId: 'M1-F', values: { status: 'Confirmed' } }], ['admin', 'saveCoachRecord', { submissionId: 'x', status: 'Confirmed' }],
    ['asha', 'saveRecord', { recordId: 'M1-B', ownerId: 'own_a', values: {} }], ['b', 'submitMission', { missionId: 'M1', ownerId: 'own_a' }],
    ['a', 'setState', { missionId: 'M2', state: 'Open' }]]) {
    assert.equal((await w.as(who)(fn, args)).ok, false, `${who} ${fn}`);
    await stillLocked();
  }
  ok(await a('submitMission', { missionId: 'M1' }));
  await stillLocked();
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'S1-02 reads as a summary. Write their words.' });
  await stillLocked();
  ok(await a('resubmitMission', { missionId: 'M1' }));
  await stillLocked();
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'Still a summary.' });
  await stillLocked();
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R4/);
  await stillLocked();
  const hk = await w.store.find('hk_missions', { ownerId: 'own_a', missionId: 'M2' });
  assert.equal(hk.length, 0, 'Mission 2 has never been written: it reads as Locked');
});

test('P14 a Mission 1 submission is refused until five fires, the boundary, a register of 8, the Scan Plan and three scans with entries exist', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const missing = async () => refused(await a('submitMission', { missionId: 'M1' }), 'rule', /^P14 Mission 1 is not ready to submit/).details.gaps;
  let gaps = await missing();
  assert.deepEqual([...new Set(gaps.map(g => g.recordId))].sort(), ['M1-A', 'M1-B', 'M1-C', 'M1-D1', 'M1-D2', 'M1-E']);
  assert.ok(gaps.every(g => g.rule === 'P14' && g.message));
  await doM1(a, { scans: [1, 2] });
  assert.deepEqual((await missing()).map(g => g.message).sort(), [
    'Pain Scan Entries (scan 3): not started.', 'Pain Scan Record (scan 3): not started.', 'Scan Plan (slot 3): not started.']);
  // A fire with a gap; a scan with two entries of three. F1: the flags on the first fire never block.
  const fire = ok(await a('getRecord', { recordId: 'M1-A' })).rows.fires[0];
  ok(await a('editRow', { recordId: 'M1-A', table: 'fires', rowId: fire.rowId, values: { what_happened: 'The lazy dispatch clerk Suresh lost ₹ 2 lakh', seat_involved: '' } }));
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 3, values: slot(3) }));
  ok(await a('saveRecord', { recordId: 'M1-D1', instance: 3, values: scanRecord(3) }));
  ok(await a('saveRecord', { recordId: 'M1-D2', instance: 3, values: { entries: entries().slice(0, 2) } }));
  gaps = await missing();
  assert.deepEqual(gaps.map(g => g.message.replace(/: complete .*/, ': complete …')).sort(), [
    'Fires as Facts: Fire 1: complete …', 'Fires as Facts: Fires: 5 complete needed, 4 so far.',
    'Pain Scan Entries (scan 3): Entries: 3 complete needed, 2 so far.']);
  assert.equal(gaps[0].recordId, 'M1-A');
  assert.equal(gaps[0].rowId, fire.rowId);
  ok(await a('addRow', { recordId: 'M1-D2', instance: 3, table: 'entries', values: entries()[2] }));
  ok(await a('editRow', { recordId: 'M1-A', table: 'fires', rowId: fire.rowId, values: { seat_involved: 'Dispatch clerk' } }));
  const flagged = ok(await a('getRecord', { recordId: 'M1-A' })).flagsOpen.map(f => f.key).sort();
  assert.deepEqual(flagged, ['custom:fact', 'money_figure', 'private_name', 'verdict_word']);
  const out = ok(await a('submitMission', { missionId: 'M1' }));
  assert.equal(out.mission.state, 'Submitted');
  assert.equal(out.submission.submissionNo, 1);
  assert.equal(out.submission.recordRefs.length, 3 + 3 * 3);
});

test('L15 submitted work is read-only under review; after Confirmed a change is a new version beside the one submitted', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  const sub = ok(await a('submitMission', { missionId: 'M1' })).submission;
  const fires = ok(await a('getRecord', { recordId: 'M1-A' }));
  refused(await a('saveRecord', { recordId: 'M1-B', values: { exclusions: 'Changed' } }), 'rule', /^L15 Mission 1 is with your coach/);
  refused(await a('editRow', { recordId: 'M1-A', table: 'fires', rowId: fires.rows.fires[0].rowId, values: { seat_involved: 'x' } }), 'rule', /^L15/);
  refused(await a('confirmEntry', { instance: 1, rowId: ok(await a('getRecord', { recordId: 'M1-D2', instance: 1 })).rows.entries[0].rowId }), 'rule', /^L15/);
  refused(await a('withdrawRow', { recordId: 'M1-C', table: 'register', rowId: 'r1', reason: 'x' }), 'rule', /^L15/);
  assert.equal(fires.versionNo, 1, 'the submission took version 1 of every record');
  await review(w, 'M1');
  // Mission 1 is Confirmed: catch-up work goes on (HK-19), and the coach's version stays as submitted.
  const changed = ok(await a('saveRecord', { recordId: 'M1-B', values: { exclusions: 'The trading arm and the warehouse' } }));
  assert.equal(changed.versionNo, 2);
  const versions = ok(await a('listVersions', { recordId: 'M1-B' }));
  assert.equal(versions[0].data.exclusions, 'The trading arm');
  assert.equal(sub.recordRefs.find(r => r.recordId === 'M1-B').versionId, versions[0].id);
});

test('L1 P6 a Pain Scan record needs its Scan Plan slot Agreed with consent recorded, and consent confirmed, also for catch-up scans', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }), 'rule', /^L1 E3 Pain Scan S1 needs Scan Plan slot 1/);
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 1, values: { ...slot(1), consent_status: 'Not yet asked', consent_recorded: false } }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }), 'rule', /^L1/);
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 1, values: { consent_status: 'Agreed' } }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }), 'rule', /^L1/, 'Agreed, but consent not recorded');
  ok(await a('saveRecord', { recordId: 'M1-E', instance: 1, values: { consent_recorded: true } }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: { ...scanRecord(1), consent_confirmed: false } }), 'rule', /^L1 Confirm that they agreed/);
  ok(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: { consent_confirmed: false } }), 'rule', /^L1/);
  // A catch-up scan, made once Mission 1 is Confirmed and Mission 2 is open, follows the same rule (P6).
  const w2 = await world(), b = w2.as('a');
  await w2.store.update('hk_missions', 'hkm_own_a_M1', { state: 'Confirmed' });
  ok(await b('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  refused(await b('saveRecord', { recordId: 'M1-D1', instance: 2, values: scanRecord(2) }), 'rule', /^L1 E3 Pain Scan S2/);
  ok(await b('saveRecord', { recordId: 'M1-E', instance: 2, values: slot(2) }));
  ok(await b('saveRecord', { recordId: 'M1-D1', instance: 2, values: scanRecord(2) }));
});

test('P4 a Mission 2 submission needs at least two confirmed Pain Scan records', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  // Only scan 1's entries confirmed: the contradictions come from scan 1 alone.
  await doM2(a, { scans: [1], pairs: [['S1-01', 'S1-02'], ['S1-02', 'S1-03'], ['S1-01', 'S1-03']] });
  const r = refused(await a('submitMission', { missionId: 'M2' }), 'rule', /^P4 Mission 2 is not ready to submit\. Mission 2 needs at least two confirmed Pain Scan records\. You have 1\./);
  assert.deepEqual(gapRules(r), ['P4']);
  await confirmEntries(a, [2]);
  ok(await a('submitMission', { missionId: 'M2' }));
});

test('P14 Mission 2 needs three contradictions, or fewer with a note to the coach (D4-3)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a, { pairs: PAIRS.slice(0, 2) });
  refused(await a('submitMission', { missionId: 'M2' }), 'rule', /three contradictions, or fewer with a note to your coach saying why\. You have 2\./);
  const home = ok(await a('home')).current;
  assert.equal(home.canSubmit, true, 'a note resolves it, so the owner can submit');
  assert.ok(home.missing.every(g => g.noteResolves));
  const sub = ok(await a('submitMission', { missionId: 'M2', ownerNote: 'Only two pairs held up; the third scan was cut short.' })).submission;
  assert.equal(sub.ownerNoteToCoach, 'Only two pairs held up; the third scan was cut short.');
});

test('L4 every Structural Issue needs a complete evidence chain before Mission 2 is submitted or the Anchor locked', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a);
  ok(await a('addRow', { recordId: 'M2-B', table: 'issues', values: { issue_line: 'Month-end orders have no cut-off', distinct_situations: 'Month end', recurrence_confirmed: 'Yes' } }));
  const r = refused(await a('submitMission', { missionId: 'M2' }), 'rule', /^L4 Mission 2 is not ready to submit\. Structural Issue SI2 has no complete link in the evidence chain/);
  assert.deepEqual(gapRules(r), ['L4']);
  ok(await a('addRow', { recordId: 'M2-C', table: 'chain', values: { issue_id: 'SI2', contradiction_id: 'C2' } }));
  ok(await a('submitMission', { missionId: 'M2' }));
});

test('L5 L7 only the owner locks the Anchor, once the coach\'s four-question test has passed and the owner\'s checks pass', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a);
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your coach runs the four-question test/);
  ok(await a('submitMission', { missionId: 'M2' }));
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your coach is reviewing Mission 2/);
  const sid = await pending(w, 'M2');
  ok(await w.as('asha')('saveCoachRecord', { submissionId: sid, checks: { four_question_test_q1: 'pass', four_question_test_q2: 'pass', four_question_test_q3: 'pass', four_question_test_q4: 'pass' } }));
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5/, 'four passes in a draft are not the test: the coach has not decided');
  await review(w, 'M2', { status: 'Needs resubmission', checks: { four_question_test_q3: 'fix' }, coachFeedback: 'The sentence names a solution: a written rule.' });
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your coach's four-question test has not passed yet: Four-question test, Q3/);
  ok(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'Nobody owns the dispatch date of an urgent order' } }));
  ok(await a('resubmitMission', { missionId: 'M2' }));
  await review(w, 'M2');
  // The coach and the admin cannot lock it; the owner must type the declaration; every readiness check must pass.
  refused(await w.as('asha')('lockAnchor', { ownerId: 'own_a', declaration: DECLARE }), 'role');
  refused(await w.as('admin')('lockAnchor', { ownerId: 'own_a', declaration: DECLARE }), 'role');
  refused(await a('lockAnchor', { declaration: '' }), 'input', /^L5 Type the declaration: “I name this Anchor in my own words\.”/);
  refused(await a('lockAnchor', { declaration: 'I agree' }), 'input', /^L5 Type the declaration/);
  ok(await a('saveRecord', { recordId: 'M2-F', values: { mistake_too_broad: 'Yes', truth_check_done: false } }));
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /^L5 Your Anchor is not ready to lock\. Not ready: a common mistake is not answered “No”; the truth check is not done\./);
  ok(await a('saveRecord', { recordId: 'M2-F', values: { mistake_too_broad: 'No', truth_check_done: true } }));
  const locked = ok(await a('lockAnchor', { declaration: '  i name this anchor in my own words ' }));
  assert.equal(locked.data.lock_status, 'Locked');
  assert.equal(locked.data.locked_declaration, 'i name this anchor in my own words');
  assert.equal(locked.notice, 'Locking means that for this round you stop adding scans and stop looking for other Anchors.', 'L7');
  refused(await a('lockAnchor', { declaration: DECLARE }), 'rule', /locked already/);
  refused(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'A quiet edit' } }), 'rule', /^L6/);
});

test('P8 X1 a Mission 3 submission needs the Anchor locked, and not the coach\'s lock verified tick', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  await doM2(a);
  ok(await a('submitMission', { missionId: 'M2' }));
  await review(w, 'M2');
  await doM3(w, a); // a ready-to-lock Anchor is enough to work in the session
  const r = refused(await a('submitMission', { missionId: 'M3' }), 'rule', /^P8 Mission 3 is not ready to submit\. Lock your Anchor before you submit Mission 3/);
  assert.deepEqual(gapRules(r), ['P8']);
  ok(await a('lockAnchor', { declaration: DECLARE }));
  const m2g = (await w.store.find('hk_coach_records', { ownerId: 'own_a', missionId: 'M2' }))[0];
  assert.equal(m2g.lockVerified, false);
  ok(await a('submitMission', { missionId: 'M3' }));
});

test('P14 HK-55 Mission 3 needs the flow, the orders traced, five events, the pairs and the Bottleneck Note; not a scorecard from the owner', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a, { orders: [1], note: bottleneckNote({ status: 'Named' }) });
  const r = refused(await a('submitMission', { missionId: 'M3' }), 'rule');
  assert.deepEqual(r.details.gaps.map(g => g.message).sort(), [
    'Order traces: three orders, or fewer with a note to your coach saying why. You have 1.']);
  // A Named bottleneck needs two incidents; "Not yet clustered" is honest and passes.
  ok(await a('withdrawRow', { recordId: 'M3-E', table: 'pairs', rowId: 'r1', reason: 'Not the same weakness after all' }));
  ok(await a('addRow', { recordId: 'M3-E', table: 'pairs', values: { event_id_a: 'O1-E1', event_id_b: 'O1-E2', same_weakness: 'No', reason: 'Different stages' } }));
  const named = refused(await a('submitMission', { missionId: 'M3', ownerNote: 'One order so far: the other two are still open.' }), 'rule');
  assert.ok(named.details.gaps.some(g => /a bottleneck needs at least two incidents/.test(g.message)));
});

test('P10 a Mission 4 submission needs a Bottleneck Note that is Named with at least two incidents', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M2');
  await doM3(w, a, { note: { status: 'Not yet clustered', forced_pattern_check: true } });
  ok(await a('submitMission', { missionId: 'M3' }));
  await review(w, 'M3'); // K7: an honest "Not yet clustered" is not a fix on its own
  assert.equal(await state(w, 'M4'), 'Open');
  // No test start date and no test log (P10); the rest of the session's work goes on.
  refused(await a('saveRecord', { recordId: 'M4-D', values: testRules() }), 'rule', /^P10 No test can start until your Bottleneck Note is Named, with at least two incidents/);
  ok(await a('saveRecord', { recordId: 'M4-D', values: { ...testRules(), test_start_date: null } }));
  refused(await a('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-07') }), 'rule', /^P10/);
  const r = refused(await a('submitMission', { missionId: 'M4' }), 'rule', /^P14 P10 /);
  assert.ok(r.details.gaps.some(g => g.rule === 'P10' && /A test needs a Bottleneck Note that is Named, with at least two incidents/.test(g.message)));
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 /);
});

test('P11 L13 Mission 4: Did not hold needs a Failure Note with a revised Version B, and that completes the mission', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08', { owner_rescue: 'Yes', rescue_note: 'I set the date myself' }), run('2026-12-09')] });
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 .*Did not hold.*Failure Note/);
  let r = refused(await a('submitMission', { missionId: 'M4' }), 'rule', /^P11 .*Did not hold: write the Failure Note/);
  // L13: the Failure Note is always allowed on Did not hold. Version 2 of Version B is the revised, untested one.
  ok(await a('saveRecord', { recordId: 'M4-G', values: { what_broke: 'The 2 pm cut-off was not known to the night shift', where_owner_stepped_in: 'Run R2', what_i_would_change: 'Post the cut-off at the desk', revised_version_no: 2 } }));
  r = refused(await a('submitMission', { missionId: 'M4' }), 'rule', /^P11 .*Save the revised Version B first/);
  ok(await a('saveRecord', { recordId: 'M4-A', values: { line2_smallest_change: 'The dispatch desk sets the date for urgent orders using a 2 pm cut-off posted at the desk' } }));
  const done = ok(await a('submitMission', { missionId: 'M4' }));
  assert.equal(done.mission.state, 'Submitted');
  await review(w, 'M4'); // K7: an honest Did not hold is not a fix on its own
  assert.equal(await state(w, 'M5'), 'Open', 'P12: an honest failure note with a revised version opens Mission 5');
});

test('P11 L11 Mission 4: Held needs the freeze, with the typed declaration; only the owner freezes', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a);
  refused(await a('submitMission', { missionId: 'M4' }), 'rule', /^P11 .*Held: freeze your workflow/);
  refused(await w.as('asha')('freezeWorkflow', { ownerId: 'own_a', declaration: FREEZE }), 'role');
  refused(await a('freezeWorkflow', { declaration: 'Frozen' }), 'input', /^L11 Type the declaration: “This is now my official way of working\.”/);
  const g = ok(await a('freezeWorkflow', { declaration: FREEZE }));
  assert.equal(g.data.status, 'Frozen');
  assert.equal(g.data.freeze_declaration, FREEZE);
  assert.equal(g.data.chain_complete, true);
  refused(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'x' } }), 'rule', /^L12/);
  ok(await a('submitMission', { missionId: 'M4' }));
});

test('P11 Mission 4: too few runs can be submitted with a note to the coach, never invented', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08')] });
  refused(await a('freezeWorkflow', { declaration: FREEZE }), 'rule', /^L11 .*Too few runs to say/);
  refused(await a('submitMission', { missionId: 'M4' }), 'rule', /^P11 .*2 real runs, fewer than 3\. Submit after a standby week, or with a note/);
  ok(await a('submitMission', { missionId: 'M4', ownerNote: 'Only two urgent orders came in this week.' }));
});

test('R1 R3 K5 one resubmission per mission: it is submission 2, with its own coach record and resubmission count 1', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R1 You can resubmit Mission 1 once, after your coach asks for changes/);
  ok(await a('submitMission', { missionId: 'M1' }));
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R1/);
  const first = await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'Scan 2 has no feel entry.' });
  assert.equal(first.resubmissionCount, 0);
  refused(await a('submitMission', { missionId: 'M1' }), 'rule', /^R1 Your coach asked for changes/);
  const sub2 = ok(await a('resubmitMission', { missionId: 'M1' }));
  assert.equal(sub2.submission.submissionNo, 2);
  assert.equal(sub2.mission.state, 'Resubmitted');
  const sid = await pending(w, 'M1');
  refused(await w.as('asha')('saveCoachRecord', { submissionId: sid, checks: {}, status: 'Confirmed' }), 'rule', /^K1/, 'R3: the coach answers every check again');
  const second = ok(await w.as('asha')('saveCoachRecord', { submissionId: sid, checks: Object.fromEntries(Object.keys(first.checks).map(k => [k, 'pass'])), status: 'Confirmed', resubmissionCount: 0, resubmission_count: 0 }));
  assert.equal(second.resubmissionCount, 1, 'K5: system-managed');
  const records = await w.store.find('hk_coach_records', { ownerId: 'own_a', missionId: 'M1' });
  assert.deepEqual(records.map(r => [r.submissionNo, r.status]).sort(), [[1, 'Needs resubmission'], [2, 'Confirmed']]);
  assert.equal(await state(w, 'M2'), 'Open');
});

test('R2 the resubmission window is 7 days from the coach\'s feedback; after it closes the admin sees the case', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  w.tick(2);
  await review(w, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice.' });
  const home = ok(await a('home')).current;
  assert.equal(home.resubmissionDueOn, '2026-12-13');
  assert.match(home.nextAction, /resubmit by 2026-12-13/);
  assert.deepEqual(ok(await w.as('admin')('resubmissionCases')), []);
  w.tick(8);
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R2 The resubmission window closed on 2026-12-13\. It is 7 days from your coach's feedback\./);
  const cases = ok(await w.as('admin')('resubmissionCases'));
  assert.deepEqual(cases.map(c => [c.ownerId, c.missionId, c.rule]), [['own_a', 'M1', 'R2']]);
  refused(await a('resubmissionCases'), 'role');
});

test('R4 after a second Needs resubmission the owner cannot resubmit, the next mission stays locked, and the admin sees the case', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'S2-01 is a summary.' });
  ok(await a('resubmitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { notes_verbatim: 'fix' }, coachFeedback: 'S2-01 is still a summary.' });
  const home = ok(await a('home'));
  assert.equal(home.current.state, 'Needs resubmission');
  assert.equal(home.current.final, true);
  assert.equal(home.current.canResubmit, false);
  assert.match(home.current.nextAction, /programme team/);
  refused(await a('resubmitMission', { missionId: 'M1' }), 'rule', /^R4 You have used your one resubmission for Mission 1/);
  refused(await a('saveRecord', { recordId: 'M1-D2', instance: 2, values: { entries: [] } }), 'rule', /^R4/);
  assert.equal(await state(w, 'M2'), 'Locked');
  assert.deepEqual(ok(await w.as('admin')('resubmissionCases')).map(c => [c.ownerId, c.missionId, c.rule, c.final]), [['own_a', 'M1', 'R4', true]]);
});

test('R7 after Needs resubmission only what the coach marked can change; locked items stay locked; no runs are added', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { fires_are_observations: 'fix' }, coachFeedback: 'Fire 3 has no date.' });
  refused(await a('saveRecord', { recordId: 'M1-B', values: { exclusions: 'x' } }), 'rule', /^R7 A resubmission fixes what your coach marked\. Engagement Boundary was not marked\. You can change: Fires as Facts\./);
  const fires = ok(await a('getRecord', { recordId: 'M1-A' }));
  ok(await a('editRow', { recordId: 'M1-A', table: 'fires', rowId: fires.rows.fires[2].rowId, values: { what_happened: 'Order 4473 left on 14 November, two days late.' } }));
  const home = ok(await a('home')).current;
  assert.deepEqual(home.marked.map(m => m.recordId), ['M1-A']);

  // Mission 4: a locked item stays locked, and no runs are added without a standby week.
  const w4 = await world({ fresh: true }), a4 = w4.as('a');
  await through(w4, 'M3');
  await doM4(a4);
  ok(await a4('freezeWorkflow', { declaration: FREEZE }));
  ok(await a4('submitMission', { missionId: 'M4' }));
  await review(w4, 'M4', { status: 'Needs resubmission', checks: { rescue_log_honest: 'flag', version_b_traceable: 'fix' }, coachFeedback: 'R2 has no note of what happened.' });
  refused(await a4('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'x' } }), 'rule', /^L12/);
  refused(await a4('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-10') }), 'rule', /^R7 .*adds no runs to the Test Log, except in a standby week/);
  const log = ok(await a4('getRecord', { recordId: 'M4-E' }));
  ok(await a4('editRow', { recordId: 'M4-E', table: 'test_log', rowId: log.rows.test_log[1].rowId, values: { note: 'The dispatch desk set the date at 1 pm' } }));
  refused(await a4('saveRecord', { recordId: 'M4-F', values: { q2_anyone_bypassed: 'x' } }), 'rule', /^R7/);
});

test('R6 D4-3 the owner\'s note to the coach goes with the submission and is flagged for staff names and money, never refused', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  const sub = ok(await a('submitMission', { missionId: 'M1', ownerNote: 'Suresh Kumar missed scan 3, which cost ₹ 2 lakh in delays.' })).submission;
  assert.deepEqual(sub.noteFlags.map(f => f.key).sort(), ['money_figure', 'private_name']);
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  assert.equal(view.submission.ownerNoteToCoach, 'Suresh Kumar missed scan 3, which cost ₹ 2 lakh in delays.');
  const w2 = await world({ fresh: true });
  await doM1(w2.as('a'));
  refused(await w2.as('a')('submitMission', { missionId: 'M1', ownerNote: 42 }), 'input', /text/);
});

test('V8 L16 a coach cannot change owner records or submit for them; an owner cannot write a coach record', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  for (const fn of ['saveRecord', 'submitMission', 'resubmitMission', 'requestStandby', 'confirmEntry', 'home'])
    refused(await w.as('asha')(fn, { ownerId: 'own_a', recordId: 'M1-B', missionId: 'M1', values: {} }), 'role');
  const sub = ok(await a('submitMission', { missionId: 'M1' })).submission;
  for (const fn of ['saveCoachRecord', 'startReview', 'reviewView', 'queue'])
    refused(await a(fn, { submissionId: sub.id, status: 'Confirmed' }), 'role');
  refused(await a('saveRecord', { recordId: 'M1-F', values: { status: 'Confirmed' } }), 'role', /L16/);
});

test('L13 R7 a Failure Note and its revised Version B are always allowed on Did not hold, also in a resubmission', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07'), run('2026-12-08', { owner_rescue: 'Yes', rescue_note: 'I set the date myself' }), run('2026-12-09')] });
  ok(await a('saveRecord', { recordId: 'M4-G', values: { what_broke: 'The cut-off was not known', where_owner_stepped_in: 'Run R2', what_i_would_change: 'Post the cut-off', revised_version_no: 2 } }));
  ok(await a('saveRecord', { recordId: 'M4-A', values: { line2_smallest_change: 'The dispatch desk sets the date using a 2 pm cut-off posted at the desk' } }));
  ok(await a('submitMission', { missionId: 'M4' }));
  await review(w, 'M4', { status: 'Needs resubmission', checks: { four_questions_answered: 'fix' }, coachFeedback: 'Q2 does not match R2 in the log.' });
  ok(await a('saveRecord', { recordId: 'M4-F', values: { q2_anyone_bypassed: 'Yes: on R2 I set the date myself' } }));
  ok(await a('saveRecord', { recordId: 'M4-G', values: { what_i_would_change: 'Post the cut-off, and tell the night shift' } }), 'not marked, but the Failure Note follows the result');
  ok(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch desk, day and night shifts' } }), 'the revised Version B too');
  refused(await a('saveRecord', { recordId: 'M4-C', values: { handover_checks: [] } }), 'rule', /^R7/);
  ok(await a('resubmitMission', { missionId: 'M4' }));
});

test('P14 HK-16 HK-57 every required_when condition in the Mission records in the app has a reading; the rest are the import\'s pending list', async () => {
  const { RECORDS, IN_SCOPE } = await import('../src/config/programme.js');
  const { whenOf } = await import('../src/engine/complete.js');
  const { build } = await import('../../../scripts/hackathon/import-spec.mjs');
  const conditions = Object.values(RECORDS).filter(d => d.store === 'records').flatMap(d => d.fields.filter(f => f.required_when).map(f => [d, f]));
  const inApp = conditions.filter(([d]) => IN_SCOPE.includes(d.mission));
  assert.ok(inApp.length >= 20);
  for (const [d, f] of inApp) assert.equal(typeof whenOf(d, f), 'function', `${d.record}.${f.name}: “${f.required_when}”`);
  const unread = conditions.filter(([d, f]) => !whenOf(d, f)).map(([d, f]) => `${d.record}.${f.name}: "${f.required_when}"`);
  assert.deepEqual(unread.sort(), [...build().summary.pending].sort());
});
