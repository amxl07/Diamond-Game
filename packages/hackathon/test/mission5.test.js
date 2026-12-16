// Mission 5 (Chair), on the client's field dictionary and coach record of 14 December (HK-71) and his rule IDs (HK-58;
// the approved draft's own IDs are mapped in docs/hackathon/MISSION-5-READINESS.md): the Decision Inventory, Step
// Ownership, Seat Cards, the seat holders, the handover test with its two logs, the result and the card's status, and
// the coach's M5-I with his ten checks. Tests are named by rule ID. Every business and person here is invented
// (illustrative).
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { world, ok, refused, register } from './world.js';
import { through, review, pending, state, checksOf, decisions, stepOwners, seatCard, seatCards, holder, holders, handoverRules, override, observed,
  result5, CARD_STATUS, setupM5, doM5, OFFICIAL, SEATS } from './journey.js';
import { COPY, LABELS } from '../src/config/copy.js';
import { missionRecords, SELF_CHECKS } from '../src/config/programme.js';
import { coachDef } from '../src/engine/missions.js';

// Mission 5 Open for both owners, written straight into the store as test scaffolding (as world() does for Missions 1
// to 4), with owner A's Person Register for the seat holder. The journey test below moves the missions for real.
async function m5World() {
  const w = await world();
  for (const ownerId of ['own_a', 'own_b'])
    await w.store.insert('hk_missions', { ownerId, cohortId: 'coh_1', missionId: 'M5', state: 'Open', final: false, openedAt: '2026-11-30', submissionCount: 0, lastSubmissionId: null, history: [] });
  ok(await w.as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  return w;
}
const rec = (a, recordId) => a('getRecord', { recordId }).then(ok);
const addObs = (a, date, extra) => a('addRow', { recordId: 'M5-G', table: 'observed_decisions', values: observed(date, extra) });
const addOverride = (a, date, extra) => a('addRow', { recordId: 'M5-F', table: 'override_log', values: override(date, extra) });

test('DR4 HK-71 Mission 5 codes: decisions 1 to 10 (his whole numbers), Seat Cards SC1 to SC3, overrides O1, observed decisions OD1; a code is never reused', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  assert.deepEqual((await rec(a, 'M5-A')).rows.decisions.map(r => r.code), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  refused(await a('addRow', { recordId: 'M5-A', table: 'decisions', values: decisions()[0] }), 'input', /10 at most/); // M5-Q5: exactly ten
  const cards = await rec(a, 'M5-C');
  assert.deepEqual(cards.rows.seat_cards.map(r => r.code), ['SC1', 'SC2', 'SC3']);
  ok(await addObs(a, '2026-12-16')); ok(await addObs(a, '2026-12-17'));
  ok(await addOverride(a, '2026-12-17'));
  assert.deepEqual((await rec(a, 'M5-G')).rows.observed_decisions.map(r => r.code), ['OD1', 'OD2']); // M5-Q10: OD, not D
  assert.deepEqual((await rec(a, 'M5-F')).rows.override_log.map(r => [r.code, r.data.override_id]), [['O1', 'O1']]);
  // A withdrawn Seat Card keeps its code and the replacement takes the next one (L3, HK-11).
  ok(await a('withdrawRow', { recordId: 'M5-C', table: 'seat_cards', rowId: cards.rows.seat_cards[2].rowId, reason: 'Wrong decision', confirmRestart: true }));
  const again = ok(await a('addRow', { recordId: 'M5-C', table: 'seat_cards', values: seatCard(2), confirmRestart: true }));
  assert.equal(again.row.code, 'SC4');
});

test('L18 L19 exactly three decisions are chosen; only a chosen decision can have a Seat Card, and only a Seat Card is handed over; a high-stakes choice needs a reason', async () => {
  const w = await m5World(), a = w.as('a');
  const four = decisions().map((d, i) => (i === 3 ? { ...d, selected: 'Yes', seat_role: SEATS[0], stranger_test: 'Yes', high_stakes: 'Yes' } : d));
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: four } }));
  refused(await a('saveRecord', { recordId: 'M5-C', values: { seat_cards: [seatCard(0, { decision_ref: 5 })] } }), 'input', /^L18 New seat card, .*5 is not one of the three decisions you chose/);
  const options = (await rec(a, 'M5-C')).options['seat_cards.decision_ref'];
  assert.deepEqual(options.map(o => o.value), ['1', '2', '3', '4'], 'only chosen decisions are offered');
  ok(await a('saveRecord', { recordId: 'M5-C', values: { seat_cards: [seatCard(0), seatCard(1), seatCard(2, { decision_ref: 1 })] } }));
  refused(await a('saveRecord', { recordId: 'M5-E', values: { handover_card_id: 'SC9' } }), 'input', /^L18 .*“SC9” is not in your Seat Cards/);
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  const l18 = gaps.filter(g => g.rule === 'L18').map(g => g.message);
  assert.ok(l18.includes('Decision Inventory: choose exactly three decisions. You have chosen 4.'));
  assert.ok(l18.includes('Seat Cards SC1 and SC3 are both for decision 1. One card for each chosen decision.'));
  // L19, B3L1: a chosen high-stakes decision needs a reason (P27, the worksheet's rule).
  assert.ok(gaps.some(g => g.recordId === 'M5-A' && /4: complete .*If chosen and high stakes: why am I choosing/.test(g.message)));
});

test('A10 the People Role Map is calculated from power and willingness, never typed; Neutral and Blocker are shown to the coach with the worksheet\'s advice', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  ok(await a('saveRecord', { recordId: 'M5-C', values: seatCards() }));
  const row = ok(await a('saveRecord', { recordId: 'M5-D', values: holders() })).rows.holders[0];
  for (const [power, will, role] of [['High', 'High', 'Amplifier'], ['High', 'Low', 'Blocker'], ['Low', 'High', 'Anchor'], ['Low', 'Low', 'Neutral']]) {
    const out = ok(await a('editRow', { recordId: 'M5-D', table: 'holders', rowId: row.rowId, values: { power_over_outcome: power, willingness: will, role: 'Amplifier' } }));
    assert.equal(out.row.data.role, role, `${power} power, ${will} willingness`);
  }
});

test('A11 V17 M5-Q11 HK-52 the seat holder is picked from the Person Register; once Mission 1 is Confirmed a person can be added past its eight', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  ok(await a('saveRecord', { recordId: 'M5-C', values: seatCards() }));
  refused(await a('saveRecord', { recordId: 'M5-D', values: { holders: [holder({ card_id: 'SC7' })] } }), 'input', /^A11 .*“SC7” is not in your Seat Cards/);
  refused(await a('saveRecord', { recordId: 'M5-D', values: { holders: [holder({ person_ref: 'P12' })] } }), 'input', /^A11 .*“P12” is not in your Person Register/);
  const added = ok(await a('addRow', { recordId: 'M1-C', table: 'register', values: { function: 'Sets dispatch dates', step_in_chain: 'Delivery', what_they_touch: 'Order book', name_private: 'Rekha Nair' } }));
  assert.equal(added.row.code, 'P9');
  const out = ok(await a('saveRecord', { recordId: 'M5-D', values: { holders: [holder({ person_ref: 'P9' })] } }));
  assert.equal(out.linked.P9.data.function, 'Sets dispatch dates');
  assert.ok(!JSON.stringify((await rec(a, 'M5-D')).data).includes('Rekha'), 'the name stays in M1-C name_private (V2)');
});

test('DR1 HK-71 the handover test cannot start until its Seat Card is complete and has its seat holder, one willing person is named and the seat holder was told out loud', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  const notYet = /^DR1 The handover test cannot start yet\. Still needed: /;
  // No card handed over yet: no start date, and no log rows.
  refused(await a('saveRecord', { recordId: 'M5-E', values: { ...handoverRules(), handover_card_id: null } }), 'rule', /^DR1 .*the Seat Card you hand over first/);
  ok(await a('saveRecord', { recordId: 'M5-C', values: { seat_cards: [seatCard(0, { limit_forms: [], owner_name_crossed_out: 'No' }), seatCard(1), seatCard(2)] } }));
  const r = refused(await a('saveRecord', { recordId: 'M5-E', values: handoverRules() }), 'rule', notYet);
  assert.match(r.error, /a measurable form for the limit on SC1; your name crossed out on SC1; one willing person named as the seat holder\.$/);
  const sc1 = (await rec(a, 'M5-C')).rows.seat_cards[0];
  ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_forms: ['Condition'], owner_name_crossed_out: 'Yes' } }));
  ok(await a('saveRecord', { recordId: 'M5-D', values: holders() }));
  refused(await a('saveRecord', { recordId: 'M5-E', values: { ...handoverRules(), one_willing_person: false, announced_out_loud: false } }), 'rule', /one willing person named as the seat holder; the seat holder told out loud\.$/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { ...handoverRules(), one_willing_person: false, announced_out_loud: false, test_start_date: null } })); // no start date: saved
  refused(await addObs(a, '2026-12-16'), 'rule', notYet);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { one_willing_person: true, announced_out_loud: true } }));
  refused(await addObs(a, '2026-12-16'), 'rule', /^L21 Write your Handover Rules, with the test start date/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { test_start_date: '2026-12-15' } }));
  ok(await addObs(a, '2026-12-16'));
});

test('L21 S12 A9 the first log row pins the Seat Cards and Handover Rules; an edit asks to restart the test, earlier rows stay against it; the override definition is not weakened; the test is 7 to 10 days', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  const rules0 = await rec(a, 'M5-E');
  assert.equal(rules0.data.test_length_days, 7, 'S12: 7 days unless set');
  assert.equal(rules0.data.override_definition, 'Any time I stepped into a decision that belongs to the seat, without being asked through the agreed escalation.');
  refused(await a('saveRecord', { recordId: 'M5-E', values: { test_length_days: 11 } }), 'input', /from 7 to 10/);
  refused(await a('saveRecord', { recordId: 'M5-E', values: { test_length_days: 6 } }), 'input', /from 7 to 10/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { test_length_days: 10 } }));
  const first = ok(await addObs(a, '2026-12-16'));
  assert.equal(first.row.testId, 'H1', 'handover tests are H1, H2, never Mission 4\'s T1');
  const cards = await rec(a, 'M5-C'), rules = await rec(a, 'M5-E');
  assert.deepEqual([cards.pinnedBy, rules.pinnedBy], ['H1', 'H1']);
  assert.equal(rules.data.card_version_pinned, cards.versionNo);
  assert.equal(cards.rows.seat_cards[0].data.status, 'In test');
  assert.deepEqual(cards.rows.seat_cards.slice(1).map(r => r.data.status), ['Draft', 'Draft']);
  // L21: an edit to the pinned card asks first; confirmed, it is a new version and the test restarts.
  const sc1 = cards.rows.seat_cards[0];
  refused(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm' } }), 'rule', /^L21 Your handover test is running on this version/);
  refused(await a('saveRecord', { recordId: 'M5-E', values: { override_definition: 'When I step in' }, confirmRestart: true }), 'rule', /^L21 The override definition may be added to, not weakened/);
  const changed = ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm' }, confirmRestart: true }));
  assert.equal(changed.record.restartsTest, 'H1');
  assert.equal(changed.record.versionNo, cards.versionNo + 1);
  assert.equal((await rec(a, 'M5-E')).pinnedBy, null, 'the test\'s pins end together');
  const next = ok(await addObs(a, '2026-12-18'));
  assert.equal(next.row.testId, 'H2');
  const obs = (await rec(a, 'M5-G')).rows.observed_decisions;
  assert.deepEqual(obs.map(r => [r.code, r.testId]), [['OD1', 'H1'], ['OD2', 'H2']], 'earlier rows stay on record against the earlier test');
  const v = ok(await a('listVersions', { recordId: 'M5-C' }));
  assert.ok(v.some(x => x.pinnedBy === 'H1') && v.some(x => x.pinnedBy === 'H2'));
  // The Mission 4 test's pins are untouched by a handover restart.
  assert.deepEqual((await w.store.find('hk_records', { ownerId: 'own_a' })).filter(r => /^T/.test(r.pinnedBy || '')).length, 0);
});

test('L24 F14 HK-50 both logs stamp each row with the system time, mark a row saved later than its date as back-dated, and never withdraw a row', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a, { start: '2026-12-01' });
  ok(await addObs(a, '2026-12-04')); // today: not back-dated
  const late = ok(await addObs(a, '2026-12-02'));
  assert.equal(late.row.backDated, true);
  assert.equal(late.row.data.entry_timestamp, '2026-12-04T06:30:00.000Z');
  const o = ok(await addOverride(a, '2026-12-03'));
  assert.equal(o.row.backDated, true);
  refused(await a('withdrawRow', { recordId: 'M5-F', table: 'override_log', rowId: o.row.rowId, reason: 'Logged twice' }), 'rule', /^L24 An override stays on its log/);
  refused(await a('withdrawRow', { recordId: 'M5-G', table: 'observed_decisions', rowId: late.row.rowId, reason: 'x' }), 'rule', /^L24 An observed decision stays on its log/);
  const edited = ok(await a('editRow', { recordId: 'M5-F', table: 'override_log', rowId: o.row.rowId, values: { reason: 'Boundary unclear', entry_timestamp: '2026-12-03T00:00:00.000Z' } }));
  assert.equal(edited.row.history[0].data.reason, 'Habit', 'the earlier text stays for the coach');
  assert.equal(edited.row.data.entry_timestamp, '2026-12-04T06:30:00.000Z', 'the time is the system\'s: what the owner sends for it is ignored');
});

test('A11 A13 S12 HK-71 the Handover Rules name the card handed over and work out the test\'s end and its minimum; the Day 1 override count is on the result (from D1V3 when imported)', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('importDay1', { file: { worksheet_id: 'D1V3', version: '1.0', fields: { owner_overrides_total: 9 } } }));
  await setupM5(a);
  const r = await rec(a, 'M5-E');
  assert.equal(r.data.handover_card_id, 'SC1');
  assert.equal(r.linked.SC1.data.seat_role, SEATS[0]);
  assert.deepEqual([r.data.test_end_date, r.data.minimum_observed_decisions], ['2026-12-21', 3]); // 7 days from 15 December
  const h = ok(await a('saveRecord', { recordId: 'M5-H', values: { ...result5(), day1_override_baseline: 2 } }));
  assert.equal(h.data.day1_override_baseline, 9, 'worked out from D1V3, never typed');
  const b = await rec(a, 'M5-B');
  assert.equal(b.data.workflow_version_ref, undefined, 'P15: no Mission 4 workflow in this owner\'s records yet');
});

test('A10 HK-75 the seat result is calculated from the latest test in his words; an override logged is a step-in, and there is no stepping-in answer to disagree with the log', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  ok(await addObs(a, '2026-12-16'));
  ok(await addObs(a, '2026-12-17', { decided_by: 'Escalated by condition', escalated: 'Yes', escalated_correctly: 'Yes', owner_answered_in_time: 'Yes' }));
  let h = ok(await a('saveRecord', { recordId: 'M5-H', values: result5() }));
  assert.equal(h.data.seat_result, 'Too few decisions to say');
  assert.ok(h.flagsOpen.some(f => f.key === 'too_few'), 'B3L5\'s result warning, a hint (HK-49)');
  const od3 = ok(await addObs(a, '2026-12-18', { decided_by: 'Owner decided' })).row;
  h = await rec(a, 'M5-H');
  assert.deepEqual([h.data.decisions_observed, h.data.decided_without_owner, h.data.escalated_by_condition, h.data.correct_escalations, h.data.seat_result],
    [3, 1, 1, 1, 'Seat decided without me']);
  assert.ok(h.flagsOpen.some(f => f.key === 'unlogged_overrides'), 'a step-in with no override logged');
  ok(await addOverride(a, '2026-12-18'));
  ok(await a('editRow', { recordId: 'M5-G', table: 'observed_decisions', rowId: od3.rowId, values: { linked_override_id: 'O1' } }));
  refused(await a('editRow', { recordId: 'M5-G', table: 'observed_decisions', rowId: od3.rowId, values: { linked_override_id: 'O7' } }), 'input', /^A11 .*“O7” is not in your Founder Override Log/);
  h = await rec(a, 'M5-H');
  assert.deepEqual([h.data.overrides_logged, h.data.overrides_by_reason, h.data.seat_result],
    [1, 'Boundary unclear: 0; Low confidence in the person: 0; Habit: 1; Genuine exception: 0', 'Seat decided without me']);
  assert.ok(!h.flagsOpen.some(f => f.key === 'unlogged_overrides'));
  assert.equal(h.data.any_override, undefined, 'HK-75: his result has no stepping-in answer');
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(!gaps.some(g => g.rule === 'DR2'));
  // Escalations by the stated condition are not overrides (A10).
  assert.equal(h.data.overrides_logged, 1);
});

test('L22 only the owner makes a card Official, only on Seat decided without me with the typed declaration; the server stamps it, and later changes are dated decisions', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  for (const d of ['2026-12-16', '2026-12-17']) ok(await addObs(a, d));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5() }));
  refused(await a('makeCardOfficial', { declaration: OFFICIAL }), 'rule', /^L22 A card is made Official only on the seat result “Seat decided without me”.*Your logs say “Too few decisions to say”/);
  refused(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Official } }), 'rule', /^L22 Making the card Official is its own step/);
  ok(await addObs(a, '2026-12-18'));
  refused(await a('makeCardOfficial', { declaration: 'I agree' }), 'input', /^L22 Type the declaration: “This is now my official way of working\.”/);
  refused(await w.as('asha')('makeCardOfficial', { ownerId: 'own_a', declaration: OFFICIAL }), 'role');
  const out = ok(await a('makeCardOfficial', { declaration: 'this is now my official way of working' }));
  assert.equal(out.data.card_status, CARD_STATUS.Official);
  assert.equal(out.data.official_timestamp, '2026-12-04T06:30:00.000Z', 'the server\'s time');
  assert.equal(out.lock.kind, 'official');
  const cards = await rec(a, 'M5-C');
  assert.equal(cards.rows.seat_cards[0].data.status, 'Official');
  // L22: read-only; a change is a dated decision with a reason, kept in the change log.
  refused(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: cards.rows.seat_cards[0].rowId, values: { hesitation_note: 'x' } }), 'rule', /^L22 Your Seat Card is Official\. Once official, the card changes only by a deliberate decision/);
  refused(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Withdrawn } }), 'rule', /^L22/);
  const changed = ok(await a('recordChange', { recordId: 'M5-C', values: { seat_cards: [{ rowId: cards.rows.seat_cards[1].rowId, limit_text: 'Discounts up to 4 percent on repeat orders' }] }, reason: 'The margin review lowered the discount' }));
  assert.equal(changed.changeLog.at(-1).reason, 'The margin review lowered the discount');
  const after = await rec(a, 'M5-C'); // read again: the lock and the change log were saved
  assert.equal(after.lock.versionNo, after.versionNo);
  assert.equal(after.data.change_log.length, 1);
  assert.equal(after.linked[after.data.change_log[0]].versionNo, after.versionNo);
  assert.equal(after.pinnedBy, null, 'a decided card asks for no restart: the test is over (L22)');
});

test('L22 L23 HK-71 Adjusted needs a new Seat Card version later than the one tested; Withdrawn needs the reason from the logs', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await setupM5(a);
  for (const d of ['2026-12-16', '2026-12-17', '2026-12-18']) ok(await addObs(a, d));
  ok(await addOverride(a, '2026-12-17'));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ card_status: CARD_STATUS.Adjusted }) }));
  const gaps = refused(await a('submitMission', { missionId: 'M5', ownerNote: 'x' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.rule === 'L22' && /later than version \d+, the one you tested/.test(g.message)));
  const tested = (await rec(a, 'M5-C')).versionNo;
  const sc1 = (await rec(a, 'M5-C')).rows.seat_cards[0];
  const edited = ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm, for dispatch within 2 days' } }));
  assert.equal(edited.record.restartsTest, undefined, 'the test has ended: no confirmation, no restart');
  const h = await rec(a, 'M5-H');
  assert.equal(h.data.adjusted_version_no, tested + 1);
  assert.equal((await rec(a, 'M5-C')).rows.seat_cards[0].data.status, 'Adjusted');
  const missing = async () => ok(await a('home')).current.missing;
  assert.deepEqual(await missing(), [], 'Adjusted, with the new version, completes the mission (M5-Q9)');
  ok(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Withdrawn, status_reason: null } }));
  assert.ok((await missing()).some(g => g.recordId === 'M5-H' && /“Why \(plain facts\)”/.test(g.message)), 'Withdrawn says why');
  ok(await a('saveRecord', { recordId: 'M5-H', values: { status_reason: 'The seat holder was on leave for four of the seven days' } }));
  assert.deepEqual(await missing(), [], 'Withdrawn, with its reason, completes the mission too');
});

test('DR3 L17 the coach directs a reissue of an Official card; version 1 stays beside version 2 with the coach\'s reason, and the owner decides again', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { decide: 'Official' });
  const official = await rec(a, 'M5-C');
  refused(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M5-D', reason: 'x' }), 'rule', /^L17 DR3 L34 Only a locked Anchor, a frozen workflow, an Official Seat Card or a frozen baseline/);
  ok(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M5-C', reason: 'OD2 and OD3 were set by you, not the seat' }));
  const h = await rec(a, 'M5-H');
  assert.deepEqual([h.lock, h.data.card_status, h.data.official_declaration], [null, undefined, undefined]);
  // The reissued card is still the one the test took: changing it restarts the test once the owner confirms (L21).
  const sc1 = official.rows.seat_cards[0], change = { hesitation_note: 'OD2 and OD3 were mine: the seat needs the order book first' };
  refused(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: change }), 'rule', /^L21/);
  ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: change, confirmRestart: true }));
  const v = ok(await a('listVersions', { recordId: 'M5-C' }));
  assert.equal(v.at(-1).versionNo, official.versionNo + 1);
  assert.equal(v.at(-1).reason, 'Reissue directed by your coach: OD2 and OD3 were set by you, not the seat');
  assert.ok(v.find(x => x.versionNo === official.versionNo).lockedAt, 'the Official version stays as it was');
});

test('S10 S11 S12 P17 a standby week moves the handover test\'s end by 7 days, keeps the card pinned, and lets too few decisions be submitted', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { seen: [16, 17], overrides: [], decide: 'Withdrawn' });
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.rule === 'P17' && g.noteResolves && /2 real decisions, fewer than 3\. Submit after a standby week, or with a note/.test(g.message)));
  const before = await rec(a, 'M5-C');
  const out = ok(await a('requestStandby', { missionId: 'M5', note: 'Only two urgent orders came in this week' }));
  assert.deepEqual(out.practiceWindow, { start: '2026-12-15', lengthDays: 7, end: '2026-12-21', standbyDays: 7, endWithStandby: '2026-12-28' });
  const rules = await rec(a, 'M5-E');
  assert.deepEqual([rules.data.test_end_date, rules.data.standby_week_used, rules.data.test_length_days], ['2026-12-28', true, 7]);
  const after = await rec(a, 'M5-C');
  assert.deepEqual([after.pinnedBy, after.versionNo], [before.pinnedBy, before.versionNo], 'the test does not restart and the card stays pinned');
  const sub = ok(await a('submitMission', { missionId: 'M5' })).submission;
  assert.ok(sub.standbyId);
  assert.equal((await rec(a, 'M5-H')).data.seat_result, 'Too few decisions to say');
});

test('P15 HK-51 Step Ownership is built on the Mission 4 workflow: the frozen Version B, and an owning seat for each step its Five Questions name', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  const b = ok(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: stepOwners().filter(s => s.step !== 'Delivery').concat([{ step: 'Payment', owning_seat: 'The Accounts Clerk', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' }]) } }));
  const frozen = ok(await a('getRecord', { recordId: 'M4-A' }));
  assert.equal(b.linked[b.data.workflow_version_ref].versionNo, frozen.lock.versionNo);
  assert.equal(b.linked[b.data.workflow_version_ref].title, frozen.title, 'the link reads as the record\'s title and version, never an id');
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.rule === 'P15' && g.message === 'Step Ownership: give each step of your Mission 4 workflow one owning seat. No row yet for Delivery.'));
  refused(await a('addRow', { recordId: 'M5-B', table: 'step_owners', values: { step: 'Other step', owning_seat: 'x' } }), 'input', /Choose one of the listed answers/); // DEC-1, M5-Q6
  ok(await a('addRow', { recordId: 'M5-B', table: 'step_owners', values: { step: 'Payment', owning_seat: 'The Accounts Clerk', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' } }));
  const twice = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(twice.some(g => g.recordId === 'M5-B' && /“Payment” appears twice\. One step, one row\./.test(g.message)));
});

test('P17 P27 a Mission 5 submission lists every gap, each with its rule ID', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  const r = refused(await a('submitMission', { missionId: 'M5' }), 'rule', /^P17 Mission 5 is not ready to submit\. Decision Inventory: not started\./);
  // HK-75: an empty Founder Override Log is a valid log, so it need not be started.
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.recordId]), ['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-G', 'M5-H'].map(id => ['P17', id]));
  await setupM5(a);
  ok(await a('saveRecord', { recordId: 'M5-H', values: { q1_seat_decided_without_me: 'Not yet' } }));
  const home = ok(await a('home'));
  assert.equal(home.current.missionId, 'M5');
  const gaps = home.current.missing;
  assert.ok(gaps.every(g => g.rule && g.message), 'each gap names its rule');
  assert.ok(!gaps.some(g => g.recordId === 'M5-F'), 'HK-75: no override log is needed');
  assert.ok(gaps.some(g => g.rule === 'P17' && g.recordId === 'M5-G' && /Observed Decisions: not started/.test(g.message)));
  assert.ok(gaps.some(g => g.recordId === 'M5-H' && /“My decision”/.test(g.message)));
});

test('F12 F15 V14 HK-60 the Bonus 3 flags warn on Mission 5 fields, and never block; limit fields skip the money flag', async () => {
  const w = await m5World(), a = w.as('a');
  const out = ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions().map((d, i) => (i === 0 ? { ...d, seat_role: 'Me, the owner' } : d)) } }));
  assert.ok(out.flagsOpen.some(f => f.key === 'custom:seat' && f.rowId === out.rows.decisions[0].rowId));
  const b = ok(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: [{ step: 'Quotation', owning_seat: 'Mainly the Sales Coordinator', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' }] } }));
  assert.ok(b.flagsOpen.some(f => f.key === 'custom:oseat'));
  const card = seatCard(0, { limit_text: 'Discounts up to ₹5,000 on reasonable orders', escalation_condition: 'If it feels risky', escalates_to_seat: 'The Sales Manager or the owner',
    what_happens_next: 'They answer', outcome_owner: 'The founder', decision_owned: 'Discounts up to ₹5,000' });
  const c = ok(await a('saveRecord', { recordId: 'M5-C', values: { seat_cards: [card, seatCard(1), seatCard(2)] } }));
  const on = field => c.flagsOpen.filter(f => f.field === field).map(f => f.key);
  assert.deepEqual(on('limit_text'), ['custom:limit'], 'HK-60: a vague word is flagged; the amount is not');
  assert.ok(on('decision_owned').includes('money_figure'), 'other fields keep the money flag (F7)');
  assert.ok(on('escalation_condition').includes('custom:feeling'));
  assert.ok(on('escalates_to_seat').includes('custom:oneseat'));
  assert.ok(on('what_happens_next').includes('custom:nexttime'));
  assert.ok(on('outcome_owner').includes('custom:oowner'));
  const e = ok(await a('saveRecord', { recordId: 'M5-E', values: { override_definition: 'When I take over' } }));
  assert.ok(e.flagsOpen.some(f => f.key === 'custom:overridedef'));
});

test('V17 V1 Mission 5 records are the owner\'s and their coach\'s only; the People Role Map never leaves the app', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  for (const recordId of ['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-F', 'M5-G', 'M5-H']) {
    refused(await w.as('b')('getRecord', { recordId, ownerId: 'own_a' }), 'assign');
    refused(await w.as('ben')('getRecord', { recordId, ownerId: 'own_a' }), 'assign');
    ok(await w.as('asha')('getRecord', { recordId, ownerId: 'own_a' }));
  }
  refused(await w.as('b')('handoverView', { ownerId: 'own_a' }), 'assign');
  refused(await w.as('ben')('handoverView', { ownerId: 'own_a' }), 'assign');
  refused(await w.as('asha')('saveRecord', { recordId: 'M5-D', ownerId: 'own_a', values: { holders: [holder({ note: 'x' })] } }), 'role');
  assert.equal((await rec(a, 'M5-D')).rows.holders[0].data.role, 'Amplifier');
  const outbox = await w.store.find('hk_outbox', {});
  assert.ok(!JSON.stringify(outbox).includes('Amplifier'), 'no email carries the role map (V3)');
});

test('F14 K10 the coach sees Mission 5\'s prompts, the recomputed seat result and each observed decision beside the overrides of that day', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await setupM5(a, { start: '2026-12-01' });
  ok(await a('saveRecord', { recordId: 'M5-E', values: { announced_date: '2026-12-02' } })); // told after the test started
  ok(await addObs(a, '2026-12-02'));
  ok(await addObs(a, '2026-12-03', { decided_by: 'Owner decided' }));
  ok(await addObs(a, '2026-12-04', { decided_by: 'Escalated by condition', escalated: 'Yes', escalated_correctly: 'No', owner_answered_in_time: 'Yes' }));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ card_status: CARD_STATUS.Withdrawn }) }));
  const sub = ok(await a('submitMission', { missionId: 'M5' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const keys = view.prompts.map(p => p.key);
  for (const k of ['clean_override_log', 'unlogged_overrides', 'back_dated', 'condition_not_met', 'told_after_start', 'role_map']) assert.ok(keys.includes(k), k);
  assert.ok(view.prompts.every(p => !p.owner), 'coach-only prompts');
  const check = name => view.checks.find(c => c.name === name);
  assert.equal(view.checks.length, 10, 'his ten checks (HK-62)');
  for (const c of coachDef('M5').checks) for (const ref of c.evidence) // each check shows his evidence fields, with their words
    assert.ok(check(c.name).evidence.some(e => e.ref === ref && e.label && e.label !== e.field), `${c.name}: ${ref}`);
  assert.ok(check('overrides_logged_as_facts').prompts.some(p => p.key === 'clean_override_log'));
  assert.ok(check('overrides_logged_as_facts').prompts.some(p => p.key === 'unlogged_overrides'));
  assert.ok(check('seat_told_out_loud').prompts.some(p => p.key === 'told_after_start'));
  assert.ok(check('handover_chosen_well').prompts.some(p => p.key === 'role_map'));
  assert.deepEqual(check('result_matches_log').evidence.find(e => e.ref === 'M5-H.decisions_observed').values.map(v => v.value), [3]);
  assert.deepEqual(view.handover.map(d => [d.date, d.observed.map(o => o.code), d.overrides.map(o => o.code)]),
    [['2026-12-02', ['OD1'], []], ['2026-12-03', ['OD2'], []], ['2026-12-04', ['OD3'], []]]);
  // The owner never sees the coach's prompts (D4-4).
  assert.ok(!JSON.stringify(ok(await a('home'))).includes(COPY.conditionNotMet));
});

test('R7 S10 a Mission 5 resubmission adds no log rows, except in a standby week', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a);
  ok(await a('submitMission', { missionId: 'M5' }));
  await review(w, 'M5', { status: 'Needs resubmission', checks: { result_matches_log: 'fix' }, coachFeedback: 'Answer question 2 against the Day 1 count of 6.' });
  assert.equal(await state(w, 'M5'), 'Needs resubmission');
  refused(await addObs(a, '2026-12-19'), 'rule', /^R7 A resubmission fixes what your coach marked\. It adds nothing to your Observed Decisions, except in a standby week\./);
  refused(await a('saveRecord', { recordId: 'M5-A', values: { decisions: [] } }), 'rule', /^R7 .*Decision Inventory was not marked/);
  ok(await a('recordChange', { recordId: 'M5-H', values: { q2_overrides_count: 'One override against six on Day 1: five fewer' }, reason: 'My coach asked me to compare with Day 1' }));
  ok(await a('requestStandby', { missionId: 'M5', note: 'More urgent orders are due next week' }));
  ok(await addObs(a, '2026-12-19'));
});

test('U6 A15 HK-67 Mission 5 shows the approved names and the worksheet\'s seat results, and no Diamond line', async () => {
  const w = await m5World(), a = w.as('a');
  const m = ok(await a('getMission', { missionId: 'M5' }));
  assert.deepEqual(m.records.map(r => r.title), ['Decision Inventory', 'Step Ownership', 'Seat Cards', 'Seat Holder and People Role Map', 'Handover Rules',
    'Founder Override Log', 'Observed Decisions', 'Result and Seat Status', 'Mission 5 Coach Confirmation']);
  assert.equal(m.name, 'Chair');
  await setupM5(a);
  const results = new Set();
  for (const n of [2, 3]) { // too few, then three decisions with one without the owner
    ok(await addObs(a, '2026-12-1' + (4 + n)));
    if (n === 2) ok(await addObs(a, '2026-12-15', { decided_by: 'Owner decided' }));
    ok(await a('saveRecord', { recordId: 'M5-H', values: { q2_overrides_count: 'One' } }));
    ok(await addOverride(a, '2026-12-15'));
    results.add((await rec(a, 'M5-H')).data.seat_result);
  }
  assert.ok([...results].every(r => ['Seat decided without me', 'Seat did not decide without me', 'Too few decisions to say'].includes(r)));
  assert.ok(!JSON.stringify(m).includes('Diamond') && !JSON.stringify(await rec(a, 'M5-H')).includes('Diamond'), 'HK-67: no Diamond line');
});

test('P12 P15 P18 K7 a whole Mission 5 through the one door: from M4-H Confirmed to M5-I Confirmed, and Mission 6 opens', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  assert.deepEqual([await state(w, 'M5'), await state(w, 'M6')], ['Open', 'Locked'], 'P12');
  const home = ok(await a('home'));
  assert.ok(home.missions.find(m => m.missionId === 'M5').inApp, 'the Rod\'s Mission 5 station opens');
  await doM5(a, { decide: 'Official' });
  const view = ok(await a('handoverView', {}));
  assert.deepEqual([view.testId, view.card.code, view.observed.length, view.overrides.length, view.result.seat_result], ['H1', 'SC1', 3, 1, 'Seat decided without me']);
  const sub = ok(await a('submitMission', { missionId: 'M5', ownerNote: 'Three dates set by the seat' })).submission;
  assert.equal(await state(w, 'M5'), 'Submitted');
  refused(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: [] } }), 'rule', /^L15/);
  refused(await a('submitMission', { missionId: 'M6' }), 'rule', /^P18 Mission 6 opens when your coach confirms Mission 5\.|not in the app yet/);
  // K1 K2: the coach answers all ten of his checks; a flag (seat_decided_without_owner) does not stop a confirmation (K7).
  const c = w.as('asha');
  assert.deepEqual(checksOf('M5').map(x => x.name), ['seats_are_roles', 'one_owner_per_step', 'limits_clear_and_measurable', 'escalation_is_a_condition',
    'outcome_owner_on_each_card', 'handover_chosen_well', 'seat_told_out_loud', 'seat_decided_without_owner', 'overrides_logged_as_facts', 'result_matches_log']);
  refused(await c('saveCoachRecord', { submissionId: sub.id, checks: { seats_are_roles: 'pass' }, status: 'Confirmed' }), 'rule', /^K1/);
  refused(await c('saveCoachRecord', { submissionId: sub.id, checks: { seats_are_roles: 'flag' } }), 'input');
  await review(w, 'M5', { checks: { seat_decided_without_owner: 'flag', overrides_logged_as_facts: 'flag' } });
  assert.deepEqual([await state(w, 'M5'), await state(w, 'M6')], ['Confirmed', 'Open'], 'P18: Mission 6 opens on M5-I Confirmed');
  refused(await a('submitMission', { missionId: 'M6' }), 'rule', /^P19 Mission 6 is not ready to submit/); // Mission 6 is in the app (Phase 9)
  const cr = await w.store.one('hk_coach_records', { submissionId: sub.id });
  assert.deepEqual([cr.recordCode, cr.status, cr.resubmissionCount], ['M5-I', 'Confirmed', 0]);
  const mail = await w.store.find('hk_outbox', { userId: 'u_a' });
  assert.equal(mail.at(-1).subject, 'Mission 6 is open', 'HK-47: the next mission is in the app');
});

/* ---------------- the client's rules for Missions 5 to 9 (app_rules_M5-M9.json), on Mission 5 ---------------- */

test('P15 P16 nothing in Mission 5, the handover test included, starts until the Mission 4 coach record is Confirmed', async () => {
  const w = await world(), a = w.as('a'); // Missions 1 to 4 Open: Mission 4 is not confirmed
  const locked = /^P15 Mission 5 opens when your coach confirms Mission 4\./;
  refused(await a('saveRecord', { recordId: 'M5-E', values: handoverRules() }), 'rule', locked);
  refused(await addObs(a, '2026-12-16'), 'rule', locked);
  refused(await addOverride(a, '2026-12-16'), 'rule', locked);
});

test('L20 a [placeholder] left in any Seat Card limit stops the handover from starting; placeholders are allowed while drafting', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  const draft = ok(await a('saveRecord', { recordId: 'M5-C', values: { seat_cards: [seatCard(0), seatCard(1, { limit_text: 'Discounts up to [amount] on repeat orders' }), seatCard(2)] } }));
  ok(await a('saveRecord', { recordId: 'M5-D', values: holders() }));
  assert.equal(draft.rows.seat_cards[1].data.limit_text, 'Discounts up to [amount] on repeat orders', 'drafting with a placeholder is allowed');
  const r = refused(await a('saveRecord', { recordId: 'M5-E', values: handoverRules() }), 'rule', /^L20 /);
  assert.match(r.error, /SC2/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { ...handoverRules(), test_start_date: null } }));
  refused(await addObs(a, '2026-12-16'), 'rule', /^L20 /);
  refused(await addOverride(a, '2026-12-16'), 'rule', /^L20 /);
  ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: draft.rows.seat_cards[1].rowId, values: { limit_text: 'Discounts up to 5 percent on repeat orders' } }));
  ok(await a('saveRecord', { recordId: 'M5-E', values: { test_start_date: '2026-12-15' } }));
  ok(await addObs(a, '2026-12-16'));
});

test('F17 Mission 5\'s self-check answers carry no penalty: honest answers stop nothing, and the coach sees them beside the evidence', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { decide: 'Withdrawn' });
  const A = await rec(a, 'M5-A'), B = await rec(a, 'M5-B'), C = await rec(a, 'M5-C');
  ok(await a('editRow', { recordId: 'M5-A', table: 'decisions', rowId: A.rows.decisions[1].rowId, values: { stranger_test: 'No' } }));
  ok(await a('editRow', { recordId: 'M5-B', table: 'step_owners', rowId: B.rows.step_owners[0].rowId, values: { owner_name_hovering: 'Yes', decides_same_as_owner: 'No' } }));
  ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: C.rows.seat_cards[1].rowId, values: { read_aloud_done: 'No', two_people_test: 'No' } }));
  const sub = ok(await a('submitMission', { missionId: 'M5' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const self = view.checks.flatMap(c => c.evidence).filter(e => e.selfCheck);
  const mine = SELF_CHECKS.filter(r => r.startsWith('M5-'));
  assert.deepEqual(mine, ['M5-A.stranger_test', 'M5-B.decides_same_as_owner', 'M5-B.owner_name_hovering', 'M5-C.read_aloud_done', 'M5-C.two_people_test']);
  // His ten checks cite every one but decides_same_as_owner, which stays a self-check on its record (HK-75).
  assert.deepEqual([...new Set(self.map(e => e.ref))].sort(), mine.filter(r => r !== 'M5-B.decides_same_as_owner').sort());
  assert.ok(self.every(e => e.note === COPY.selfCheck));
  assert.ok(self.find(e => e.ref === 'M5-B.owner_name_hovering').values.some(v => v.value === true), 'the honest answer (Yes), beside the evidence');
});

test('U7 the illustrative cases are labelled: Mission 5\'s own words name none of them without “illustrative”', () => {
  const texts = [...Object.values(COPY), ...Object.values(LABELS),
    ...missionRecords('M5').flatMap(r => [r.title, r.note, ...r.fields.flatMap(f => [f.label, f.rule_text, f.note, ...(f.choices || [])])]),
    ...coachDef('M5').checks.flatMap(c => [c.label, c.criterion, c.app_hint, c.note])].filter(t => typeof t === 'string');
  for (const t of texts) for (const name of ['Richard', 'Rajesh', 'Ganesh', 'Raghav', 'Rekha', 'Ramesh', 'sample trading business'])
    if (t.includes(name)) assert.match(t, /illustrative/i, `“${name}” in “${t}”`);
});

test('F12 F15 HK-60 every flag word the client lists for M5-A to M5-G warns on its field and blocks nothing', async () => {
  const w = await m5World(), a = w.as('a');
  const keys = (out, field) => out.flagsOpen.filter(f => f.field === field).map(f => f.key);
  // M5-A: a private name in the decision and the seat; a high-stakes decision selected.
  const A = ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions().map((d, i) => (i === 0 ? { ...d, decision_text: 'When Suresh asks for a rush date', seat_role: 'Anitha at dispatch', high_stakes: 'Yes', high_stakes_reason: 'It comes every day' } : d)) } }));
  assert.ok(keys(A, 'decision_text').includes('private_name') && keys(A, 'seat_role').includes('private_name'));
  assert.ok(A.flagsOpen.some(f => f.field === 'selected' && /High-stakes decisions wait/.test(f.message)));
  // M5-B: "mainly", "with help from" or two seats.
  const B = ok(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: stepOwners() } }));
  for (const seat of ['Mainly the Sales Coordinator', 'The Sales Coordinator with help from dispatch', 'The Sales Coordinator and the Dispatch Coordinator']) {
    const out = ok(await a('editRow', { recordId: 'M5-B', table: 'step_owners', rowId: B.rows.step_owners[0].rowId, values: { owning_seat: seat } }));
    assert.ok(out.record.flagsOpen.some(f => f.rowId === out.row.rowId && f.field === 'owning_seat' && f.key === 'custom:oseat'), seat);
  }
  // M5-C: limits with no measure; feeling words in an escalation (F15). A figure in a limit is not money (HK-60).
  const vague = ['reasonable', 'normal', 'as needed', 'whatever comes up'], feeling = ['if unsure', 'if risky', 'if it feels big', 'uncomfortable'];
  const C = ok(await a('saveRecord', { recordId: 'M5-C', values: seatCards() }));
  for (let i = 0; i < 4; i++) {
    const out = ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: C.rows.seat_cards[0].rowId, values: { limit_text: `Up to 5,000 rupees, ${vague[i]}`, escalation_condition: `Send it up ${feeling[i]}` } }));
    const first = out.record.flagsOpen.filter(f => f.rowId === out.row.rowId);
    assert.ok(first.some(f => f.field === 'limit_text' && f.key === 'custom:limit'), vague[i]);
    assert.ok(first.some(f => f.field === 'escalation_condition' && f.key === 'custom:feeling'), feeling[i]);
    assert.ok(!first.some(f => f.field === 'limit_text' && f.key === 'money_figure'), 'HK-60');
  }
  // M5-F and M5-G: verdict words in what I did and the result.
  ok(await a('saveRecord', { recordId: 'M5-D', values: holders() }));
  ok(await a('saveRecord', { recordId: 'M5-E', values: handoverRules() }));
  const F = ok(await addOverride(a, '2026-12-16', { what_i_did: 'I stepped in because the seat was careless' }));
  const G = ok(await addObs(a, '2026-12-16', { result_as_fact: 'The seat was lazy about the date' }));
  assert.ok(F.record.flagsOpen.some(f => f.field === 'what_i_did' && f.key === 'verdict_word'));
  assert.ok(G.record.flagsOpen.some(f => f.field === 'result_as_fact' && f.key === 'verdict_word'));
});

test('V16 V20 Mission 5\'s group patterns are counts only: no name, figure or private text, and nothing of the coach\'s feedback; only the coach writes the coach record', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { decide: 'Withdrawn' });
  const C = await rec(a, 'M5-C');
  ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: C.rows.seat_cards[1].rowId, values: { limit_text: 'Discounts up to ₹5,000 on repeat orders, as Suresh agreed' } }));
  const sub = ok(await a('submitMission', { missionId: 'M5' })).submission;
  refused(await a('saveCoachRecord', { submissionId: sub.id, checks: {} }), 'role');
  await review(w, 'M5', { status: 'Needs resubmission', checks: { limits_clear_and_measurable: 'fix' }, coachFeedback: 'The ₹5,000 limit on SC2 names Suresh. Write the seat.' });
  for (const who of ['asha', 'admin']) {
    const p = ok(await w.as(who)('patterns', { cohortId: 'coh_1', missionId: 'M5' }));
    assert.deepEqual(p.checks.filter(c => c.fix || c.flag).map(c => [c.name, c.fix, c.flag]), [['limits_clear_and_measurable', 1, 0]]);
    const text = JSON.stringify(p);
    for (const secret of ['5,000', '₹', 'Suresh', 'Lakshmi', 'own_a', 'u_a', 'SC2', 'Discounts', 'Write the seat', 'Dispatch Coordinator'])
      assert.ok(!text.includes(secret), `patterns must not contain ${secret}`);
  }
});

test('V18 V19 nothing from Mission 5 goes to the Community or to AI: no function does it, and the emails carry no owner text', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { decide: 'Official' });
  ok(await a('submitMission', { missionId: 'M5' }));
  await review(w, 'M5');
  assert.deepEqual(w.B.functions().filter(n => /community|post|share|publish|suggest|openai|llm|^ai[A-Z]/i.test(n)), []);
  const mail = JSON.stringify(await w.store.find('hk_outbox', {}));
  for (const owned of [seatCard(0).decision_owned, seatCard(0).limit_text, SEATS[0], decisions()[0].decision_text, 'Amplifier'])
    assert.ok(!mail.includes(owned), owned);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies || {}).filter(d => d !== '@diamond/core'), [], 'no AI client, nor any other package');
});

test('R8 Mission 5 keeps R1 to R7: one resubmission within 7 days of the feedback, a second coach record, and no second resubmission', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { decide: 'Withdrawn' });
  ok(await a('submitMission', { missionId: 'M5' }));
  await review(w, 'M5', { status: 'Needs resubmission', checks: { result_matches_log: 'fix' }, coachFeedback: 'Answer question 2 against the Day 1 count of 6.' });
  assert.equal((await w.store.one('hk_missions', { ownerId: 'own_a', missionId: 'M5' })).resubmissionDueOn, '2026-12-11', '7 days after the feedback');
  ok(await a('saveRecord', { recordId: 'M5-H', values: { q2_overrides_count: 'One override against six on Day 1: five fewer' } }));
  ok(await a('resubmitMission', { missionId: 'M5' }));
  await review(w, 'M5', { status: 'Needs resubmission', checks: { result_matches_log: 'fix' }, coachFeedback: 'Question 3 still names no reason.' });
  refused(await a('resubmitMission', { missionId: 'M5' }), 'rule', /^R4 /);
  const records = (await w.store.find('hk_coach_records', { missionId: 'M5' })).sort((x, y) => x.resubmissionCount - y.resubmissionCount);
  assert.deepEqual(records.map(r => [r.recordCode, r.status, r.resubmissionCount]), [['M5-I', 'Needs resubmission', 0], ['M5-I', 'Needs resubmission', 1]]);
});

test('A8 every Mission 5 record carries its owner, cohort, mission and the times it was made and changed', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  for (const r of await w.store.find('hk_records', { ownerId: 'own_a', missionId: 'M5' }))
    assert.ok(r.ownerId === 'own_a' && r.cohortId === 'coh_1' && r.missionId === 'M5' && r.createdAt && r.updatedAt, r.recordId);
});
