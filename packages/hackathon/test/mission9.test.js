// Mission 9 (Climb), from the client's field dictionary and coach record M9-N (HK-57, HK-62), mapped to the Bonus 6
// worksheets B6L1, B6L2, B6_D3V3, B6L4 and B6L5, and D3V5 for Diamond Interest, in spec/hackathon/derived/M9: the ideas,
// one initiative and the gate, the sheet and card locked together, the window and its logs, the pace review and the
// result. No final scorecard (HK-65) and no award record (HK-63). Tests are named by his rule IDs and check names.
// Every business and person here is invented (illustrative).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { through, review, state, checksOf, doM9, ideas, initiative, gate, sheet, card, LOCK, windowRules, progress, strain, paceReview, result9 } from './journey.js';
import { RECORDS, missionRecords } from '../src/config/programme.js';
import { coachDef } from '../src/engine/missions.js';

// Owner A with Mission 8 Confirmed, so Mission 9 is Open (P24).
async function m9World() {
  const w = await world({ fresh: true });
  await through(w, 'M8');
  return w;
}
const rec = (a, recordId) => a('getRecord', { recordId }).then(ok);
const gapsOf = async a => refused(await a('submitMission', { missionId: 'M9' }), 'rule').details.gaps;
const messages = async a => (await gapsOf(a)).map(g => g.message);
const has = (list, m) => assert.ok(list.includes(m), m + '\n---\n' + list.join('\n'));

test('P24 P26 U5 U6 HK-63 HK-65 Mission 9 opens on M8-H Confirmed; until the gate decides, a submission asks only for the ideas, the initiative and the gate', async () => {
  const w = await m9World(), a = w.as('a');
  assert.equal(await state(w, 'M9'), 'Open');
  const m = ok(await a('getMission', { missionId: 'M9' }));
  assert.equal(m.name, 'Climb');
  assert.deepEqual(m.records.map(r => r.title), ['Ideas and Principle Check', 'Initiative Statement', 'The Gate', 'Initiative Lock Sheet', 'Rollback Trigger Card', 'Window Rules',
    'Progress Log', 'Strain Log', 'Pace Review', 'Result Record', 'Diamond Interest', 'Mission 9 Coach Confirmation']);
  assert.ok(!missionRecords('M9').some(d => ['M9-K', 'M9-L'].includes(d.record)), 'no final scorecard, no award record');
  const r = refused(await a('submitMission', { missionId: 'M9' }), 'rule', /^P26 Mission 9 is not ready to submit\./);
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.recordId]), [['P26', 'M9-A'], ['P26', 'M9-B'], ['P26', 'M9-C']]);
  assert.ok(!JSON.stringify(m).includes('Admission Gate'), 'U5: the gate, never "Admission Gate"');
});

test('L44 L47 A9 one initiative: a deliberate change under one driver, from a source record; a problem, a result with no change and two drivers are flagged; versions until the lock', async () => {
  const w = await m9World(), a = w.as('a');
  const b = ok(await a('saveRecord', { recordId: 'M9-B', values: initiative({ initiative_text: 'Freight costs keep slipping', profit_driver: 'Direct costs and price', source_ref: null, problem_not_initiative_check: 'No' }) }));
  const keys = b.flagsOpen.map(f => `${f.field}:${f.key}`);
  assert.ok(keys.includes('initiative_text:custom:init') && keys.includes('profit_driver:custom:drv'), keys.join());
  const list = await messages(a);
  has(list, 'Initiative Statement: fill in “Which leak, improvement or record, in a few words”.');
  has(list, 'Initiative Statement: Rewrite your sentence as a deliberate change you will build, then answer Yes.');
  ok(await a('saveRecord', { recordId: 'M9-B', values: initiative() }));
  assert.equal((await rec(a, 'M9-B')).versionNo, 2, 'every save a version until the lock (A9)');
  refused(await a('getRecord', { recordId: 'M9-B', instance: 2 }), 'input', /one record/);
  assert.ok(RECORDS['M9-B'].versioned && !RECORDS['M9-B'].instance, 'L47: one initiative');
});

test('L43 P26 the gate: five questions with their evidence; a "No" to question 4 with no note is flagged; "Not yet" with the question that stopped it completes the mission, and the sheet waits', async () => {
  const w = await m9World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M9-A', values: ideas() }));
  ok(await a('saveRecord', { recordId: 'M9-B', values: initiative() }));
  const g = ok(await a('saveRecord', { recordId: 'M9-C', values: gate({ q4_note: null, decision: 'Not yet' }) }));
  assert.ok(g.flagsOpen.some(f => f.field === 'q4_emotional_push' && f.key === 'q4_no_note' && /A quick No\?/.test(f.message)), 'flagged, never blocked');
  assert.equal(g.data.sheet_status, 'Waiting');
  has(await messages(a), 'The Gate: fill in “If Not yet: the number of the question that stopped it (1 to 5)”.');
  refused(await a('saveRecord', { recordId: 'M9-C', values: { stopped_by_question: 6 } }), 'input', /from 1 to 5/);
  ok(await a('saveRecord', { recordId: 'M9-C', values: { stopped_by_question: 3 } }));
  ok(await a('saveRecord', { recordId: 'M9-D', values: sheet() }));
  assert.equal((await rec(a, 'M9-D')).data.status, 'Waiting');
  refused(await a('lockInitiative', { declaration: LOCK }), 'rule', /^L43 The gate said not yet, so the sheet waits: not locked and not rewritten\./);
  ok(await a('submitMission', { missionId: 'M9' })); // the honest "not yet" completes the mission (P26)
});

test('P24 L45 L48 F13 A14 A11 the lock sheet: three numbers from records, never memory, a first review on a day of the window; its foundation cited; the frozen baseline cited, never recalculated', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a, { lock: false });
  const d = await rec(a, 'M9-D');
  assert.deepEqual(d.rows.numbers.map(r => [r.data.kind, r.data.starting_value, r.data.expected_direction, r.data.first_review]),
    [['Performance', 1200, 'Down', 3], ['Health', 6, 'Down', 2], ['Learning', 0, 'Up', 2]]);
  assert.equal(d.linked[d.data.anchor_ref].title, 'Anchor Draft and Lock');
  assert.equal(d.data.flow_ref, 1, 'the flow kept in Mission 6');
  assert.equal(d.linked[d.data.baseline_ref].data.verified_npr, '6.6');
  assert.equal(d.linked.SC2.data.seat_role, 'The Sales Coordinator');
  assert.equal(d.data.status, 'Draft');
  refused(await a('saveRecord', { recordId: 'M9-D', values: { numbers: [{ rowId: 'r1', first_review: 11 }] } }), 'input', /from 1 to 10/);
  refused(await a('saveRecord', { recordId: 'M9-D', values: { numbers: [{ rowId: 'r1', first_review: '2026-12-10' }] } }), 'input');
  refused(await a('saveRecord', { recordId: 'M9-D', values: { seat_ref: 'SC9' } }), 'input', /^A11 .*“SC9” is not in your Seat Cards/);
  ok(await a('saveRecord', { recordId: 'M9-D', values: sheet({ Health: { starting_value_source: 'My memory of last week' } }) }));
  has(await messages(a), 'Initiative Lock Sheet: Health: the starting value comes from a record, never from memory. “Memory” is refused.');
  const r = refused(await a('lockInitiative', { declaration: LOCK }), 'rule', /^L45 Your sheet and card are not ready to lock\./);
  assert.ok(r.details.gaps.some(g => g.rule === 'F13'));
  ok(await a('saveRecord', { recordId: 'M9-D', values: sheet() }));
  assert.equal(ok(await w.as('admin')('getRecord', { recordId: 'M9-D', ownerId: 'own_a' })).rows.numbers[0].data.starting_value, undefined, 'V14: private');
  // P24: with the baseline unfrozen (a coach-directed reissue), nothing can be locked.
  ok(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M7-H', reason: 'Order 4614\'s delivery paper was found' }));
  refused(await a('lockInitiative', { declaration: LOCK }), 'rule', /^P24 You can lock your numbers only once your baseline is frozen/);
  assert.ok(!RECORDS['M9-D'].fields.some(f => /npr|percent/.test(f.name)), 'L48: the number is not recalculated here');
});

test('L45 L46 R9 F14 the sheet and card lock together, by the owner only, with the typed declaration; afterwards a change is a dated note, never an edit, and an attempted edit is kept for the coach', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a, { lock: false });
  refused(await a('addSheetNote', { kind: 'Health', what: 'x', why: 'y' }), 'rule', /^L46 A dated note is for after the lock\. Before it, change the sheet itself\./);
  refused(await w.as('asha')('lockInitiative', { declaration: LOCK, ownerId: 'own_a' }), 'role');
  refused(await a('lockInitiative', { declaration: 'Locked' }), 'input', /^L45 Type the declaration: “These numbers and this trigger are locked before I begin\. I will not rewrite them\.”/);
  const d = ok(await a('lockInitiative', { declaration: LOCK }));
  assert.deepEqual([d.data.status, d.data.lock_declaration, !!d.data.lock_timestamp, d.lock.kind], ['Locked', LOCK, true, 'initiative']);
  assert.equal((await rec(a, 'M9-E')).data.locked_with_sheet, true);
  for (const [recordId, values] of [['M9-D', { numbers: [{ rowId: 'r1', starting_value: 1000 }] }], ['M9-E', { condition_number: 5 }], ['M9-B', { profit_driver: 'Price' }], ['M9-C', { q1_evidence: 'x' }]])
    refused(await a('saveRecord', { recordId, values }), 'rule', /^L46 Your sheet and card are locked\. A change is a dated note on the number, never an edit\./);
  refused(await a('lockInitiative', { declaration: LOCK }), 'rule', /^L46 Your sheet and card are locked already\./);
  const n = ok(await a('addSheetNote', { kind: 'Health', what: 'The count includes rates for samples', why: 'Samples are not orders' }));
  assert.deepEqual([n.no, n.date, n.kind], [1, '2026-12-04', 'Health']);
  assert.equal((await rec(a, 'M9-D')).rows.numbers[1].data.dated_notes.length, 1);
  assert.equal((await rec(a, 'M9-D')).rows.numbers[1].data.starting_value, 6, 'the value is never edited');
  refused(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M9-D', reason: 'x' }), 'rule', /^R9 The locked sheet and card change only by a dated note\./);
  const attempts = (await w.store.find('hk_refusals', { ownerId: 'own_a' })).filter(r => ['M9-D', 'M9-E'].includes(r.recordId) && r.rules.includes('L46'));
  assert.ok(attempts.length >= 2, 'the attempted edits are kept (HK-54) for the coach');
});

test('P25 S14 L49 F14 the window and the logs open only after the go and the lock; 7 days until chosen; entries stamped as they happen, back-dating flagged; strain counted, a pattern from the third, the trigger checked', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a, { lock: false });
  for (const recordId of ['M9-F', 'M9-G', 'M9-H', 'M9-I', 'M9-J'])
    refused(await a('saveRecord', { recordId, values: recordId === 'M9-F' ? windowRules() : {} }), 'rule', /^P25 The window, the logs, the pace review and the result open once the gate says go and you lock your sheet and card together\./);
  assert.match((await rec(a, 'M9-G')).readOnly, /^P25 /, 'the record says why before the owner types');
  ok(await a('lockInitiative', { declaration: LOCK }));
  const f = ok(await a('saveRecord', { recordId: 'M9-F', values: windowRules() }));
  assert.deepEqual([f.data.window_length_days, f.data.owner_stepin_definition, f.data.second_initiative_blocked], [7, 'Stepping back into the work this initiative hands to a seat.', true]);
  refused(await a('saveRecord', { recordId: 'M9-F', values: { window_length_days: 14 } }), 'input', /from 7 to 10/);
  refused(await a('saveRecord', { recordId: 'M9-F', values: { owner_stepin_definition: 'When I feel like it' } }), 'rule', /^HK-79 The definition may be added to, not weakened/);
  const g = ok(await a('saveRecord', { recordId: 'M9-G', values: { progress_log: [progress(0), progress(1, '2026-12-04', { what_i_saw: 'The rates improved a lot because the coordinator is keen' })] } }));
  assert.deepEqual(g.rows.progress_log.map(r => [r.code, r.backDated, !!r.data.entry_timestamp]), [['PL1', false, true], ['PL2', false, true]]);
  assert.ok(g.flagsOpen.some(x => x.field === 'what_i_saw' && x.key === 'custom:saw'));
  w.tick(2);
  const h = ok(await a('saveRecord', { recordId: 'M9-H', values: { strain_log: [strain('2026-12-04'), strain('2026-12-06'), strain('2026-12-06', { what_happened: 'A rate was keyed into the wrong order' })] } }));
  assert.deepEqual(h.rows.strain_log.map(r => [r.code, r.data.occurrence_count, r.data.once_or_pattern, r.data.rollback_condition_met, r.backDated]),
    [['SL1', 1, 'Once', false, true], ['SL2', 2, 'Once', false, false], ['SL3', 3, 'Pattern', true, false]]);
  refused(await a('withdrawRow', { recordId: 'M9-H', table: 'strain_log', rowId: h.rows.strain_log[0].rowId, reason: 'x' }), 'rule', /^L49 An entry stays on its log/);
});

test('L50 A10 the result: each locked number beside what was observed, its direction and whether it went as expected; "nothing rewritten" calculated; interim takes a review point with no date; learning kept apart', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a);
  const j = await rec(a, 'M9-J');
  assert.deepEqual(j.rows.results.map(r => [r.data.kind, r.data.locked_start, r.data.expected_direction, r.data.observed_value, r.data.observed_direction, r.data.expected_vs_actual]),
    [['Performance', 1200, 'Down', 1150, 'Down', 'As expected'], ['Health', 6, 'Down', 2, 'Down', 'As expected'], ['Learning', 0, 'Up', 4, 'Up', 'As expected']]);
  assert.deepEqual(j.data.per_number_rows, ['Performance: locked 1200, expected Down, observed 1150 (Down), as expected', 'Health: locked 6, expected Down, observed 2 (Down), as expected',
    'Learning: locked 0, expected Up, observed 4 (Up), as expected']);
  assert.equal(j.data.nothing_rewritten, true);
  const k = ok(await a('saveRecord', { recordId: 'M9-J', values: { outcome: 'Interim', unexpected_learning: 'The coordinator was slow on day 2, which is why Health missed', results: [{ rowId: 'r2', observed_value: 6 }] } }));
  assert.equal(k.rows.results[1].data.expected_vs_actual, 'Not as expected');
  assert.ok(k.flagsOpen.some(x => x.field === 'unexpected_learning' && x.key === 'custom:unexp'));
  const list = await messages(a);
  has(list, 'Result Record: fill in “If interim: why the result needs longer than my window”.');
  ok(await a('saveRecord', { recordId: 'M9-J', values: { why_interim: 'Seven days is short for the freight cost', review_point: 'Look again on 15 Jan, at the six-month review' } }));
  assert.ok((await rec(a, 'M9-J')).flagsOpen.some(x => x.field === 'review_point' && x.key === 'custom:later'), 'A14: no date');
});

test('L53 HK-63 Diamond Interest is optional: never asked for, never reviewed or scored; only with contact consent does the admin see the request', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a);
  assert.deepEqual(ok(await a('home')).current.missing, [], 'never asked for');
  ok(await a('saveRecord', { recordId: 'M9-M', values: { authority_to_move_decisions: 'Yes', next_step: 'Book a fit call' } }));
  assert.deepEqual(ok(await w.as('admin')('diamondInterest', {})), [], 'no consent, no follow-up');
  ok(await a('saveRecord', { recordId: 'M9-M', values: { contact_consent: true } }));
  assert.deepEqual(ok(await w.as('admin')('diamondInterest', {})).map(x => [x.ownerId, x.nextStep]), [['own_a', 'Book a fit call']]);
  refused(await w.as('asha')('diamondInterest', {}), 'role');
  const sub = ok(await a('submitMission', { missionId: 'M9' })).submission;
  assert.ok(!sub.recordRefs.some(r => r.recordId === 'M9-M'), 'never reviewed');
  assert.ok(!coachDef('M9').checks.some(c => c.evidence.some(e => e.startsWith('M9-M'))), 'never in a check');
});

test('S10 S11 a standby week in Mission 9 extends the window, once it has started', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a, { window: false });
  refused(await a('requestStandby', { missionId: 'M9', note: 'Fewer orders this week' }), 'rule', /^S10 In Mission 9 a standby week extends your window, so it is for after the window has started\./);
  ok(await a('saveRecord', { recordId: 'M9-F', values: windowRules() }));
  assert.equal(ok(await a('getMission', { missionId: 'M9' })).standbyOffered, true);
  const out = ok(await a('requestStandby', { missionId: 'M9', note: 'Only two urgent orders came in this week' }));
  assert.equal(out.standby.until, '2026-12-17');
  assert.equal(ok(await a('climbView', {})).window.end, '2026-12-17');
});

test('K1 K7 F14 F17 M9-N: his eleven active checks, each showing its evidence; the coach sees back-dated entries, any attempted edit, the lock against the window and the strain counts', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a);
  refused(await a('saveRecord', { recordId: 'M9-E', values: { condition_number: 5 } }), 'rule', /^L46/);
  w.tick(1);
  ok(await a('addRow', { recordId: 'M9-G', table: 'progress_log', values: progress(0, '2026-12-04', { what_changed: 'The Sales Coordinator confirmed the rate for order 4644' }) }));
  const sub = ok(await a('submitMission', { missionId: 'M9' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const check = name => view.checks.find(c => c.name === name);
  assert.deepEqual(view.checks.map(c => c.name), ['initiative_is_action_one_driver', 'gate_evidence_honest', 'numbers_locked_before_start', 'foundation_cited',
    'rollback_trigger_checkable', 'logs_are_facts', 'strain_logged_honestly', 'nothing_rewritten', 'pace_decision_matches_logs', 'result_matches_locked_numbers', 'unexpected_learning_separate']);
  for (const c of coachDef('M9').checks) for (const ref of c.evidence)
    assert.ok(check(c.name).evidence.some(e => e.ref === ref && e.label && e.label !== e.field), `${c.name}: ${ref}`);
  assert.ok(check('logs_are_facts').prompts.some(p => p.key === 'back_dated' && /^PL3 was saved on 2026-12-05, a later day than it happened, 2026-12-04\./.test(p.message)));
  assert.ok(check('nothing_rewritten').prompts.some(p => p.key === 'attempted_edit' && /^An edit of the locked sheet or card was attempted 1 time/.test(p.message)));
  assert.ok(check('numbers_locked_before_start').prompts.some(p => p.key === 'lock_before_window' && /^Locked on 2026-12-04; the window started on 2026-12-04\./.test(p.message)));
  assert.ok(check('strain_logged_honestly').prompts.some(p => p.key === 'strain_counts' && p.message === 'Strain by category: Rework 1. No entry met the rollback trigger.'));
  assert.ok(check('logs_are_facts').evidence.find(e => e.ref === 'M9-G.neutral_language_test').selfCheck, 'F17');
  assert.ok(!view.records.some(v => v.recordId === 'M9-M'), 'Diamond Interest is never reviewed');
  assert.ok(view.climb && view.climb.result.rows.length === 3, 'the result beside the locked numbers');
});

test('P24 P26 K7 a whole Mission 9 through the one door: from M8-H Confirmed to M9-N Confirmed; the programme window ends and nothing opens after it', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a);
  assert.deepEqual(ok(await a('home')).current.missing, []);
  const sub = ok(await a('submitMission', { missionId: 'M9' })).submission;
  refused(await a('saveRecord', { recordId: 'M9-J', values: { reflection: 'x' } }), 'rule', /^L15/);
  assert.equal(checksOf('M9').length, 11);
  await review(w, 'M9', { checks: { logs_are_facts: 'flag', strain_logged_honestly: 'flag' } }); // K7: a flag does not stop a confirmation
  assert.equal(await state(w, 'M9'), 'Confirmed');
  const cr = await w.store.one('hk_coach_records', { submissionId: sub.id });
  assert.deepEqual([cr.recordCode, cr.status], ['M9-N', 'Confirmed']);
  const home = ok(await a('home'));
  assert.ok(home.missions.every(m => m.state === 'Confirmed'));
  assert.deepEqual([home.current.missionId, home.current.state, home.current.nextAction], ['M9', 'Confirmed', 'Mission 9 is confirmed. The programme window has ended.']);
});

test('R8 R9 a resubmission cannot change the locked sheet and card: a dated note is the route', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a);
  ok(await a('submitMission', { missionId: 'M9' }));
  await review(w, 'M9', { status: 'Needs resubmission', checks: { numbers_locked_before_start: 'fix' }, coachFeedback: 'Name the record behind the Learning start.' });
  refused(await a('saveRecord', { recordId: 'M9-D', values: { numbers: [{ rowId: 'r3', starting_value_source: 'The order file, rates confirmed column' }] } }), 'rule', /^L46 /);
  ok(await a('addSheetNote', { kind: 'Learning', what: 'The start is the rates confirmed column of the order file', why: 'My coach asked which record' }));
  ok(await a('resubmitMission', { missionId: 'M9' }));
  await review(w, 'M9');
  assert.equal(await state(w, 'M9'), 'Confirmed');
  assert.equal((await rec(a, 'M9-D')).rows.numbers[2].data.starting_value_source, 'The order file');
});

test('K16 V16 V20 Mission 9\'s group patterns are counts only: no starting value, no name and no text from the records', async () => {
  const w = await m9World(), a = w.as('a');
  await doM9(a);
  const sub = ok(await a('submitMission', { missionId: 'M9' })).submission;
  refused(await a('saveCoachRecord', { submissionId: sub.id, checks: {} }), 'role');
  await review(w, 'M9', { status: 'Needs resubmission', checks: { result_matches_locked_numbers: 'fix' }, coachFeedback: 'Compare the Health number with the locked start.' });
  for (const who of ['asha', 'admin']) {
    const p = ok(await w.as(who)('patterns', { cohortId: 'coh_1', missionId: 'M9' }));
    assert.deepEqual(p.checks.filter(c => c.fix || c.flag).map(c => [c.name, c.fix, c.flag]), [['result_matches_locked_numbers', 1, 0]]);
    const text = JSON.stringify(p);
    for (const secret of ['1200', 'Freight cost', 'Sales Coordinator', 'own_a', 'PL1', 'Health number'])
      assert.ok(!text.includes(secret), `patterns must not contain ${secret}`);
  }
});
