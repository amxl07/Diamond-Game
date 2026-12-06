// Mission 5 (Chair), from its approved draft (spec/hackathon/drafts/M5): the Decision Inventory, Step Ownership, Seat
// Cards, the seat holder, the handover test with its two logs, the result and the card's status, and the coach's
// M5-I. Tests are named by rule ID. Every business and person here is invented (illustrative).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, register } from './world.js';
import { through, review, pending, state, checksOf, decisions, stepOwners, seatCard, seatCards, holder, handoverRules, override, observed,
  result5, CARD_STATUS, setupM5, doM5, OFFICIAL, SEATS } from './journey.js';
import { COPY } from '../src/config/copy.js';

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

test('A14 Mission 5 codes: decisions D1 to D10, Seat Cards SC1 to SC3, overrides O1, observed decisions OD1; a code is never reused', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  assert.deepEqual((await rec(a, 'M5-A')).rows.decisions.map(r => r.code), ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10']);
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

test('L18 exactly three decisions are chosen; only a chosen decision can have a Seat Card or be handed over; a high-stakes choice needs a reason', async () => {
  const w = await m5World(), a = w.as('a');
  const four = decisions().map((d, i) => (i === 3 ? { ...d, selected: 'Yes', seat_role: SEATS[0], stranger_test: 'Yes', high_stakes: 'Yes' } : d));
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: four } }));
  refused(await a('saveRecord', { recordId: 'M5-C', values: { seat_cards: [seatCard(0, { decision_ref: 'D5' })] } }), 'input', /^L18 New seat card, .*D5 is not one of the three decisions you chose/);
  refused(await a('saveRecord', { recordId: 'M5-D', values: { ...holder(), handover_decision_ref: 'D6' } }), 'input', /^L18 .*D6 is not one of the three decisions you chose/);
  const options = (await rec(a, 'M5-C')).options['seat_cards.decision_ref'];
  assert.deepEqual(options.map(o => o.value), ['D1', 'D2', 'D3', 'D4'], 'only chosen decisions are offered');
  ok(await a('saveRecord', { recordId: 'M5-C', values: { ...seatCards(), seat_cards: [seatCard(0), seatCard(1), seatCard(2, { decision_ref: 'D1' })] } }));
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  const l18 = gaps.filter(g => g.rule === 'L18').map(g => g.message);
  assert.ok(l18.includes('Decision Inventory: choose exactly three decisions. You have chosen 4.'));
  assert.ok(l18.includes('Seat Cards SC1 and SC3 are both for D1. One card for each chosen decision.'));
  // B3L1: a chosen high-stakes decision needs a reason (P14, the worksheet's rule).
  assert.ok(gaps.some(g => g.recordId === 'M5-A' && /D4: complete .*If chosen and high stakes: why am I choosing/.test(g.message)));
});

test('A12 the People Role Map is calculated from power and willingness, never typed; Neutral and Blocker are shown to the coach with the worksheet\'s advice', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  for (const [power, will, role] of [['High', 'High', 'Amplifier'], ['High', 'Low', 'Blocker'], ['Low', 'High', 'Anchor'], ['Low', 'Low', 'Neutral']]) {
    const out = ok(await a('saveRecord', { recordId: 'M5-D', values: { ...holder(), power_over_outcome: power, willingness: will, holder_role: 'Amplifier' } }));
    assert.equal(out.data.holder_role, role, `${power} power, ${will} willingness`);
  }
});

test('A10 M5-Q11 HK-52 the seat holder is picked from the Person Register; once Mission 1 is Confirmed a person can be added past its eight', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  refused(await a('saveRecord', { recordId: 'M5-D', values: { ...holder(), seat_holder_ref: 'P12' } }), 'input', /^A10 .*“P12” is not in your Person Register/);
  const added = ok(await a('addRow', { recordId: 'M1-C', table: 'register', values: { function: 'Sets dispatch dates', step_in_chain: 'Delivery', what_they_touch: 'Order book', name_private: 'Rekha Nair' } }));
  assert.equal(added.row.code, 'P9');
  const out = ok(await a('saveRecord', { recordId: 'M5-D', values: { ...holder(), seat_holder_ref: 'P9' } }));
  assert.equal(out.linked.P9.data.function, 'Sets dispatch dates');
  assert.ok(!JSON.stringify((await rec(a, 'M5-D')).data).includes('Rekha'), 'the name stays in M1-C name_private (V2)');
});

test('P17 the handover test cannot start until its Seat Card is complete, one willing person is named and the seat holder was told out loud', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  const notYet = /^P17 The handover test cannot start yet\. Still needed: /;
  // No card for the handed-over decision yet: no start date, and no log rows.
  ok(await a('saveRecord', { recordId: 'M5-D', values: holder() }));
  refused(await a('saveRecord', { recordId: 'M5-E', values: handoverRules() }), 'rule', notYet);
  ok(await a('saveRecord', { recordId: 'M5-C', values: { ...seatCards(), seat_cards: [seatCard(0, { empty_chair: 'No', uses_category: 'No', uses_condition: 'No' }), seatCard(1), seatCard(2)] } }));
  const r = refused(await a('saveRecord', { recordId: 'M5-E', values: handoverRules() }), 'rule', notYet);
  assert.match(r.error, /a measurable form for the limit on SC1; the empty-chair test answered Yes on SC1/);
  const sc1 = (await rec(a, 'M5-C')).rows.seat_cards[0];
  ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { empty_chair: 'Yes', uses_condition: 'Yes' } }));
  ok(await a('saveRecord', { recordId: 'M5-D', values: { one_willing_person: false } }));
  refused(await a('saveRecord', { recordId: 'M5-E', values: { ...handoverRules(), announced_out_loud: false } }), 'rule', /one willing person named as the seat holder; the seat holder told out loud\.$/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { ...handoverRules(), announced_out_loud: false, test_start_date: null } })); // no start date: saved
  refused(await addObs(a, '2026-12-16'), 'rule', notYet);
  ok(await a('saveRecord', { recordId: 'M5-D', values: { one_willing_person: true } }));
  ok(await a('saveRecord', { recordId: 'M5-E', values: { announced_out_loud: true } }));
  refused(await addObs(a, '2026-12-16'), 'rule', /^L19 Write your Handover Rules, with the test start date/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { test_start_date: '2026-12-15' } }));
  ok(await addObs(a, '2026-12-16'));
});

test('L19 A13 the first log row pins the Seat Cards and Handover Rules; an edit asks to restart the test, earlier rows stay against it; the override definition is not weakened; the test is 7 to 10 days', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  const rules0 = await rec(a, 'M5-E');
  assert.equal(rules0.data.test_length_days, 7, 'A13: 7 days unless set');
  assert.equal(rules0.data.override_definition, 'Any time I stepped into a decision that belongs to the seat, without being asked through the agreed escalation.');
  refused(await a('saveRecord', { recordId: 'M5-E', values: { test_length_days: 11 } }), 'input', /from 7 to 10/);
  refused(await a('saveRecord', { recordId: 'M5-E', values: { test_length_days: 6 } }), 'input', /from 7 to 10/);
  ok(await a('saveRecord', { recordId: 'M5-E', values: { test_length_days: 10 } }));
  const first = ok(await addObs(a, '2026-12-16'));
  assert.equal(first.row.testId, 'H1', 'handover tests are H1, H2, never Mission 4\'s T1');
  const cards = await rec(a, 'M5-C'), rules = await rec(a, 'M5-E');
  assert.deepEqual([cards.pinnedBy, rules.pinnedBy], ['H1', 'H1']);
  assert.equal(rules.data.card_version_pinned, cards.versionNo);
  assert.equal(cards.rows.seat_cards[0].data.card_status, 'In test');
  assert.deepEqual(cards.rows.seat_cards.slice(1).map(r => r.data.card_status), ['Draft', 'Draft']);
  // L19: an edit to the pinned card asks first; confirmed, it is a new version and the test restarts.
  const sc1 = cards.rows.seat_cards[0];
  refused(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm' } }), 'rule', /^L19 Your handover test is running on this version/);
  refused(await a('saveRecord', { recordId: 'M5-E', values: { override_definition: 'When I step in' }, confirmRestart: true }), 'rule', /^L19 The override definition may be added to, not weakened/);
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

test('A8 L23 HK-50 both logs stamp each row with the system time, mark a row saved later than its date as back-dated, and never withdraw a row', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a, { start: '2026-12-01' });
  ok(await addObs(a, '2026-12-04')); // today: not back-dated
  const late = ok(await addObs(a, '2026-12-02'));
  assert.equal(late.row.backDated, true);
  assert.equal(late.row.data.entry_timestamp, '2026-12-04T06:30:00.000Z');
  const o = ok(await addOverride(a, '2026-12-03'));
  assert.equal(o.row.backDated, true);
  refused(await a('withdrawRow', { recordId: 'M5-F', table: 'override_log', rowId: o.row.rowId, reason: 'Logged twice' }), 'rule', /^L23 An override stays on its log/);
  refused(await a('withdrawRow', { recordId: 'M5-G', table: 'observed_decisions', rowId: late.row.rowId, reason: 'x' }), 'rule', /^L23 An observed decision stays on its log/);
  const edited = ok(await a('editRow', { recordId: 'M5-F', table: 'override_log', rowId: o.row.rowId, values: { reason: 'Boundary unclear', entry_timestamp: '2026-12-03T00:00:00.000Z' } }));
  assert.equal(edited.row.history[0].data.reason, 'Habit', 'the earlier text stays for the coach');
  assert.equal(edited.row.data.entry_timestamp, '2026-12-04T06:30:00.000Z', 'the time is the system\'s: what the owner sends for it is ignored');
});

test('A9 the Handover Rules link the card under test, its limit and escalation, the holder and the Day 1 override count (from D1V3 when imported)', async () => {
  const w = await m5World(), a = w.as('a');
  ok(await a('importDay1', { file: { worksheet_id: 'D1V3', version: '1.0', fields: { owner_overrides_total: 9 } } }));
  await setupM5(a);
  const r = await rec(a, 'M5-E');
  assert.deepEqual([r.data.seat_card_ref, r.data.seat_holder_ref, r.data.limit_shown, r.data.escalation_shown, r.data.day1_override_baseline],
    ['SC1', 'P4', seatCard(0).limit_text, seatCard(0).escalation_condition, 9]);
  assert.equal(r.linked.SC1.data.seat_role, SEATS[0]);
  assert.equal(r.data.test_end_date, '2026-12-21'); // 7 days from 15 December
  const b = await rec(a, 'M5-B');
  assert.equal(b.data.workflow_ref, undefined, 'P18: no Mission 4 workflow in this owner\'s records yet');
});

test('A11 L24 the seat result is calculated from the latest test; the answer to stepping in must agree with the override log', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  ok(await addObs(a, '2026-12-16'));
  ok(await addObs(a, '2026-12-17', { decided_by: 'Escalated to me by the stated condition', escalated: 'Yes', escalated_correctly: 'Yes' }));
  let h = ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ any_override: 'No' }) }));
  assert.equal(h.data.seat_result, 'Too few decisions to say');
  assert.ok(h.flagsOpen.some(f => f.key === 'too_few'), 'B3L5\'s result warning, a hint (HK-49)');
  ok(await addObs(a, '2026-12-18', { decided_by: 'I decided' }));
  h = await rec(a, 'M5-H');
  assert.deepEqual([h.data.decisions_observed, h.data.decided_without_owner, h.data.escalated_by_condition, h.data.correct_escalations, h.data.seat_result],
    [3, 1, 1, 1, 'Seat decided without me']);
  assert.ok(h.flagsOpen.some(f => f.key === 'unlogged_overrides'));
  // L24: No with an override logged, and Yes with none, both stop the submission.
  ok(await addOverride(a, '2026-12-18'));
  let gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.rule === 'L24' && /answered No to stepping in, but your Founder Override Log has 1 override/.test(g.message)));
  assert.equal((await rec(a, 'M5-H')).data.seat_result, undefined, 'no result while the answer and the log disagree');
  h = ok(await a('saveRecord', { recordId: 'M5-H', values: { any_override: 'Yes' } }));
  assert.deepEqual([h.data.overrides_logged, h.data.most_common_reason, h.data.overrides_by_reason],
    [1, 'Habit', 'Boundary unclear: 0; Low confidence in the person: 0; Habit: 1; Genuine exception: 0']);
  gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(!gaps.some(g => g.rule === 'L24'));
  // Escalations by the stated condition are not overrides (A11).
  assert.equal(h.data.overrides_logged, 1);
});

test('L20 L21 only the owner makes a card Official, only on Seat decided without me with the typed declaration; the server stamps it, and later changes are dated decisions', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  for (const d of ['2026-12-16', '2026-12-17']) ok(await addObs(a, d));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ any_override: 'No' }) }));
  refused(await a('makeCardOfficial', { declaration: OFFICIAL }), 'rule', /^L20 A card is made Official only on the seat result “Seat decided without me”.*Your logs say “Too few decisions to say”/);
  refused(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Official } }), 'rule', /^L20 Making the card Official is its own step/);
  ok(await addObs(a, '2026-12-18'));
  refused(await a('makeCardOfficial', { declaration: 'I agree' }), 'input', /^L20 Type the declaration: “This is now my official way of working\.”/);
  refused(await w.as('asha')('makeCardOfficial', { ownerId: 'own_a', declaration: OFFICIAL }), 'role');
  const out = ok(await a('makeCardOfficial', { declaration: 'this is now my official way of working' }));
  assert.equal(out.data.card_status, CARD_STATUS.Official);
  assert.equal(out.data.official_timestamp, '2026-12-04T06:30:00.000Z', 'the server\'s time');
  assert.equal(out.lock.kind, 'official');
  const cards = await rec(a, 'M5-C');
  assert.equal(cards.rows.seat_cards[0].data.card_status, 'Official');
  // L21: read-only; a change is a dated decision with a reason, kept in the change log.
  refused(await a('saveRecord', { recordId: 'M5-C', values: { foundation_statement: 'x' } }), 'rule', /^L21 Your Seat Card is Official\. Once official, the card changes only by a deliberate decision/);
  refused(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Withdrawn } }), 'rule', /^L21/);
  const changed = ok(await a('recordChange', { recordId: 'M5-C', values: { seat_cards: [{ rowId: cards.rows.seat_cards[1].rowId, limit_text: 'Discounts up to 4 percent on repeat orders' }] }, reason: 'The margin review lowered the discount' }));
  assert.equal(changed.changeLog.at(-1).reason, 'The margin review lowered the discount');
  const after = await rec(a, 'M5-C'); // read again: the lock and the change log were saved
  assert.equal(after.lock.versionNo, after.versionNo);
  assert.equal(after.data.change_log.length, 1);
  assert.equal(after.linked[after.data.change_log[0]].versionNo, after.versionNo);
  assert.equal(after.pinnedBy, null, 'a decided card asks for no restart: the test is over (L22)');
});

test('L22 Adjusted needs what changed and a new Seat Card version later than the one tested; Withdrawn needs the reason from the logs', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await setupM5(a);
  for (const d of ['2026-12-16', '2026-12-17', '2026-12-18']) ok(await addObs(a, d));
  ok(await addOverride(a, '2026-12-17'));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ card_status: CARD_STATUS.Adjusted }) }));
  let gaps = refused(await a('submitMission', { missionId: 'M5', ownerNote: 'x' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.recordId === 'M5-H' && /What I changed on the card/.test(g.message)), 'adjusted_change is required');
  assert.ok(gaps.some(g => g.rule === 'L22' && /later than version \d+, the one you tested/.test(g.message)));
  ok(await a('saveRecord', { recordId: 'M5-H', values: { adjusted_change: 'The cut-off moves to 3 pm' } }));
  const tested = (await rec(a, 'M5-C')).versionNo;
  const sc1 = (await rec(a, 'M5-C')).rows.seat_cards[0];
  const edited = ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm, for dispatch within 2 days' } }));
  assert.equal(edited.record.restartsTest, undefined, 'the test has ended: no confirmation, no restart');
  const h = await rec(a, 'M5-H');
  assert.equal(h.data.adjusted_version_no, tested + 1);
  assert.equal((await rec(a, 'M5-C')).rows.seat_cards[0].data.card_status, 'Adjusted');
  const missing = async () => ok(await a('home')).current.missing;
  assert.deepEqual(await missing(), [], 'Adjusted, with what changed and the new version, completes the mission (M5-Q9)');
  ok(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Withdrawn, status_reason: null } }));
  assert.ok((await missing()).some(g => g.recordId === 'M5-H' && /Why \(plain facts\) is required/.test(g.message)), 'Withdrawn says why');
  ok(await a('saveRecord', { recordId: 'M5-H', values: { status_reason: 'The seat holder was on leave for four of the seven days' } }));
  assert.deepEqual(await missing(), [], 'Withdrawn, with its reason, completes the mission too');
});

test('L25 the coach directs a reissue of an Official card; version 1 stays beside version 2 with the coach\'s reason, and the owner decides again', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { decide: 'Official' });
  const official = await rec(a, 'M5-C');
  refused(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M5-D', reason: 'x' }), 'rule', /^L17 L25 Only a locked Anchor, a frozen workflow or an Official Seat Card/);
  ok(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M5-C', reason: 'OD2 and OD3 were set by you, not the seat' }));
  const h = await rec(a, 'M5-H');
  assert.deepEqual([h.lock, h.data.card_status, h.data.official_declaration], [null, undefined, undefined]);
  // The reissued card is still the one the test took: changing it restarts the test once the owner confirms (L19).
  refused(await a('saveRecord', { recordId: 'M5-C', values: { foundation_statement: 'Urgent orders get their dispatch date from one seat, by a written rule.' } }), 'rule', /^L19/);
  ok(await a('saveRecord', { recordId: 'M5-C', values: { foundation_statement: 'Urgent orders get their dispatch date from one seat, by a written rule.' }, confirmRestart: true }));
  const v = ok(await a('listVersions', { recordId: 'M5-C' }));
  assert.equal(v.at(-1).versionNo, official.versionNo + 1);
  assert.equal(v.at(-1).reason, 'Reissue directed by your coach: OD2 and OD3 were set by you, not the seat');
  assert.ok(v.find(x => x.versionNo === official.versionNo).lockedAt, 'the Official version stays as it was');
});

test('S10 S11 a standby week moves the handover test\'s end by 7 days, keeps the card pinned, and lets too few decisions be submitted', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await doM5(a, { seen: [16, 17], overrides: [], decide: 'Withdrawn' });
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.rule === 'S11' && g.noteResolves && /2 real decisions, fewer than 3\. Submit after a standby week, or with a note/.test(g.message)));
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

test('P18 HK-51 Step Ownership is built on the Mission 4 workflow: the frozen Version B, and an owning seat for each step its Five Questions name', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  const b = ok(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: stepOwners().filter(s => s.step !== 'Delivery').concat([{ step: 'Payment', owning_seat: 'The Accounts Clerk', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' }]) } }));
  const frozen = ok(await a('getRecord', { recordId: 'M4-A' }));
  assert.equal(b.linked[b.data.workflow_ref].versionNo, frozen.lock.versionNo);
  assert.equal(b.linked[b.data.workflow_ref].title, frozen.title, 'the link reads as the record\'s title and version, never an id');
  const gaps = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(gaps.some(g => g.rule === 'P18' && g.message === 'Step Ownership: give each step of your Mission 4 workflow one owning seat. No row yet for Delivery.'));
  refused(await a('addRow', { recordId: 'M5-B', table: 'step_owners', values: { step: 'Other step', owning_seat: 'x' } }), 'input', /Choose one of the listed answers/); // DEC-1, M5-Q6
  ok(await a('addRow', { recordId: 'M5-B', table: 'step_owners', values: { step: 'Payment', owning_seat: 'The Accounts Clerk', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' } }));
  const twice = refused(await a('submitMission', { missionId: 'M5' }), 'rule').details.gaps;
  assert.ok(twice.some(g => g.recordId === 'M5-B' && /“Payment” appears twice\. One step, one row\./.test(g.message)));
});

test('P16 a Mission 5 submission lists every gap, each with its rule ID', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  const r = refused(await a('submitMission', { missionId: 'M5' }), 'rule', /^P16 Mission 5 is not ready to submit\. Decision Inventory: not started\./);
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.recordId]), ['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-F', 'M5-G', 'M5-H'].map(id => ['P16', id]));
  await setupM5(a);
  ok(await a('saveRecord', { recordId: 'M5-H', values: { any_override: 'No' } }));
  const home = ok(await a('home'));
  assert.equal(home.current.missionId, 'M5');
  const gaps = home.current.missing;
  assert.ok(gaps.every(g => g.rule && g.message), 'each gap names its rule');
  assert.ok(!gaps.some(g => g.recordId === 'M5-F'), 'L24: no override log is needed after No');
  assert.ok(gaps.some(g => g.rule === 'P16' && g.recordId === 'M5-G' && /Observed Decisions: not started/.test(g.message)));
  assert.ok(gaps.some(g => g.recordId === 'M5-H' && /My decision is required/.test(g.message)));
});

test('F12 F13 the Bonus 3 flags warn on Mission 5 fields, and never block; limit fields skip the money flag', async () => {
  const w = await m5World(), a = w.as('a');
  const out = ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions().map((d, i) => (i === 0 ? { ...d, seat_role: 'Me, the owner' } : d)) } }));
  assert.ok(out.flagsOpen.some(f => f.key === 'custom:seat' && f.rowId === out.rows.decisions[0].rowId));
  const b = ok(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: [{ step: 'Quotation', owning_seat: 'Mainly the Sales Coordinator', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' }] } }));
  assert.ok(b.flagsOpen.some(f => f.key === 'custom:oseat'));
  const card = seatCard(0, { limit_text: 'Discounts up to ₹5,000 on reasonable orders', escalation_condition: 'If it feels risky', escalates_to: 'The Sales Manager or the owner',
    what_happens_next: 'They answer', outcome_owner: 'The founder', decision_owned: 'Discounts up to ₹5,000', approve_but_someone_else_answers: 'Yes', who_answers_today: SEATS[1] });
  const c = ok(await a('saveRecord', { recordId: 'M5-C', values: { ...seatCards(), seat_cards: [card, seatCard(1), seatCard(2)] } }));
  const on = field => c.flagsOpen.filter(f => f.field === field).map(f => f.key);
  assert.deepEqual(on('limit_text'), ['custom:limit'], 'F13: a vague word is flagged; the amount is not');
  assert.ok(on('decision_owned').includes('money_figure'), 'other fields keep the money flag (F7)');
  assert.ok(on('escalation_condition').includes('custom:feeling'));
  assert.ok(on('escalates_to').includes('custom:oneseat'));
  assert.ok(on('what_happens_next').includes('custom:nexttime'));
  assert.ok(on('outcome_owner').includes('custom:oowner'));
  assert.ok(on('approve_but_someone_else_answers').includes('hidden_authority'), 'B3L3\'s hint on the card (M5-Q2)');
  const e = ok(await a('saveRecord', { recordId: 'M5-E', values: { override_definition: 'When I take over' } }));
  assert.ok(e.flagsOpen.some(f => f.key === 'custom:overridedef'));
});

test('V14 Mission 5 records are the owner\'s and their coach\'s only; the People Role Map never leaves the app', async () => {
  const w = await m5World(), a = w.as('a');
  await setupM5(a);
  for (const recordId of ['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-F', 'M5-G', 'M5-H']) {
    refused(await w.as('b')('getRecord', { recordId, ownerId: 'own_a' }), 'assign');
    refused(await w.as('ben')('getRecord', { recordId, ownerId: 'own_a' }), 'assign');
    ok(await w.as('asha')('getRecord', { recordId, ownerId: 'own_a' }));
  }
  refused(await w.as('b')('handoverView', { ownerId: 'own_a' }), 'assign');
  refused(await w.as('ben')('handoverView', { ownerId: 'own_a' }), 'assign');
  refused(await w.as('asha')('saveRecord', { recordId: 'M5-D', ownerId: 'own_a', values: { holder_note: 'x' } }), 'role');
  assert.equal((await rec(a, 'M5-D')).data.holder_role, 'Amplifier');
  const outbox = await w.store.find('hk_outbox', {});
  assert.ok(!JSON.stringify(outbox).includes('Amplifier'), 'no email carries the role map (V3)');
});

test('F14 K10 the coach sees Mission 5\'s prompts, the recomputed seat result and each observed decision beside the overrides of that day', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  await setupM5(a, { start: '2026-12-01' });
  ok(await a('saveRecord', { recordId: 'M5-E', values: { announced_date: '2026-12-02' } })); // told after the test started
  ok(await addObs(a, '2026-12-02'));
  ok(await addObs(a, '2026-12-03', { decided_by: 'I decided' }));
  ok(await addObs(a, '2026-12-04', { decided_by: 'Escalated to me by the stated condition', escalated: 'Yes', escalated_correctly: 'No' }));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ any_override: 'No', card_status: CARD_STATUS.Withdrawn }) }));
  const sub = ok(await a('submitMission', { missionId: 'M5' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const keys = view.prompts.map(p => p.key);
  for (const k of ['clean_override_log', 'unlogged_overrides', 'back_dated', 'condition_not_met', 'told_after_start', 'role_map']) assert.ok(keys.includes(k), k);
  assert.ok(view.prompts.every(p => !p.owner), 'coach-only prompts');
  const check = name => view.checks.find(c => c.name === name);
  assert.equal(view.checks.length, 12);
  assert.ok(check('override_log_honest').prompts.some(p => p.key === 'clean_override_log'));
  assert.ok(check('seat_told_before_test').prompts.some(p => p.key === 'told_after_start'));
  assert.deepEqual(check('status_matches_log').evidence.find(e => e.ref === 'M5-H.seat_result').values.map(v => v.value), ['Seat decided without me']);
  assert.ok(check('seat_holder_chosen').hint);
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
  await review(w, 'M5', { status: 'Needs resubmission', checks: { four_questions_answered: 'fix' }, coachFeedback: 'Answer question 2 against the Day 1 count of 6.' });
  assert.equal(await state(w, 'M5'), 'Needs resubmission');
  refused(await addObs(a, '2026-12-19'), 'rule', /^R7 A resubmission fixes what your coach marked\. It adds nothing to your Observed Decisions, except in a standby week\./);
  refused(await a('saveRecord', { recordId: 'M5-A', values: { decisions: [] } }), 'rule', /^R7 .*Decision Inventory was not marked/);
  ok(await a('recordChange', { recordId: 'M5-H', values: { q2_overrides_count: 'One override against six on Day 1: five fewer' }, reason: 'My coach asked me to compare with Day 1' }));
  ok(await a('requestStandby', { missionId: 'M5', note: 'More urgent orders are due next week' }));
  ok(await addObs(a, '2026-12-19'));
});

test('U5 M5-Q12 Mission 5 shows the approved names and the worksheet\'s seat results, and no Diamond line until the client words it', async () => {
  const w = await m5World(), a = w.as('a');
  const m = ok(await a('getMission', { missionId: 'M5' }));
  assert.deepEqual(m.records.map(r => r.title), ['Decision Inventory', 'Step Ownership', 'Seat Cards', 'Seat Holder and People Role Map', 'Handover Rules',
    'Founder Override Log', 'Observed Decisions', 'Result and Seat Status', 'Coach Confirmation']);
  assert.equal(m.name, 'Chair');
  await setupM5(a);
  const results = new Set();
  for (const n of [2, 3]) { // too few, then three decisions with one without the owner
    ok(await addObs(a, '2026-12-1' + (4 + n)));
    if (n === 2) ok(await addObs(a, '2026-12-15', { decided_by: 'I decided' }));
    ok(await a('saveRecord', { recordId: 'M5-H', values: { any_override: 'Yes' } }));
    ok(await addOverride(a, '2026-12-15'));
    results.add((await rec(a, 'M5-H')).data.seat_result);
  }
  assert.ok([...results].every(r => ['Seat decided without me', 'Seat did not decide without me', 'Too few decisions to say'].includes(r)));
  assert.ok(!JSON.stringify(m).includes('Diamond') && !JSON.stringify(await rec(a, 'M5-H')).includes('Diamond'), 'M5-Q12: no Diamond line');
});

test('P12 P15 K7 a whole Mission 5 through the one door: from M4-H Confirmed to M5-I Confirmed, and Mission 6 opens', async () => {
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
  refused(await a('submitMission', { missionId: 'M6' }), 'rule', /^P15 Mission 6 opens when your coach confirms Mission 5\.|not in the app yet/);
  // K1 K2: the coach answers all twelve checks; a flag (seat_holder_chosen) does not stop a confirmation (K7).
  const c = w.as('asha');
  assert.equal(checksOf('M5').length, 12);
  refused(await c('saveCoachRecord', { submissionId: sub.id, checks: { seats_are_roles: 'pass' }, status: 'Confirmed' }), 'rule', /^K1/);
  refused(await c('saveCoachRecord', { submissionId: sub.id, checks: { seats_are_roles: 'flag' } }), 'input');
  await review(w, 'M5', { checks: { seat_holder_chosen: 'flag', override_log_honest: 'flag' } });
  assert.deepEqual([await state(w, 'M5'), await state(w, 'M6')], ['Confirmed', 'Open'], 'P15: Mission 6 opens on M5-I Confirmed');
  refused(await a('submitMission', { missionId: 'M6' }), 'rule', /not in the app yet/); // HK-22
  const cr = await w.store.one('hk_coach_records', { submissionId: sub.id });
  assert.deepEqual([cr.recordCode, cr.status, cr.resubmissionCount], ['M5-I', 'Confirmed', 0]);
  const mail = await w.store.find('hk_outbox', { userId: 'u_a' });
  assert.equal(mail.at(-1).subject, 'Your coach has reviewed Mission 5', 'HK-47: no mission after it is in the app yet');
});
