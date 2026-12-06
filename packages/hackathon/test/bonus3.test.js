// Bonus 3 (Authority Seat Blueprint) in the worksheet engine, from the derived spec (Phase 6a). The P14 loops in
// blocking.test.js and the flag loops in flags.test.js cover these five as well; this file holds each worksheet's
// own rules, calculations and row hints. No Mission 5 records here: they come with 08a.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { istDate } from '@diamond/core/lib/util.js';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { CUSTOM_LOGIC_SOURCE } from '../src/config/generated/flags.js';
import { SPEC_HASH } from '../src/config/generated/spec-hash.js';
import { check } from '../src/engine/blocking.js';
import { calculate } from '../src/engine/calcs.js';
import { scan } from '../src/engine/flags.js';
import { CUSTOM } from '../src/engine/flags-custom/index.js';
import { fixture, M14, B3 } from './fixtures.js';

const TODAY = '2026-12-06';
const run = (id, v) => check(WORKSHEETS[id], v, { today: TODAY });
const edit = (id, f) => { const v = fixture(id); f(v); return v; };
const says = (r, text) => assert.ok(r.missing.some(m => m.message === text), `expected "${text}"\n${JSON.stringify(r.missing, null, 1)}`);
const rule = (r, label) => assert.ok(r.missing.some(m => m.rule === label), `expected rule "${label}"\n${JSON.stringify(r.missing, null, 1)}`);
const hints = (id, v) => scan(WORKSHEETS[id], v).filter(f => !f.key.startsWith('custom:') && !['verdict_word', 'money_figure', 'private_name'].includes(f.key));
const calc = (id, v) => calculate(WORKSHEETS[id], v, { today: TODAY });

/* ---------------- import ---------------- */

test('Bonus 3 worksheets import from the derived spec, marked derived, with its hash', () => {
  for (const id of B3) assert.equal(WORKSHEETS[id].derived, true, id);
  for (const id of M14) assert.equal(WORKSHEETS[id].derived, undefined, id);
  const file = readFileSync(new URL('../../../spec/hackathon/derived/bonus3_worksheet_spec.derived.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(SPEC_HASH['bonus3_worksheet_spec.derived.json'], createHash('sha256').update(file).digest('hex'));
});

test('B3_D2V4 is keyed by spec_id and stays apart from the flagship D2V4, though both export as D2V4', () => {
  assert.equal(WORKSHEETS.B3_D2V4.export_worksheet_id, 'D2V4');
  assert.equal(WORKSHEETS.B3_D2V4.level, 'Authority Seat Blueprint');
  assert.ok(WORKSHEETS.B3_D2V4.fields.some(f => f.name === 'seat_cards'));
  assert.equal(WORKSHEETS.D2V4.level, 'Freedom Sequence Model'); // the flagship: one Seat Card, unchanged
  assert.equal(WORKSHEETS.D2V4.derived, undefined);
  assert.ok(!WORKSHEETS.D2V4.fields.some(f => f.name === 'seat_cards'));
});

test('Row IDs: B3L1 decisions are D{n}; B3L5 overrides are O{n} and observed decisions D{n}, in row order', () => {
  const id = (ws, table) => WORKSHEETS[ws].fields.find(f => f.name === table).columns.find(c => c.aux_id_column);
  assert.deepEqual([id('B3L1', 'decisions').name, id('B3L1', 'decisions').auto_fill], ['decision_no', 'D{n}, in row order']);
  assert.deepEqual([id('B3L5', 'override_log').name, id('B3L5', 'override_log').auto_fill], ['override_id', 'O{n}, in row order']);
  assert.deepEqual([id('B3L5', 'observed_decisions').name, id('B3L5', 'observed_decisions').auto_fill], ['obs_id', 'D{n}, in row order']);
  // an ID column is not data: a row holding only its ID is an empty row
  const v = fixture('B3L5');
  v.observed_decisions.push({ obs_id: 'D4' });
  assert.equal(calc('B3L5', v).decisions_observed, 3);
});

/* ---------------- B3L1 ---------------- */

test('P14 B3L1 exactly three decisions chosen', () => {
  says(run('B3L1', edit('B3L1', v => { v.decisions[2].selected = 'No'; })), 'Choose exactly three. You have chosen 2.');
  says(run('B3L1', edit('B3L1', v => { Object.assign(v.decisions[3], { selected: 'Yes', seat_role: 'The Sales Coordinator', stranger_test: 'Yes' }); })), 'Choose exactly three. You have chosen 4.');
  const unanswered = run('B3L1', edit('B3L1', v => { v.decisions[2].selected = ''; })); // the row is incomplete; the count waits
  assert.ok(!unanswered.missing.some(m => m.message.startsWith('Choose exactly three')));
});

test('P14 B3L1 a chosen decision needs a seat and the stranger test, and a high-stakes choice needs a reason', () => {
  const r = run('B3L1', edit('B3L1', v => {
    v.decisions[0].seat_role = ''; v.decisions[1].stranger_test = ''; v.decisions[2].high_stakes = 'Yes';
  }));
  says(r, 'Decision 1: write the seat (a role).');
  says(r, 'Decision 2: answer the stranger test.');
  says(r, 'Decision 3: it is high stakes. Write why you are choosing it now, or choose another.');
  assert.ok(r.missing.filter(m => /^Decision \d:/.test(m.message)).every(m => m.field === 'decisions' && m.row === Number(m.message[9]) - 1));
  assert.equal(run('B3L1', edit('B3L1', v => { v.decisions[2].high_stakes = 'Yes'; v.decisions[2].high_stakes_reason = 'It repeats every week and the limit is small'; })).ok, true);
  assert.equal(run('B3L1', edit('B3L1', v => { v.decisions[5].high_stakes = 'Yes'; })).ok, true); // not chosen: no reason needed
});

test('B3L1 the People Role Map: all four combinations', () => {
  const role = (p, w) => calc('B3L1', { power_over_outcome: p, willingness: w }).holder_role;
  assert.equal(role('High', 'High'), 'Amplifier');
  assert.equal(role('High', 'Low'), 'Blocker');
  assert.equal(role('Low', 'High'), 'Anchor');
  assert.equal(role('Low', 'Low'), 'Neutral');
  assert.equal(role('High', ''), null); // both answers needed
});

test('P14 B3L1 the role is calculated, never typed: a stale role does not block', () => {
  const v = edit('B3L1', v => { v.willingness = 'Low'; v.holder_role = 'Amplifier'; });
  assert.equal(run('B3L1', v).ok, true);
  assert.equal(calc('B3L1', v).holder_role, 'Blocker');
});

test('B3L1 role advice in the client\'s words', () => {
  for (const role of ['Amplifier', 'Anchor', 'Neutral', 'Blocker']) assert.ok(CUSTOM_LOGIC_SOURCE.B3L1.includes(CUSTOM.B3L1.ADVICE[role]), role);
});

/* ---------------- B3L2, B3L3, B3_D2V4 ---------------- */

test('P14 B3L2 each step once', () => {
  says(run('B3L2', edit('B3L2', v => { v.step_owners[2].step = 'Enquiry'; })), 'Step 3: “Enquiry” appears twice. One step, one row.');
  assert.equal(run('B3L2', edit('B3L2', v => { v.step_owners[1].step = 'Other step'; v.step_owners[2].step = 'Other step'; })).ok, true); // the worksheet's own rule
});

test('P14 B3L2 each limit uses a measurable form', () => {
  const r = run('B3L2', edit('B3L2', v => { Object.assign(v.limits[1], { uses_amount: 'No', uses_category: 'No' }); }));
  says(r, 'Limit 2: choose at least one measurable form (amount, category, count or frequency, condition).');
});

test('P14 B3L3 who answers today, when the answer is Yes', () => {
  says(run('B3L3', edit('B3L3', v => { v.decision_owners[1].approve_but_someone_else_answers = 'Yes'; })), 'Decision 2: write the seat that would answer for the result today.');
  assert.equal(run('B3L3', edit('B3L3', v => { Object.assign(v.decision_owners[1], { approve_but_someone_else_answers: 'Yes', who_answers_today: 'The Accounts Clerk' }); })).ok, true);
});

test('P14 B3_D2V4 a measurable form, empty chair Yes and name crossed out Yes', () => {
  says(run('B3_D2V4', edit('B3_D2V4', v => { Object.assign(v.seat_cards[0], { uses_amount: 'No', uses_category: 'No' }); })), 'Seat Card 1: choose at least one measurable form for the limit.');
  says(run('B3_D2V4', edit('B3_D2V4', v => { v.seat_cards[1].empty_chair = 'No'; })), 'Seat Card 2: the card must still read true with nobody in the seat. Rewrite it, then answer Yes.');
  says(run('B3_D2V4', edit('B3_D2V4', v => { v.seat_cards[2].name_crossed_out = 'No'; })), 'Seat Card 3: write your own name against the decision, and cross it out, then answer Yes.');
});

/* ---------------- B3L5 ---------------- */

const obs = (decided_by, more = {}) => ({ obs_date: '2026-11-23', decision: 'The discount on order 4720', decided_by, inside_limit: 'Yes', escalated: 'No',
  escalated_correctly: 'Not applicable (not escalated)', result_as_fact: 'The order shipped', ...more });
const ov = (reason, more = {}) => ({ override_date: '2026-11-23', seat_role: 'The Sales Coordinator', decision: 'The discount on order 4720',
  what_i_did: 'I approved it', reason, told_seat_holder: 'Yes', outcome: 'The order shipped', ...more });
const WITHOUT = 'Seat decided without me', ESCALATED = 'Escalated to me by the stated condition';
const escalated = obs(ESCALATED, { escalated: 'Yes', escalated_correctly: 'Yes' });
const result = (decisions, overrides = [], any = overrides.length ? 'Yes' : 'No') =>
  calc('B3L5', edit('B3L5', v => { v.observed_decisions = decisions; v.override_log = overrides; v.any_override = any; }));

test('P14 B3L5 the override log matches the answer', () => {
  says(run('B3L5', edit('B3L5', v => { v.any_override = 'No'; })), 'You answered No to stepping in, but the override log has rows. Change the answer or clear the log.');
  assert.equal(run('B3L5', edit('B3L5', v => { v.any_override = 'No'; v.override_log = []; })).ok, true); // No: the log may be empty
  says(run('B3L5', edit('B3L5', v => { v.override_log = []; })), 'Overrides: 1 complete needed, 0 so far.'); // Yes: log each one
});

test('P14 B3L5 Official needs “Seat decided without me” and the declaration; Adjusted needs what changed', () => {
  const few = run('B3L5', edit('B3L5', v => { v.observed_decisions.length = 2; }));
  rule(few, 'Decision: Official needs a seat result of “Seat decided without me”');
  says(few, 'Your log does not support making it official. Choose Adjusted or Withdrawn.');
  rule(run('B3L5', edit('B3L5', v => { v.official_declaration = false; })), 'Tick “This is now my official way of working”');
  assert.equal(run('B3L5', edit('B3L5', v => { v.official_declaration = 'This is now my official way of working.'; })).ok, true); // DEC-3: typed in the app
  const adjusted = edit('B3L5', v => { v.card_status = 'Adjusted: I changed the card and saved a new version'; v.official_declaration = false; });
  rule(run('B3L5', adjusted), 'What I changed on the card');
  assert.equal(run('B3L5', { ...adjusted, adjusted_change: 'The limit is now 7 percent' }).ok, true);
  assert.equal(run('B3L5', edit('B3L5', v => { v.card_status = 'Withdrawn for now: the seat cannot work yet'; v.observed_decisions.length = 2; })).ok, true);
});

test('B3L5 result: fewer than 3 decisions gives “Too few decisions to say”', () => {
  assert.equal(result([obs(WITHOUT), obs(WITHOUT)]).seat_result, 'Too few decisions to say');
});

test('B3L5 result: 3 or more with one decided without the owner gives “Seat decided without me”', () => {
  assert.equal(result([obs('I decided'), obs('Seat decided, then I changed it'), obs(WITHOUT)], [ov('Habit'), ov('Habit')]).seat_result, WITHOUT);
  assert.equal(result([obs('I decided'), obs('I decided'), obs('I decided')], [ov('Habit')]).seat_result, 'Seat did not decide without me');
});

test('B3L5 result: an escalation by the stated condition is not an override', () => {
  const v = edit('B3L5', v => { v.observed_decisions = [escalated, obs(WITHOUT), obs(WITHOUT)]; v.any_override = 'No'; v.override_log = []; });
  const r = calc('B3L5', v);
  assert.equal(r.escalated_by_condition, 1);
  assert.equal(r.overrides_logged, 0);
  assert.equal(r.seat_result, WITHOUT);
  assert.equal(run('B3L5', v).ok, true);
  assert.ok(!hints('B3L5', v).some(h => h.key === 'stepped_in' || h.key === 'unlogged_overrides'));
});

test('B3L5 result: overrides are counted only when the owner said Yes', () => {
  assert.equal(result([obs(WITHOUT), obs(WITHOUT), obs(WITHOUT)], [ov('Habit'), ov('Habit')]).overrides_logged, 2);
  assert.equal(result([obs(WITHOUT), obs(WITHOUT), obs(WITHOUT)]).overrides_logged, 0);
  assert.equal(result([obs(WITHOUT), obs(WITHOUT), obs(WITHOUT)], [ov('Habit')], 'No').overrides_logged, null); // No with rows: no result until they agree
});

test('B3L5 result: ties in the most common reason are joined with “and”', () => {
  const r = result([obs(WITHOUT), obs(WITHOUT), obs(WITHOUT)], [ov('Habit'), ov('Boundary unclear'), ov('Genuine exception'), ov('Habit'), ov('Boundary unclear')]);
  assert.equal(r.overrides_by_reason, 'Boundary unclear: 2; Low confidence in the person: 0; Habit: 2; Genuine exception: 1');
  assert.equal(r.most_common_reason, 'Boundary unclear and Habit');
  assert.equal(result([obs(WITHOUT), obs(WITHOUT), obs(WITHOUT)]).most_common_reason, 'None');
});

test('B3L5 result: the counts, once every question is answered', () => {
  const decisions = [obs(WITHOUT), obs(WITHOUT, { inside_limit: 'No' }), escalated, obs(ESCALATED, { escalated: 'Yes', escalated_correctly: 'No' }), obs('I decided')];
  assert.deepEqual(result(decisions, [ov('Low confidence in the person')]), {
    decisions_observed: 5, decided_without_owner: 2, inside_limit_count: 4, escalated_by_condition: 2, correct_escalations: 1, overrides_logged: 1,
    overrides_by_reason: 'Boundary unclear: 0; Low confidence in the person: 1; Habit: 0; Genuine exception: 0', most_common_reason: 'Low confidence in the person',
    seat_result: WITHOUT, official_timestamp: TODAY,
  });
  const blank = result([obs(WITHOUT), obs(WITHOUT, { inside_limit: '' }), obs(WITHOUT)]);
  assert.ok(Object.values(blank).every(x => x === null), 'waits for every answer');
  assert.equal(result([obs(WITHOUT), obs(WITHOUT), obs(WITHOUT)], [ov('Habit', { told_seat_holder: '' })]).seat_result, null);
  assert.equal(calc('B3L5', edit('B3L5', v => { v.day1_override_baseline = null; })).seat_result, null);
  assert.equal(calc('B3L5', edit('B3L5', v => { v.day1_override_baseline = 0; })).seat_result, WITHOUT); // 0 is an answer
});

test('B3L5 official_timestamp: the server\'s IST date, only for Official with the declaration and the result, never typed', () => {
  const today = istDate(Date.UTC(2026, 11, 5, 20, 0)); // 20:00 UTC on 5 December is 01:30 IST on 6 December
  assert.equal(today, '2026-12-06');
  const at = v => calculate(WORKSHEETS.B3L5, v, { today }).official_timestamp;
  assert.equal(at(fixture('B3L5')), '2026-12-06');
  assert.equal(at(edit('B3L5', v => { v.official_timestamp = '1 January 2020'; })), '2026-12-06'); // a typed value is replaced
  assert.equal(at(edit('B3L5', v => { v.official_declaration = false; })), null);
  assert.equal(at(edit('B3L5', v => { v.observed_decisions.length = 2; })), null);
  assert.equal(at(edit('B3L5', v => { v.card_status = 'Withdrawn for now: the seat cannot work yet'; })), null);
});

test('B3L5 prefill: the override definition and 7 days, only where empty, as the worksheet does', () => {
  const { prefill, PREFILL } = CUSTOM.B3L5;
  assert.deepEqual(prefill({}), PREFILL);
  assert.equal(PREFILL.test_length_days, 7);
  assert.ok(CUSTOM_LOGIC_SOURCE.B3L5.includes(`override_definition:"${PREFILL.override_definition}"`));
  assert.deepEqual(prefill({ test_length_days: 10, override_definition: '' }), { ...PREFILL, test_length_days: 10 });
  // it may be added to, not weakened: the worksheet's own flag stays
  const def = t => scan(WORKSHEETS.B3L5, edit('B3L5', v => { v.override_definition = t; })).some(f => f.key === 'custom:overridedef');
  assert.equal(def(PREFILL.override_definition), false);
  assert.equal(def(PREFILL.override_definition + ' Also any discount I promise a customer myself.'), false);
  assert.equal(def('Any time I approve a discount myself.'), true);
});

/* ---------------- flags and row hints ---------------- */

test('F7 the money flag fires on a rupee figure in a limit (the worksheet\'s own behaviour; Mission 5 records skip it, M5-Q4)', () => {
  const b3l2 = scan(WORKSHEETS.B3L2, edit('B3L2', v => { v.limits[0].limit_text = 'Discounts up to ₹ 5,000'; }));
  assert.ok(b3l2.some(f => f.table === 'limits' && f.row === 0 && f.field === 'limit_text' && f.key === 'money_figure'));
  const card = scan(WORKSHEETS.B3_D2V4, edit('B3_D2V4', v => { v.seat_cards[0].limit_text = 'Up to Rs 5000 a order'; }));
  assert.ok(card.some(f => f.field === 'limit_text' && f.key === 'money_figure'));
});

test('F1 the complete Bonus 3 fixtures raise no flag or hint, and hints never block', () => {
  for (const id of B3) assert.deepEqual(scan(WORKSHEETS[id], fixture(id)), [], id);
  const v = edit('B3L1', v => { Object.assign(v.decisions[0], { repeats: 'No', reversible: 'No' }); });
  assert.equal(hints('B3L1', v).length, 2);
  assert.equal(run('B3L1', v).ok, true);
});

// Values that set off every row hint the worksheet shows beside a row or a field.
const ALL_HINTS = {
  B3L1: v => { Object.assign(v.decisions[0], { repeats: 'No', describable_as_rule: 'No', reversible: 'No', high_stakes: 'Yes', stranger_test: 'No' }); Object.assign(v.decisions[3], { selected: 'Yes' }); },
  B3L2: v => { Object.assign(v.limits[0], { uses_amount: 'No', uses_category: 'No' }); Object.assign(v.limits[1], { limit_text: 'Only repeat orders' }); v.limits[2].read_aloud_done = 'No'; },
  B3L3: v => { v.decision_owners[0].approve_but_someone_else_answers = 'Yes'; },
  B3_D2V4: v => {
    Object.assign(v.seat_cards[0], { uses_amount: 'No', uses_category: 'No', two_people_test: 'No', empty_chair: 'No', read_aloud_done: 'No', name_crossed_out: 'No' });
    Object.assign(v.seat_cards[1], { limit_text: 'Only repeat orders', escalates_to: 'the sales coordinator' });
  },
  B3L5: v => {
    v.override_log[0].told_seat_holder = 'No';
    v.observed_decisions = [obs('I decided'), obs(ESCALATED), obs(WITHOUT, { escalated: 'Yes' }), obs(WITHOUT, { escalated_correctly: 'Yes' }), obs(ESCALATED, { escalated: 'Yes', escalated_correctly: 'No' }), obs('Seat decided, then I changed it')];
  },
};
const KEYS = {
  B3L1: ['choice'],
  B3L2: ['no_form', 'amount_no_number', 'read_aloud'],
  B3L3: ['hidden_authority'],
  B3_D2V4: ['no_form', 'amount_no_number', 'self_escalation', 'two_people', 'empty_chair', 'read_aloud', 'name_crossed_out'],
  B3L5: ['told', 'stepped_in', 'escalation', 'unlogged_overrides'],
};

test('Every Bonus 3 row hint speaks in the client\'s words and sits where the worksheet shows it', () => {
  for (const id of B3) {
    const out = hints(id, edit(id, ALL_HINTS[id]));
    assert.deepEqual([...new Set(out.map(h => h.key))].sort(), [...KEYS[id]].sort(), id);
    for (const h of out) {
      if (h.key === 'unlogged_overrides') continue; // built with counts: checked below
      assert.ok(CUSTOM_LOGIC_SOURCE[id].includes(`"${h.message}"`), `${id} ${h.key}: "${h.message}" is not the worksheet's`);
      const def = WORKSHEETS[id].fields.find(f => f.name === (h.table || h.field));
      assert.ok(h.table ? def.columns.some(c => c.name === h.field) && Number.isInteger(h.row) : def, `${id} ${h.key} sits on a real field`);
    }
  }
});

test('B3L1 hints: each choice that is not a good first three, and more than three chosen', () => {
  const out = hints('B3L1', edit('B3L1', ALL_HINTS.B3L1));
  assert.equal(out.filter(h => h.row === 0).length, 6); // five answers plus "more than three"
  assert.ok(out.every(h => h.table === 'decisions' && h.field === 'selected'));
  assert.equal(out.filter(h => h.message === 'You have chosen more than three. Choose exactly three.').length, 4); // on each chosen row
  assert.deepEqual(hints('B3L1', edit('B3L1', v => { v.decisions[5].repeats = 'No'; })), []); // only chosen decisions
});

test('B3L5 hints: an owner step-in is an override, the escalation answers agree, and every step-in is logged', () => {
  const v = edit('B3L5', ALL_HINTS.B3L5), out = hints('B3L5', v), at = (row, field) => out.filter(h => h.table === 'observed_decisions' && h.row === row && h.field === field).map(h => h.message);
  assert.deepEqual(at(0, 'decided_by'), ['This is an override. Log it in your Founder Override Log, and tell the seat holder why.']);
  assert.deepEqual(at(1, 'escalated_correctly'), ['You chose “Escalated to me by the stated condition” but answered No to “Was it escalated?”.']);
  assert.deepEqual(at(2, 'escalated_correctly'), ['It was escalated, so say whether the condition was actually met.']);
  assert.deepEqual(at(3, 'escalated_correctly'), ['It was not escalated, so choose “Not applicable (not escalated)”.']);
  assert.deepEqual(at(4, 'escalated_correctly'), ['The condition was not met, so this was an escalation outside the rule. Is the condition clear to the seat?']);
  assert.deepEqual(out.filter(h => h.field === 'seat_result').map(h => h.message),
    ['Your Observed Decisions show 2 decision(s) where you stepped in, but your override log has 1. Log every step-in.']);
  const quiet = hints('B3L5', edit('B3L5', v => { v.observed_decisions.length = 2; v.any_override = 'No'; v.override_log = []; }));
  assert.deepEqual(quiet.map(h => [h.field, h.message]), [
    ['seat_result', 'Fewer than three decisions: too few to say. Log more real decisions, or write what stopped them. Do not invent decisions.'],
    ['seat_result', 'A log with no overrides should make you ask whether every step-in was logged.'],
    ['card_status', 'Your log does not support making it official. Choose Adjusted or Withdrawn, or keep testing.'],
  ]);
  for (const h of quiet) assert.ok(CUSTOM_LOGIC_SOURCE.B3L5.includes(h.message), h.message);
});
