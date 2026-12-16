// Mission 8 (Cadence), from the client's field dictionary and coach record M8-H (HK-57, HK-62), mapped to the Bonus 5
// worksheets B5L1, B5_D3V2, B5L3, B5L4 and B5L5 in spec/hackathon/derived/M8: the activities, the three loops and their
// versions, the team presentation, the observation rules, the deviation log, the cycle summary and the Founder
// Dependence Profile. Tests are named by his rule IDs and check names. Every business and person here is invented
// (illustrative).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { through, review, state, checksOf, doM8, activities, loop, presentation, observationRules, deviation, cycleSummary, profileValues, profileSummary } from './journey.js';
import { COPY } from '../src/config/copy.js';
import { coachDef } from '../src/engine/missions.js';

// Owner A with Mission 7 Confirmed, so Mission 8 is Open (P22).
async function m8World() {
  const w = await world({ fresh: true });
  await through(w, 'M7');
  return w;
}
const rec = (a, recordId) => a('getRecord', { recordId }).then(ok);
const gapsOf = async a => refused(await a('submitMission', { missionId: 'M8' }), 'rule').details.gaps;
const messages = async a => (await gapsOf(a)).map(g => g.message);
const editRow = (a, recordId, table, rowId, values) => a('editRow', { recordId, table, rowId, values });
const has = (list, m) => assert.ok(list.includes(m), m + '\n---\n' + list.join('\n'));

test('P22 P23 U6 Mission 8 opens on M7-J Confirmed; a submission lists each gap with its rule, and an empty deviation log is not asked for', async () => {
  const w = await m8World(), a = w.as('a');
  assert.equal(await state(w, 'M8'), 'Open');
  const m = ok(await a('getMission', { missionId: 'M8' }));
  assert.equal(m.name, 'Cadence');
  assert.deepEqual(m.records.map(r => r.title), ['Activity Inventory', 'Loop Control Records', 'Team Presentation', 'Observation Rules', 'Deviation Log',
    'Observation Cycle Summary', 'Founder Dependence Profile', 'Mission 8 Coach Confirmation']);
  const r = refused(await a('submitMission', { missionId: 'M8' }), 'rule', /^P23 Mission 8 is not ready to submit\./);
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.recordId]), [['P23', 'M8-A'], ['P23', 'M8-B'], ['P23', 'M8-C'], ['P23', 'M8-D'], ['P23', 'M8-F'], ['P23', 'M8-G']]);
  assert.ok(ok(await a('home')).missions.find(x => x.missionId === 'M8').inApp, 'the Rod\'s Mission 8 station opens');
});

test('L38 A10 three activities chosen from the ten, all from those that move one of the four things, one at least linked to the frozen workflow or a Seat Card; a private name is flagged', async () => {
  const w = await m8World(), a = w.as('a');
  const r = ok(await a('saveRecord', { recordId: 'M8-A', values: { activities: activities() } }));
  assert.deepEqual(r.rows.activities.map(x => x.code), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(r.rows.activities.map(x => x.data.kept), [true, true, true, true, true, true, true, false, true, true], 'the floor moves none of the four things');
  assert.ok(!(await gapsOf(a)).some(g => g.recordId === 'M8-A'));
  const rows = r.rows.activities;
  ok(await editRow(a, 'M8-A', 'activities', rows[7].rowId, { selected: 'Yes', going_wrong_sentence: 'The floor is not swept by 6 pm', anchor_link: 'Other', link_ref: 'The floor' }));
  for (const i of [0, 1]) ok(await editRow(a, 'M8-A', 'activities', rows[i].rowId, { anchor_link: 'Other' }));
  const list = await messages(a);
  has(list, 'Activity Inventory: Choose exactly three. You have chosen 4.');
  has(list, 'Activity Inventory: Activity 8: it moves none of the four things, so it cannot be one of your three.');
  has(list, 'Activity Inventory: link at least one of your three to the frozen workflow (M4-G) or a Seat Card (M5-C).');
  assert.ok((await gapsOf(a)).filter(g => g.recordId === 'M8-A').every(g => g.rule === 'L38'));
  const named = ok(await editRow(a, 'M8-A', 'activities', rows[3].rowId, { activity_text: 'Anitha chases payments from repeat customers' }));
  assert.ok(named.record.flagsOpen.some(f => f.key === 'private_name' && f.rowId === rows[3].rowId), 'F12, never a block');
});

test('L37 F13 F15 a Loop Control Record: one seat, a number and a condition, two observable evidence items; "owner may step in earlier" must be No; vague and feeling words are flagged', async () => {
  const w = await m8World(), a = w.as('a');
  const b = ok(await a('saveRecord', { recordId: 'M8-B', values: { loops: [loop(0),
    loop(1, { owner_seat: 'The Sales Coordinator and the owner', deviation_definition: 'The rate is not confirmed promptly', escalation_condition: 'If it feels risky', evidence_items: 'I am sure it was done' }),
    loop(2, { owner_may_step_in_earlier: 'Yes', mistake_vague_word: 'Yes' })] } }));
  assert.deepEqual(b.rows.loops.map(r => [r.code, r.data.numbers_count, r.data.vague_words_found ?? null]), [['L1', 4, null], ['L2', 2, 'promptly'], ['L3', 2, null]]);
  const at = (rowId, field, key) => b.flagsOpen.some(f => f.rowId === rowId && f.field === field && f.key === key);
  const l2 = b.rows.loops[1].rowId;
  assert.ok(at(l2, 'owner_seat', 'custom:oneseat') && at(l2, 'escalation_condition', 'custom:vague') && at(l2, 'evidence_items', 'custom:evidence') && at(l2, 'deviation_definition', 'custom:vague'));
  const list = await messages(a);
  has(list, 'Loop Control Records: Loop L2: name at least two observable evidence items, one per line.');
  has(list, 'Loop Control Records: Loop L3: “May I step in earlier than my escalation condition says?” must be No. The loop only works if you do not step in earlier than your escalation condition says.');
  has(list, 'Loop Control Records: Loop L3: one of the five common mistakes is still in the record. Fix it, then answer No.');
  const g = await gapsOf(a);
  assert.ok(g.some(x => x.rule === 'F13' && x.recordId === 'M8-B') && g.some(x => x.rule === 'L37' && x.recordId === 'M8-B'));
});

test('L39 A9 the loops are versions: free to change before the window; from its start a change is a revision with a dated reason; each deviation keeps its version; each loop shows its status', async () => {
  const w = await m8World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M8-B', values: { loops: [0, 1, 2].map(i => loop(i)) } }));
  let b = await rec(a, 'M8-B');
  assert.deepEqual([b.versionNo, b.rows.loops.map(r => r.data.status)], [1, ['Draft', 'Draft', 'Draft']]);
  ok(await a('saveRecord', { recordId: 'M8-C', values: { presentations: [presentation('L1')] } }));
  const l1 = b.rows.loops[0].rowId;
  ok(await editRow(a, 'M8-B', 'loops', l1, { answer_returns_when: 'Within 30 minutes' })); // before the window: a plain edit, still a version (A9)
  ok(await a('saveRecord', { recordId: 'M8-D', values: observationRules('2026-12-05') }));
  b = await rec(a, 'M8-B');
  assert.deepEqual([b.versionNo, b.inUse, b.rows.loops.map(r => r.data.status)], [2, false, ['Presented', 'Draft', 'Draft']]);
  w.tick(1);
  refused(await editRow(a, 'M8-B', 'loops', l1, { answer_returns_when: 'Within 1 hour' }), 'rule',
    /^L39 Your loops are in use: the observation window started on 2026-12-05\. A change is a new version with a dated reason\. Revise the loop, and say why\./);
  ok(await a('addRow', { recordId: 'M8-E', table: 'deviation_log', values: deviation(0, '2026-12-05') }));
  refused(await a('reviseLoops', { values: { loops: [{ rowId: l1, correction_time_number: 3 }] }, reason: ' ' }), 'input');
  const v = ok(await a('reviseLoops', { values: { loops: [{ rowId: l1, correction_time_number: 3 }] }, reason: 'Two working hours was too short for the board to update' }));
  assert.equal(v.versionNo, 3);
  assert.equal(v.rows.loops[0].data.revision_reason, '2026-12-05: Two working hours was too short for the board to update');
  assert.deepEqual(v.rows.loops.map(r => r.data.status), ['Revised', 'In use', 'In use']);
  assert.equal(ok(await a('listVersions', { recordId: 'M8-B' })).at(-1).reason, 'Two working hours was too short for the board to update');
  ok(await a('addRow', { recordId: 'M8-E', table: 'deviation_log', values: deviation(2, '2026-12-05') }));
  const e = await rec(a, 'M8-E');
  assert.deepEqual(e.rows.deviation_log.map(r => [r.code, r.data.lcr_version, r.data.agreed_time]), [['DV1', 2, '2 working hours'], ['DV2', 3, '3 working hours']], 'each keeps the version in force');
});

test('HK-64 P23 a presentation row for each loop: presented, with its date and what the team said, or not presented, with a note', async () => {
  const w = await m8World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M8-B', values: { loops: [0, 1, 2].map(i => loop(i)) } }));
  const c = ok(await a('saveRecord', { recordId: 'M8-C', values: { presentations: [presentation('L1'), { loop_id: 'L2', presented: 'No' }] } }));
  let list = await messages(a);
  has(list, 'Team Presentation: add a row for loop L3.');
  has(list, 'Team Presentation: Loop L2: complete If not presented: what stopped me, or when I plan to.');
  assert.ok(!list.some(m => /Loop L2: complete.*seats in the room/.test(m)), 'what the team said is asked only of a presentation');
  ok(await editRow(a, 'M8-C', 'presentations', c.rows.presentations[1].rowId, { not_presented_note: 'The Sales Coordinator was away until 12 December' }));
  ok(await editRow(a, 'M8-C', 'presentations', c.rows.presentations[0].rowId, { facts_only_process_before_person: 'No', changes_made_version_ref: 9 }));
  list = await messages(a);
  has(list, 'Team Presentation: Loop L1: Present facts only, with process before person, then answer Yes. If you did not, present again or answer No above.');
  has(list, 'Team Presentation: Loop L1: version 9 of your Loop Control Records does not exist.');
  refused(await a('addRow', { recordId: 'M8-C', table: 'presentations', values: presentation('L4') }), 'input', /^A11 .*“L4” is not in your Loop Control Records/);
});

test('S13 observation rules: a window of 7 to 10 days, 7 until chosen; three planned runs a loop at least; the owner involvement definition may be added to, not weakened', async () => {
  const w = await m8World(), a = w.as('a');
  const d = ok(await a('saveRecord', { recordId: 'M8-D', values: observationRules() }));
  assert.deepEqual([d.data.window_length_days, d.data.owner_involvement_definition, d.data.edits_allowed_with_version],
    [7, 'Stepping into a loop outside the agreed escalation.', true]);
  refused(await a('saveRecord', { recordId: 'M8-D', values: { window_length_days: 12 } }), 'input', /A whole number from 7 to 10\./);
  refused(await a('saveRecord', { recordId: 'M8-D', values: { planned_runs_per_loop: 2 } }), 'input', /A whole number from 3 to 60\./);
  ok(await a('saveRecord', { recordId: 'M8-D', values: { owner_involvement_definition: d.data.owner_involvement_definition + ' And any call I make to a customer about a loop.' } }));
  refused(await a('saveRecord', { recordId: 'M8-D', values: { owner_involvement_definition: 'Stepping in when I feel like it' } }), 'rule',
    /^HK-78 The owner involvement definition may be added to, not weakened\. Keep what it says and add to it\./);
});

test('L40 HK-70 F14 F16 the deviation log: the agreed time from the loop\'s version; closed only on time with evidence; back-dating flagged; a step-in outside the condition asks which part failed; rows stay', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a, { log: false });
  const e = ok(await a('saveRecord', { recordId: 'M8-E', values: { deviation_log: [deviation(0), deviation(1, '2026-12-04', { what_happened: 'The rate was late because the transporter was angry' })] } }));
  assert.deepEqual(e.rows.deviation_log.map(r => [r.code, r.data.agreed_time, r.data.within_agreed_time, r.data.closed, r.backDated]),
    [['DV1', '2 working hours', true, true, false], ['DV2', '3 working hours', false, false, false]]);
  assert.ok(e.rows.deviation_log.every(r => r.data.entry_timestamp), 'stamped by the app');
  assert.ok(e.flagsOpen.some(f => f.field === 'what_happened' && f.key === 'custom:fact'));
  const [dv1, dv2] = e.rows.deviation_log;
  ok(await editRow(a, 'M8-E', 'deviation_log', dv2.rowId, { part_that_failed: null }));
  ok(await editRow(a, 'M8-E', 'deviation_log', dv1.rowId, { evidence_refs: null }));
  assert.equal((await rec(a, 'M8-E')).rows.deviation_log[0].data.closed, false, 'no evidence, not closed (L40)');
  const list = (await gapsOf(a)).filter(g => g.recordId === 'M8-E').map(g => g.message);
  assert.ok(list.some(m => /^Deviation Log: Deviation DV2: complete If I was involved outside the condition, or it ran late: which of the six parts failed\?/.test(m)), list.join('\n'));
  assert.ok(list.some(m => /^Deviation Log: Deviation DV1: complete Evidence attached/.test(m)));
  refused(await a('withdrawRow', { recordId: 'M8-E', table: 'deviation_log', rowId: dv1.rowId, reason: 'Logged twice' }), 'rule', /^S13 A deviation stays on its log/);
  w.tick(2);
  const late = ok(await a('addRow', { recordId: 'M8-E', table: 'deviation_log', values: deviation(2, '2026-12-04') }));
  assert.equal(late.row.backDated, true, 'saved two days after it happened');
});

test('A10 F12 S13 the cycle summary: every count from the Deviation Log beside the runs typed; three to five statements; one with no count is flagged, never blocked; a quiet loop is checked', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  const f = await rec(a, 'M8-F');
  assert.deepEqual([f.data.runs_per_loop, f.data.deviations_per_loop, f.data.closed_on_time_count, f.data.closed_on_time_rate, f.data.noticed_first_by_loop_owner_count,
    f.data.noticed_first_by_owner_count, f.data.owner_involvement_count, f.data.owner_involvement_outside_condition, f.data.quiet_loop_loops],
  [['L1: 5', 'L2: 4', 'L3: 3'], ['L1: 2', 'L2: 1', 'L3: 0'], 2, '66.7%', 1, 1, 1, 1, ['L3']]);
  assert.equal(f.data.compared_with_baseline, 'Outside the escalation condition in this window: 1. Mission 5 handover test: 1 (the same as the Mission 5 test).');
  const two = ok(await a('saveRecord', { recordId: 'M8-F', values: { summary_statements: '2 of 3 deviations were closed on time\nThe loops are working well', quiet_loop_check: null, runs_loop_1: 1 } }));
  assert.ok(two.flagsOpen.some(f => f.field === 'summary_statements' && f.key === 'custom:summ' && /Line 2 has no count/.test(f.message)));
  const list = await messages(a);
  has(list, 'Observation Cycle Summary: Write three to five lines, one statement per line. You have 2.');
  has(list, 'Observation Cycle Summary: choose “If a loop was quiet: my honest reading of the silence”.');
  has(list, 'Observation Cycle Summary: Loop L1: more deviations than runs. A deviation can only happen in a run. Recount.');
  assert.ok(!list.some(m => /no count/.test(m)), 'a statement with no count is flagged, never blocked');
});

test('L42 A10 A11 the Founder Dependence Profile: counts by kind of work, the operational share and the recurring category worked out; escalations into each seat counted; the override counts read, not typed; recorded, not implemented', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  const g = await rec(a, 'M8-G');
  assert.deepEqual([g.data.counts_by_class, g.data.operational_share_percent, g.data.top_recurring_operational_category, g.data.status],
    [['Strategic: 1', 'Governance: 0', 'Operational: 2'], '66.7%', 'Freight rate (2)', 'Recorded, not implemented']);
  assert.deepEqual(g.rows.seat_loads.map(r => [r.data.seat, r.data.escalation_triggers_into_seat]), [['The owner', 0], ['The Operations Manager', 4]], 'three Seat Cards and loop L2');
  assert.deepEqual([g.data.day1_override_count ?? null, g.data.bonus3_override_count, g.data.window_outside_condition_count], [null, 1, 1]);
  assert.equal(g.linked.T1.data.category, 'Freight rate');
  const flagged = ok(await a('saveRecord', { recordId: 'M8-G', values: { statement_of_fact: 'I am too involved', structural_improvement_text: 'I have already started letting the Sales Coordinator confirm rates' } }));
  assert.ok(flagged.flagsOpen.some(f => f.key === 'custom:statement') && flagged.flagsOpen.some(f => f.key === 'custom:improvement'));
  refused(await a('saveRecord', { recordId: 'M8-G', values: { evidence_links: ['T9'] } }), 'input', /^A11 .*“T9” is not in your/);
  ok(await a('addRow', { recordId: 'M8-G', table: 'touchpoints', values: { touchpoint_date: '2026-12-04', description: 'I approved a rate', kind: 'Approval', work_class: 'Operational' } }));
  assert.ok((await messages(a)).some(m => /^Founder Dependence Profile: Touchpoint T4: complete .*If operational: what it cost/.test(m)));
});

test('S10 S11 a standby week in Mission 8 is offered only when a loop ran fewer than three times, and it extends the window', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  assert.equal(ok(await a('getMission', { missionId: 'M8' })).standbyOffered, false);
  refused(await a('requestStandby', { missionId: 'M8', note: 'More orders next week' }), 'rule', /^S10 In Mission 8 a standby week is for when a loop ran fewer than three times\./);
  ok(await a('saveRecord', { recordId: 'M8-F', values: { runs_loop_3: 2 } }));
  assert.equal(ok(await a('getMission', { missionId: 'M8' })).standbyOffered, true);
  const out = ok(await a('requestStandby', { missionId: 'M8', note: 'Only two dispatches had cartons to check this week' }));
  assert.equal(out.standby.until, '2026-12-17', 'seven days past the window\'s end');
  assert.equal(ok(await a('loopsView', {})).window.end, '2026-12-17');
});

test('P23 each loop runs at least its planned runs, or a standby week or a note to the coach says why; runs are never invented', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  ok(await a('saveRecord', { recordId: 'M8-D', values: { planned_runs_per_loop: 5 } }));
  const g = (await gapsOf(a)).filter(x => x.rule === 'P23');
  assert.deepEqual(g.map(x => x.message), ['Observation Cycle Summary: loop L2 ran 4 times, fewer than the 5 you planned. Submit after a standby week, or with a note to your coach saying why. Do not invent runs.',
    'Observation Cycle Summary: loop L3 ran 3 times, fewer than the 5 you planned. Submit after a standby week, or with a note to your coach saying why. Do not invent runs.']);
  assert.ok(g.every(x => x.noteResolves));
  ok(await a('submitMission', { missionId: 'M8', ownerNote: 'Fewer urgent orders than planned this week' }));
});

test('L41 the loops view: each loop with its deviations as they arrive and the days left; loops watch and correct, and the frozen baseline is not touched', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  const v = ok(await a('loopsView', {}));
  assert.deepEqual(v.window, { start: '2026-12-04', end: '2026-12-10', lengthDays: 7, daysLeft: 7, standby: false });
  assert.deepEqual(v.loops.map(l => [l.code, l.ownerSeat, l.status, l.deviations.map(d => d.code)]),
    [['L1', 'The Dispatch Coordinator', 'In use', ['DV1', 'DV3']], ['L2', 'The Sales Coordinator', 'In use', ['DV2']], ['L3', 'The Production Supervisor', 'In use', []]]);
  assert.equal(v.note, COPY.loopsWatch);
  assert.match(COPY.loopsWatch, /None of them changes a price, a discount or a cost\./);
  assert.equal((await rec(a, 'M7-H')).lock.kind, 'baseline', 'the frozen baseline is not touched');
  assert.ok(ok(await w.as('asha')('loopsView', { ownerId: 'own_a' })).loops.length === 3);
});

test('K1 K7 F14 F17 M8-H: his thirteen checks, each showing its evidence; the coach\'s prompts beside their checks; each deviation beside its loop\'s version', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  w.tick(2);
  ok(await a('addRow', { recordId: 'M8-E', table: 'deviation_log', values: deviation(0, '2026-12-04', { what_happened: 'Order 4635 had no dispatch date at 5 pm' }) }));
  const sub = ok(await a('submitMission', { missionId: 'M8' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const check = name => view.checks.find(c => c.name === name);
  assert.deepEqual(view.checks.map(c => c.name), ['numbers_replace_vague_words', 'one_seat_per_loop', 'escalation_is_number_and_condition', 'evidence_is_observable',
    'stranger_test_credible', 'presented_to_team', 'log_is_facts', 'corrections_closed_on_time_by_loop_owner', 'owner_involvement_honest', 'quiet_loops_checked',
    'summary_has_counts', 'profile_evidence_backed', 'nothing_changed_beyond_loops']);
  for (const c of coachDef('M8').checks) for (const ref of c.evidence)
    assert.ok(check(c.name).evidence.some(e => e.ref === ref && e.label && e.label !== e.field), `${c.name}: ${ref}`);
  assert.ok(check('log_is_facts').prompts.some(p => p.key === 'back_dated' && /^DV4 was saved on 2026-12-06, a later day than it happened, 2026-12-04\./.test(p.message)));
  assert.ok(check('owner_involvement_honest').prompts.some(p => p.key === 'step_in' && /^DV2: you stepped in for “Habit”, not because the condition was met\. The part that failed: Owner\./.test(p.message)));
  assert.ok(check('quiet_loops_checked').prompts.some(p => p.key === 'quiet_loop' && /^L3 ran 3 times and logged nothing\. A quiet loop needs checking, not applause\./.test(p.message)));
  assert.ok(check('corrections_closed_on_time_by_loop_owner').prompts.some(p => p.key === 'closed_per_loop' && p.message === 'Closed on time: L1 3 of 3; L2 0 of 1; L3 none logged.'));
  assert.ok(check('profile_evidence_backed').prompts.some(p => p.key === 'operational_share' && p.message === 'Operational share: 66.7%. The category that recurs most: Freight rate (2).'));
  assert.ok(check('presented_to_team').evidence.find(e => e.ref === 'M8-C.loop_owner_understood').selfCheck, 'F17');
  assert.ok(view.prompts.every(p => !p.owner), 'coach-only (F14)');
  assert.deepEqual(view.deviations.map(d => [d.code, d.loop, d.versionNo, d.atVersion.agreed]), [['DV1', 'L1', 1, '2 working hours'], ['DV2', 'L2', 1, '3 working hours'],
    ['DV3', 'L1', 1, '2 working hours'], ['DV4', 'L1', 1, '2 working hours']]);
  assert.equal(view.deviations[0].atVersion.deviation_definition, 'An urgent order confirmed before 3 pm has no dispatch date in the order book by 5 pm the same day');
});

test('P22 P23 P24 K7 a whole Mission 8 through the one door: from M7-J Confirmed to M8-H Confirmed, and Mission 9 opens', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  assert.deepEqual(ok(await a('home')).current.missing, []);
  const sub = ok(await a('submitMission', { missionId: 'M8' })).submission;
  refused(await a('saveRecord', { recordId: 'M8-F', values: { what_recurs: 'x' } }), 'rule', /^L15/);
  assert.equal(checksOf('M8').length, 13);
  await review(w, 'M8', { checks: { log_is_facts: 'flag', nothing_changed_beyond_loops: 'flag' } }); // K7: a flag does not stop a confirmation
  assert.deepEqual([await state(w, 'M8'), await state(w, 'M9')], ['Confirmed', 'Open'], 'P24');
  const cr = await w.store.one('hk_coach_records', { submissionId: sub.id });
  assert.deepEqual([cr.recordCode, cr.status], ['M8-H', 'Confirmed']);
  refused(await a('submitMission', { missionId: 'M9' }), 'rule', /^P26 Mission 9 is not ready to submit\./); // Mission 9 is in the app (Phase 9)
});

test('R8 Mission 8 keeps R1 to R7: the resubmission fixes what the coach marked, and adds no deviations outside a standby week', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  ok(await a('submitMission', { missionId: 'M8' }));
  await review(w, 'M8', { status: 'Needs resubmission', checks: { summary_has_counts: 'fix' }, coachFeedback: 'Line 3 needs the count of runs.' });
  refused(await a('saveRecord', { recordId: 'M8-G', values: profileSummary() }), 'rule', /^R7 .*Founder Dependence Profile was not marked/);
  refused(await a('addRow', { recordId: 'M8-E', table: 'deviation_log', values: deviation(0) }), 'rule', /^R7 A resubmission fixes what your coach marked\. It adds nothing to your Deviation Log, except in a standby week\./);
  ok(await a('saveRecord', { recordId: 'M8-F', values: { summary_statements: '2 of 3 deviations were closed on time\nI stepped in 1 time, outside the escalation condition\nLoop L3 ran 3 times and logged 0 deviations' } }));
  ok(await a('resubmitMission', { missionId: 'M8' }));
  await review(w, 'M8');
  assert.equal(await state(w, 'M8'), 'Confirmed');
});

test('K16 V16 V20 Mission 8\'s group patterns are counts only: no name, no loop and no text from the records', async () => {
  const w = await m8World(), a = w.as('a');
  await doM8(a);
  const sub = ok(await a('submitMission', { missionId: 'M8' })).submission;
  refused(await a('saveCoachRecord', { submissionId: sub.id, checks: {} }), 'role');
  await review(w, 'M8', { status: 'Needs resubmission', checks: { quiet_loops_checked: 'fix' }, coachFeedback: 'Say what the spot check of L3 found.' });
  for (const who of ['asha', 'admin']) {
    const p = ok(await w.as(who)('patterns', { cohortId: 'coh_1', missionId: 'M8' }));
    assert.deepEqual(p.checks.filter(c => c.fix || c.flag).map(c => [c.name, c.fix, c.flag]), [['quiet_loops_checked', 1, 0]]);
    const text = JSON.stringify(p);
    for (const secret of ['Dispatch Coordinator', 'Freight rate', 'Order 4630', 'own_a', 'DV1', 'spot check of L3', 'Anitha'])
      assert.ok(!text.includes(secret), `patterns must not contain ${secret}`);
  }
});
