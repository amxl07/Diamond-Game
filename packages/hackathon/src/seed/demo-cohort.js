// The demo cohort: one admin, two coaches and eight owners at different points of Missions 1 to 5, built only through
// the Hackathon's one door on a simulated clock, like Diamond's seed. Every business, person and example here is
// invented and illustrative (U3). The record values and mission steps are also the tests' journey (test/journey.js).
//
//   buildDemoCohort({ store, today }) -> { store, B, now, ids }
//
// HK-44: the story is built on its own clock (its "today" is DEMO_TODAY), then every date in it moves by whole weeks
// so that `today` (by default the real date in India) falls in the demo's last week: the demo never looks stale,
// and cohort weeks still start on a Monday.
import { MemoryStore, TABLES } from '@diamond/core';
import { istDate, isDate, addDays, diffDays } from '@diamond/core/lib/util.js';
import { HK_TABLES } from '../index.js';
import { createHackathonBackend } from '../backend.js';
import { COACH_RECORDS } from '../config/generated/coach-records.js';

const T = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const ok = r => { if (!r.ok) throw new Error(r.code + ': ' + r.error); return r.data; };

/* ---------------- illustrative values: a packaging unit tracing late dispatches ---------------- */
export const STAGES = ['Enquiry', 'Quotation', 'Approval', 'Delivery', 'Invoicing', 'Payment'];
export const SAY = 'Say (what they say the problem is)', FEEL = 'Feel (what they feel about it)', DO = 'Do (what they do in response)';

export const register = () => STAGES.concat(['Delivery', 'Payment']).map((s, i) => ({
  function: 'Prepares the ' + s.toLowerCase() + ' paperwork', step_in_chain: s, what_they_touch: 'Order file',
  name_private: i === 0 ? 'Suresh Kumar' : i === 1 ? 'Anitha' : '',
}));
export const entries = () => [
  { layer: SAY, verbatim_text: 'I only hear about rush orders when the truck is already waiting' },
  { layer: FEEL, verbatim_text: 'I feel like the last person to know' },
  { layer: DO, verbatim_text: 'I keep a second list in my own notebook' },
];
export const anchor = (text = 'Urgent orders have no written rule for who sets the dispatch date') => ({
  anchor_text: text, typed_by_owner: true, q1_every_issue_has_contradictions: 'Yes', q2_explains_most_recurring: 'Yes',
  q3_structure_not_symptom: 'Yes', q4_survives_everyone_changing: 'Yes', mistake_one_dramatic_conversation: 'No',
  mistake_describes_person: 'No', mistake_missing_links: 'No', mistake_secret_recommendation: 'No', mistake_too_broad: 'No',
  mistake_opinions_as_contradictions: 'No', truth_check_done: true, truth_check_note: 'Read it aloud to the dispatch desk',
});
export const versionB = line1 => ({
  ...(line1 ? { line1_bottleneck: line1 } : {}),
  line2_smallest_change: 'The dispatch desk sets the date for urgent orders using a written cut-off of 2 pm',
  line3_owning_role: 'Dispatch desk', change_traces_to_bottleneck: true,
  version_a_tempting: 'Buy dispatch software', why_set_aside: 'Too big to test in a week', touches_costs_or_margins: 'No',
});
export const testRules = () => ({
  test_start_date: '2026-12-07', test_length_days: 7,
  rescue_definition: 'Any time I step in to set a dispatch date myself.',
  run_definition: 'One urgent order from quotation to dispatch', extra_effort_definition: 'Anyone staying late to make it work',
  workaround_check_method: 'Ask the dispatch desk on Friday', seat_holder_ref: 'P4', one_willing_person_chosen: true,
  seat_told: true, seat_told_date: '2026-12-05', no_midweek_edits: true,
});
export const run = (log_date, extra = {}) => ({
  log_date, order_ref: 'Order 4501', step: 'Delivery', held_as_designed: 'Yes', owner_rescue: 'No', escalated_by_condition: 'No',
  extra_effort: 'No', workaround_seen: 'No', bottleneck_reappeared: 'No', ...extra,
});

/* ---------------- Mission 1 ---------------- */
export const fires = () => T(5, i => ({
  original_complaint: 'Dispatch never tells me when a truck is late.', date_observed: `2026-11-0${i + 3}`, seat_involved: 'Dispatch clerk',
  what_happened: `Order ${4471 + i} left the factory two days after the promised date.`, verdict_words_removed: 'Yes',
}));
export const boundary = () => ({ business_in_scope: 'The packaging unit in Kochi', operational_scope: 'Orders from enquiry to payment', exclusions: 'The trading arm' });
export const slot = n => ({ person_ref: 'P' + (n + 2), consent_status: 'Agreed', consent_recorded: true, recording_planned: true });
export const scanRecord = n => ({
  person_ref: 'P' + (n + 2), scan_date: `2026-11-1${n}`, length_minutes: 35, consent_confirmed: true, recording_used: 'Voice note, with their permission',
  written_up_within_hour: 'Yes', why_question_used: 'No', solution_offered: 'No', silence_used: 'Yes', hardest_rule: 'No why',
});
export async function doM1(a, { scans = [1, 2, 3] } = {}) {
  ok(await a('saveRecord', { recordId: 'M1-A', values: { fires: fires() } }));
  ok(await a('saveRecord', { recordId: 'M1-B', values: boundary() }));
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  for (const n of scans) {
    ok(await a('saveRecord', { recordId: 'M1-E', instance: n, values: slot(n) }));
    ok(await a('saveRecord', { recordId: 'M1-D1', instance: n, values: scanRecord(n) }));
    ok(await a('saveRecord', { recordId: 'M1-D2', instance: n, values: { entries: entries() } }));
  }
}

/* ---------------- Mission 2 ---------------- */
export async function confirmEntries(a, scans = [1, 2, 3]) {
  for (const n of scans) for (const r of ok(await a('getRecord', { recordId: 'M1-D2', instance: n })).rows.entries)
    if (!r.data.owner_confirmed && !r.withdrawn) ok(await a('confirmEntry', { instance: n, rowId: r.rowId }));
}
export const contradiction = (codeA, codeB) => ({
  entry_code_a: codeA, entry_code_b: codeB, same_subject: 'Yes', both_can_be_true: 'No',
  conflict_restated: 'One says rush orders are announced; the other says nobody hears of them until the truck waits.',
  intensity: 7, frequency: 'High', stakes: ['Time', 'Money'], overall_emotional_cost: 'High',
  missing_condition: 'A written rule for who sets the dispatch date of an urgent order', economic_pull: 'Decision stalling',
});
export const PAIRS = [['S1-01', 'S2-02'], ['S1-02', 'S3-01'], ['S2-03', 'S3-02']];
export async function doM2(a, { scans = [1, 2, 3], pairs = PAIRS } = {}) {
  await confirmEntries(a, scans);
  ok(await a('saveRecord', { recordId: 'M2-A', values: { contradictions: pairs.map(([x, y]) => contradiction(x, y)) } }));
  ok(await a('saveRecord', { recordId: 'M2-B', values: { issues: [{ issue_line: 'There is no written rule for who sets the dispatch date of an urgent order',
    distinct_situations: 'Rush orders, and month-end orders', recurrence_confirmed: 'Yes' }] } }));
  ok(await a('saveRecord', { recordId: 'M2-C', values: { chain: [{ issue_id: 'SI1', contradiction_id: 'C1' }], stranger_could_follow: 'Yes' } }));
  ok(await a('saveRecord', { recordId: 'M2-D', values: { symptom: 'Trucks wait at the gate', old_assumptions: 'Dispatch should know',
    first_principles: 'A date is set by one seat, from one rule', revised_statement: 'Nobody owns the dispatch date of an urgent order' } }));
  ok(await a('saveRecord', { recordId: 'M2-E', values: { surface_fire_no: 1, whys: T(5, i => ({ answer: `Because step ${i + 1} waits for the owner` })), points_same_way_as_draft: 'Yes' } }));
  ok(await a('saveRecord', { recordId: 'M2-F', values: anchor() }));
}

/* ---------------- Mission 3 ---------------- */
export const order = n => ({ order_ref: `Order 450${n}`, real_order: true, trace_method: 'Followed live', start_date: `2026-12-0${n}`, end_date: `2026-12-0${n + 3}`,
  had_friction: 'Yes', ...(n > 1 ? { differs_from_order_1: 'Yes' } : {}) });
export const map = () => STAGES.slice(0, 3).map((stage, i) => ({ stage, seat: 'Dispatch desk', trigger: 'The quotation is approved', tool: 'Order book',
  output: 'A dispatch date', handoff: 'A note in the order book', real_date: `2026-12-0${i + 1}`, date_proven: 'Yes', owner_pulled_in: 'No', fails_first_if_absent: 'No' }));
export const event = (i, extra = {}) => ({ stage: 'Delivery', event_date: `2026-12-0${i + 2}`, seat_involved: 'Dispatch desk',
  what_happened: `The truck waited ${i + 1} hours for a dispatch date.`, owner_pulled_in: 'Yes', defensiveness_test: 'Yes', one_event_only: 'Yes', ...extra });
export const bottleneckNote = (extra = {}) => ({ status: 'Named', bottleneck_sentence: 'Urgent orders wait for the owner to set a dispatch date', group_id: 'G1',
  everything_waiting_on: 'The dispatch date', connects_to_anchor: 'Yes', anchor_issue_ref: 'SI1', forced_pattern_check: true, ...extra });

// The scorecard: a baseline (Day 1) and Checkpoint 1, both submitted. P1 to P6 in order.
export const BASELINE = [1, 1, 1, 1, 0, 0], CHECKPOINT_1 = [2, 2, 1, 1, 0, 0];
export const scoreRows = (scores, extra = {}) => scores.map((s, i) => ({ parameter: 'P' + (i + 1), self_score: s, ...extra }));
export async function baseline(a, scores = BASELINE) {
  if (ok(await a('getScorecard', { stage: 'baseline' })).status !== 'Draft') return;
  ok(await a('saveScorecard', { stage: 'baseline', rows: scoreRows(scores) }));
  ok(await a('submitScorecard', { stage: 'baseline' }));
}
export async function checkpoint1(a, scores = CHECKPOINT_1) {
  await baseline(a);
  ok(await a('saveScorecard', { stage: 'checkpoint_1', owner_only_fires_this_week: 3, owner_overrides_this_week: 2,
    rows: scoreRows(scores, { next_improvement: 'Log every rescue on the day it happens' }) }));
  ok(await a('submitScorecard', { stage: 'checkpoint_1' }));
}
export async function doM3(a, { orders = [1, 2, 3], note = bottleneckNote(), card = true } = {}) {
  ok(await a('saveRecord', { recordId: 'M3-A', values: { flow_name: 'Urgent orders', starts_at: 'Enquiry', ends_at: 'Delivery',
    why_anchor_points_here: 'Urgent orders are where the missing dispatch rule shows up', decision_that_returns: 'Who sets the dispatch date',
    gap_type: 'Missing boundary', flow_chosen_by_urgency: 'No, my Anchor points here' } }));
  for (const n of orders) {
    ok(await a('saveRecord', { recordId: 'M3-B', instance: n, values: order(n) }));
    ok(await a('saveRecord', { recordId: 'M3-C', instance: n, values: { map: map() } }));
  }
  ok(await a('saveRecord', { recordId: 'M3-D', instance: 1, values: { events: [event(0), event(1)] } }));
  ok(await a('saveRecord', { recordId: 'M3-D', instance: orders[1] ?? 1, values: { events: [event(2), event(3)] } }));
  ok(await a('saveRecord', { recordId: 'M3-D', instance: orders[2] ?? 1, values: { events: [event(4)] } }));
  ok(await a('saveRecord', { recordId: 'M3-E', values: { pairs: [{ event_id_a: 'O1-E1', event_id_b: `O${orders[1] ?? 1}-E${orders[1] ? 1 : 3}`, same_weakness: 'Yes',
    reason: 'Both waited for the owner to set the date', group_id: 'G1' }] } }));
  ok(await a('saveRecord', { recordId: 'M3-F', values: note }));
  if (card) await checkpoint1(a);
}
// A Named bottleneck with two incidents, for work on Mission 4 records alone (P10).
export async function named(a) {
  ok(await a('saveRecord', { recordId: 'M3-D', instance: 1, values: { events: [event(0), event(1)] } }));
  ok(await a('saveRecord', { recordId: 'M3-E', values: { pairs: [{ event_id_a: 'O1-E1', event_id_b: 'O1-E2', same_weakness: 'Yes', reason: 'Both waited for the owner to set the date', group_id: 'G1' }] } }));
  ok(await a('saveRecord', { recordId: 'M3-F', values: bottleneckNote({ connects_to_anchor: 'No', anchor_issue_ref: null }) }));
}

// Ready to log runs: a Named bottleneck (P10) and Test Rules with a start date (L9).
export async function testReady(a) {
  await named(a);
  ok(await a('saveRecord', { recordId: 'M4-D', values: { ...testRules(), seat_holder_ref: null } }));
}

/* ---------------- Mission 4 ---------------- */
export const fiveQuestions = () => ['Approval', 'Delivery'].map(step => ({ step, q1_owner_one_seat: 'Dispatch desk', q2_who_decides: 'Dispatch desk',
  q3_must_exist_before: 'An approved quotation', q4_complete_when: 'The date is written in the order book', q5_moves_on_how: 'The order book', answer_depends_on_who: 'No' }));
export const handover = () => ({ from_step: 'Approval', to_step: 'Delivery', what_transferred: 'The approved order', receiver_checks: 'The date and the address',
  may_reject_when: 'The address is missing', escalates_when: 'The 2 pm cut-off has passed', relies_on_someone_remembering: 'No' });
export const fourQuestions = () => ({ q1_bottleneck_reappeared: 'No: every date was set by the dispatch desk', q2_anyone_bypassed: 'No',
  q3_anyone_worked_harder: 'No', q4_workaround_appeared: 'No', scenario_read: 'Scenario A: stable' });
export async function doM4(a, { runs = [run('2026-12-07'), run('2026-12-08'), run('2026-12-09')], questions = true, rules = {} } = {}) {
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB() }));
  ok(await a('saveRecord', { recordId: 'M4-B', values: { five_questions: fiveQuestions() } }));
  ok(await a('saveRecord', { recordId: 'M4-C', values: { handover_checks: [handover()] } }));
  ok(await a('saveRecord', { recordId: 'M4-D', values: { ...testRules(), ...rules } }));
  if (runs.length) ok(await a('saveRecord', { recordId: 'M4-E', values: { test_log: runs } }));
  if (questions) ok(await a('saveRecord', { recordId: 'M4-F', values: fourQuestions() }));
}
export const FREEZE = 'This is now my official way of working.';
export const DECLARE = 'I name this Anchor in my own words.';
export const OFFICIAL = 'This is now my official way of working.';

/* ---------------- Mission 5: the unit hands the dispatch date of urgent orders to a seat ---------------- */
const DECISIONS = ['Set the dispatch date for an urgent order', 'Approve a discount on a repeat order', 'Approve overtime for the packing line',
  'Choose the transporter for a local delivery', 'Reorder corrugated board', 'Accept a rush order after 2 pm', 'Replace a damaged carton batch',
  'Give a customer credit beyond 30 days', 'Sign a new supplier contract', 'Change the price list'];
export const SEATS = ['The Dispatch Coordinator', 'The Sales Coordinator', 'The Production Supervisor'];
export const decisions = () => DECISIONS.map((decision_text, i) => ({
  decision_text, source: i < 4 ? 'Day 1 override count' : 'Another record of the last two weeks',
  repeats: 'Yes', describable_as_rule: 'Yes', reversible: i === 9 ? 'No' : 'Yes', high_stakes: i >= 8 ? 'Yes' : 'No', selected: i < 3 ? 'Yes' : 'No',
  ...(i < 3 ? { seat_role: SEATS[i], stranger_test: 'Yes' } : {}),
}));
export const stepOwners = () => [['Quotation', SEATS[1]], ['Approval', SEATS[1]], ['Delivery', SEATS[0]]]
  .map(([step, owning_seat]) => ({ step, owning_seat, decides_same_as_owner: 'Yes', owner_name_hovering: 'No' }));
const OWNED = ['The dispatch date of an urgent order', 'The discount on a repeat order', 'Overtime for the packing line'];
const LIMITS = ['Urgent orders confirmed before 2 pm, for dispatch within 2 days', 'Discounts up to 5 percent on repeat orders', 'Overtime up to 2 hours a day'];
const ESCALATE = ['An urgent order after 2 pm, or a date beyond 2 days', 'A discount above 5 percent, or a first order from a new customer', 'Overtime beyond 2 hours, or on a Sunday'];
export const seatCard = (i, extra = {}) => ({
  decision_ref: 'D' + (i + 1), seat_role: SEATS[i], decision_owned: OWNED[i], limit_text: LIMITS[i],
  uses_amount: 'No', uses_category: 'Yes', uses_count_or_frequency: 'No', uses_condition: 'Yes', read_aloud_done: 'Yes',
  escalation_condition: ESCALATE[i], escalates_to: 'The Operations Manager', what_happens_next: 'The Operations Manager answers within 2 hours',
  outcome_owner: SEATS[i], approve_but_someone_else_answers: 'No', two_people_test: 'Yes', empty_chair: 'Yes', name_crossed_out: 'Yes', ...extra,
});
export const seatCards = () => ({
  seat_cards: [0, 1, 2].map(i => seatCard(i)),
  foundation_statement: 'Urgent orders get their dispatch date from one seat, by a written rule, without me.',
  honest_audit_decision: 'Discounts on repeat orders: I approve them, and the Sales Coordinator answers to the customer.',
  should_own_both: SEATS[1], review_how: 'Every Friday the seat and I read the week of decisions against the limit', review_on_facts: true, limit_first: true,
});
export const holder = () => ({ handover_decision_ref: 'D1', holder_seat: SEATS[0], seat_holder_ref: 'P4', one_willing_person: true, power_over_outcome: 'High', willingness: 'High' });
export const handoverRules = (start = '2026-12-15') => ({ announced_out_loud: true, announced_date: addDays(start, -1), test_start_date: start,
  test_length_days: 7, day1_override_baseline: 6, no_midweek_card_edits: true });
export const override = (override_date, extra = {}) => ({ override_date, seat_role: SEATS[0], decision: 'The dispatch date of order 4620',
  what_i_did: 'I set the date myself', reason: 'Habit', told_seat_holder: 'Yes', outcome: 'The order left on the date I set', ...extra });
export const observed = (obs_date, extra = {}) => ({ obs_date, decision: 'The dispatch date of order 4611', decided_by: 'Seat decided without me',
  inside_limit: 'Yes', escalated: 'No', escalated_correctly: 'Not applicable (not escalated)', result_as_fact: 'The order left on the date set', ...extra });
export const CARD_STATUS = { Official: 'Official: it is now my official way of working', Adjusted: 'Adjusted: I changed the card and saved a new version',
  Withdrawn: 'Withdrawn for now: the seat cannot work yet' };
export const result5 = (extra = {}) => ({ any_override: 'Yes', q1_seat_decided_without_me: 'Yes: OD1, OD2 and OD3 were set by the Dispatch Coordinator',
  q2_overrides_count: 'One override, against six on Day 1', q3_most_common_reason: 'Habit: I set a date before I read the order book',
  limit_clear_to_seat: 'Nothing went wrong', status_reason: 'Three dates set inside the limit, and one override from habit', ...extra });

// Mission 5 up to the handover test: the inventory, step owners, cards, holder and Handover Rules.
export async function setupM5(a, { start = '2026-12-15' } = {}) {
  ok(await a('saveRecord', { recordId: 'M5-A', values: { decisions: decisions() } }));
  ok(await a('saveRecord', { recordId: 'M5-B', values: { step_owners: stepOwners() } }));
  ok(await a('saveRecord', { recordId: 'M5-C', values: seatCards() }));
  ok(await a('saveRecord', { recordId: 'M5-D', values: holder() }));
  ok(await a('saveRecord', { recordId: 'M5-E', values: handoverRules(start) }));
}
// The whole of Mission 5: the test's logs, the result and the card's status. decide: Official, Adjusted, Withdrawn or null.
export async function doM5(a, { start = '2026-12-15', seen = [16, 17, 18], overrides = [17], decide = 'Official' } = {}) {
  await setupM5(a, { start });
  const day = n => start.slice(0, 8) + String(n).padStart(2, '0');
  for (const d of seen) ok(await a('addRow', { recordId: 'M5-G', table: 'observed_decisions', values: observed(day(d)) }));
  for (const d of overrides) ok(await a('addRow', { recordId: 'M5-F', table: 'override_log', values: override(day(d)) }));
  ok(await a('saveRecord', { recordId: 'M5-H', values: result5({ any_override: overrides.length ? 'Yes' : 'No' }) }));
  if (decide === 'Official') ok(await a('makeCardOfficial', { declaration: OFFICIAL }));
  if (decide === 'Adjusted') {
    ok(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Adjusted, adjusted_change: 'The cut-off moves to 3 pm' } }));
    const sc1 = ok(await a('getRecord', { recordId: 'M5-C' })).rows.seat_cards[0];
    ok(await a('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm, for dispatch within 2 days' } }));
  }
  if (decide === 'Withdrawn') ok(await a('saveRecord', { recordId: 'M5-H', values: { card_status: CARD_STATUS.Withdrawn } }));
}

/* ---------------- the coach ---------------- */
export const passAll = missionId => Object.fromEntries(COACH_RECORDS.find(r => r.mission === missionId).checks.map(c => [c.name, 'pass']));
// The coach's record for an owner's waiting submission. Passing "scorecard confirmed" on Mission 3 needs the
// Checkpoint 1 scorecard agreed first (SC-S10): here the coach agrees the owner's own scores.
export async function review(c, ownerId, missionId, { status = 'Confirmed', checks = {}, coachFeedback } = {}) {
  const item = ok(await c('queue')).find(i => i.missionId === missionId && i.ownerId === ownerId);
  if (!item) throw new Error(`No ${missionId} submission from ${ownerId} in the queue`);
  const all = { ...passAll(missionId), ...checks };
  if (all.scorecard_confirmed === 'pass') {
    const card = ok(await c('getScorecard', { ownerId, stage: 'checkpoint_1' }));
    if (card.status === 'Submitted') ok(await c('scoreScorecard', { ownerId, stage: 'checkpoint_1', rows: card.rows.map(r => ({ parameter: r.code, coach_score: r.self_score, agreed_score: r.self_score })) }));
  }
  return ok(await c('saveCoachRecord', { submissionId: item.submissionId, checks: all, status, coachFeedback }));
}

/* ---------------- the demo cohort ---------------- */
// A Day 1 Baseline Profile file, as the flagship worksheet exports it (D1V3).
export const baselineProfileFile = () => ({
  worksheet_id: 'D1V3', title: 'Baseline Profile', level: 'Freedom Sequence Model', version: '1.0', exported_at: '2026-11-01T18:30:00+05:30',
  fields: {
    count_basis: 'Counted from my week of notes', owner_only_fires: 9, owner_overrides_total: 6, override_boundary_unclear: 3,
    override_low_confidence: 1, override_habit: 2, override_genuine_exception: 0, npr_source: 'My books', npr_period: 'April to September 2026',
    revenue_reported: 4200000, costs_reported: 3780000, npr_percent: 10, strengths: 'Customers come back because orders are complete',
    habits: 'I check every dispatch myself before it leaves', obstacles: 'Every urgent order waits for me', benchmark_name: 'A larger unit in Aluva', fact_check: true,
  },
  flags_open: [],
});

const DEMO_TODAY = '2026-12-10';
// Every date and timestamp in the rows, moved by `days` (a whole number of weeks). Timestamps keep their time.
export const shiftDates = (rows, days) => JSON.parse(JSON.stringify(rows).replace(/\d{4}-\d{2}-\d{2}/g, d => (isDate(d) ? addDays(d, days) : d)));

export async function buildDemoCohort({ store, today = istDate(Date.now()) } = {}) {
  const target = store || new MemoryStore(null, [...TABLES, ...HK_TABLES]);
  store = new MemoryStore(null, [...TABLES, ...HK_TABLES]);
  let clock = Date.parse('2026-10-26T10:00:00+05:30');
  const B = createHackathonBackend({ store, clock: () => clock });
  const at = (d, h = 10) => { clock = Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00+05:30`); };
  const as = userId => (fn, args) => B.call(fn, userId, args);

  // Bootstrap: the first admin exists before any admin can act (as `npm run setup` does for Diamond).
  const admin = await store.insert('users', { name: 'Programme admin (illustrative)', email: 'hk-admin@example.com', role: null, active: true, label: '' });
  await store.insert('hk_people', { userId: admin.id, role: 'admin', ownerId: null });
  const A = as(admin.id);
  ok(await A('acknowledgePrivacy')); // HK-40: everyone in the demo has read the notice; it stays in the account menu

  const cohort = ok(await A('createCohort', { name: 'Be The Rod, cohort 1 (illustrative)', startDate: '2026-11-02', liveCallDay: 'Thursday' }));
  const coaches = [];
  for (const [name, email] of [['Asha Menon (illustrative)', 'asha.coach@example.com'], ['Benny Joseph (illustrative)', 'benny.coach@example.com']])
    coaches.push(ok(await A('addCoach', { name, email })).userId);
  for (const id of coaches) ok(await as(id)('acknowledgePrivacy'));
  at('2026-11-02');
  const people = [
    ['Meera Iyer', 'Meenakshi Spices', 'Kochi', 0], ['Biju Kurian', 'Kurian Furniture Works', 'Thrissur', 0], ['Sreeja Pillai', 'Lakshmi Packaging', 'Kochi', 0],
    ['Anil Menon', 'Menon Steel Traders', 'Palakkad', 1], ['Fathima Rasheed', 'Rasheed Bakes', 'Kozhikode', 1], ['George Mathew', 'Mathew Auto Parts', 'Kottayam', 1],
    ['Nisha Thomas', 'Thomas Printers', 'Kollam', 0], ['Rahul Nambiar', 'Nambiar Cold Storage', 'Kannur', 1],
  ];
  const owners = [];
  const enrol = async ([name, business, city, coach]) => {
    const email = name.toLowerCase().replace(/\s+/g, '.') + '@example.com';
    const o = ok(await A('enrolOwner', { name: `${name} (illustrative)`, email, business: `${business} (illustrative)`, city, cohortId: cohort.id, coachId: coaches[coach] }));
    ok(await as(o.userId)('acknowledgePrivacy'));
    return { ...o, coach };
  };
  for (const p of people.slice(1)) owners[people.indexOf(p)] = await enrol(p);
  const [, o2, o3, o4, o5, o6, o7, o8] = owners.map(o => o && as(o.userId));
  const c = o => as(coaches[o.coach]);

  // 7 and 8 move faster: Missions 1 to 4 confirmed by 20 November, so Mission 5's handover test has run (owner 8,
  // Confirmed with an Adjusted card) or is running (owner 7).
  const fast = [[o7, owners[6]], [o8, owners[7]]];
  const step = async (day, fn) => { at(day); for (const [o, x] of fast) await fn(o, x); };
  await step('2026-11-05', async o => { await doM1(o); ok(await o('submitMission', { missionId: 'M1' })); });
  await step('2026-11-06', (o, x) => review(c(x), x.ownerId, 'M1'));
  await step('2026-11-09', async o => { await doM2(o); ok(await o('submitMission', { missionId: 'M2' })); });
  await step('2026-11-10', async (o, x) => { await review(c(x), x.ownerId, 'M2'); ok(await o('lockAnchor', { declaration: DECLARE })); });
  await step('2026-11-12', async o => { await doM3(o); ok(await o('submitMission', { missionId: 'M3' })); });
  await step('2026-11-13', (o, x) => review(c(x), x.ownerId, 'M3'));
  await step('2026-11-16', o => doM4(o, { runs: [run('2026-11-16')], questions: false, rules: { test_start_date: '2026-11-16', seat_told_date: '2026-11-14' } }));
  for (const d of ['2026-11-17', '2026-11-18']) await step(d, async o => ok(await o('addRow', { recordId: 'M4-E', table: 'test_log', values: run(d, { order_ref: 'Order 45' + d.slice(-2) }) })));
  await step('2026-11-19', async o => { ok(await o('saveRecord', { recordId: 'M4-F', values: fourQuestions() })); ok(await o('freezeWorkflow', { declaration: FREEZE })); ok(await o('submitMission', { missionId: 'M4' })); });
  await step('2026-11-20', (o, x) => review(c(x), x.ownerId, 'M4'));
  // 8. The handover test from 24 November: three dates set by the seat, one override from habit; the cut-off moves
  // to 3 pm, so the card is Adjusted (L22) and the coach confirms Mission 5.
  at('2026-11-23'); await setupM5(o8, { start: '2026-11-24' });
  for (const [d, kind] of [['2026-11-25', 'obs'], ['2026-11-26', 'obs'], ['2026-11-26', 'override'], ['2026-11-27', 'obs']]) {
    at(d, 17);
    ok(await o8('addRow', kind === 'obs' ? { recordId: 'M5-G', table: 'observed_decisions', values: observed(d) } : { recordId: 'M5-F', table: 'override_log', values: override(d) }));
  }
  at('2026-11-30');
  ok(await o8('saveRecord', { recordId: 'M5-H', values: result5({ card_status: CARD_STATUS.Adjusted, adjusted_change: 'The cut-off moves to 3 pm: two urgent orders came at 2.30', status_reason: 'Three dates set inside the limit; two urgent orders missed the 2 pm cut-off by minutes' }) }));
  const sc1 = ok(await o8('getRecord', { recordId: 'M5-C' })).rows.seat_cards[0];
  ok(await o8('editRow', { recordId: 'M5-C', table: 'seat_cards', rowId: sc1.rowId, values: { limit_text: 'Urgent orders confirmed before 3 pm, for dispatch within 2 days' } }));
  ok(await o8('submitMission', { missionId: 'M5', ownerNote: 'Adjusted: the cut-off moves to 3 pm. The new card is not tested yet.' }));
  at('2026-12-01'); await review(c(owners[7]), owners[7].ownerId, 'M5', { checks: { seat_holder_chosen: 'pass', override_log_honest: 'flag' } });
  // 7. Mid-test: the handover test started on 7 December (L19), with two decisions and an override logged so far.
  at('2026-12-06'); await setupM5(o7, { start: '2026-12-07' });
  ok(await o7('saveRecord', { recordId: 'M5-E', values: { test_length_days: 10 } })); // A13: few urgent orders, so 10 days (and HK-44 keeps it running whatever today is)
  at('2026-12-08', 17); ok(await o7('addRow', { recordId: 'M5-G', table: 'observed_decisions', values: observed('2026-12-08') }));
  at('2026-12-09', 17); ok(await o7('addRow', { recordId: 'M5-G', table: 'observed_decisions', values: observed('2026-12-09', { decided_by: 'Escalated to me by the stated condition', escalated: 'Yes', escalated_correctly: 'Yes' }) }));
  ok(await o7('addRow', { recordId: 'M5-F', table: 'override_log', values: override('2026-12-09', { reason: 'Boundary unclear', told_seat_holder: 'No' }) }));

  // 2. The Scan Plan, with a decline: slot 2's first person said no, so attempt 2 is open (E4, D3-1).
  at('2026-11-03');
  ok(await o2('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await o2('saveRecord', { recordId: 'M1-E', instance: 1, values: slot(1) }));
  ok(await o2('saveRecord', { recordId: 'M1-E', instance: 2, values: { person_ref: 'P4', consent_status: 'Declined' } }));
  ok(await o2('saveRecord', { recordId: 'M1-E', instance: 3, values: slot(3) }));
  ok(await o2('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }));

  // 3 to 6: Mission 1 submitted. The second coach confirms owners 4 to 6.
  at('2026-11-12');
  for (const o of [o3, o4, o5, o6]) { await doM1(o); ok(await o('submitMission', { missionId: 'M1' })); }
  at('2026-11-13');
  for (const o of owners.slice(3, 6)) await review(c(o), o.ownerId, 'M1');

  // 4 to 6: Mission 2 submitted. Owner 4 tries to lock the Anchor before the coach's four-question test (L5).
  at('2026-11-19');
  for (const o of [o4, o5, o6]) { await doM2(o); ok(await o('submitMission', { missionId: 'M2' })); }
  const refusedLock = await o4('lockAnchor', { declaration: DECLARE });
  if (refusedLock.ok) throw new Error('The demo expected the Anchor lock to wait for the coach');
  at('2026-11-20');
  for (const o of owners.slice(4, 6)) { await review(c(o), o.ownerId, 'M2'); ok(await as(o.userId)('lockAnchor', { declaration: DECLARE })); }

  // 5 and 6: Mission 3 with the Checkpoint 1 scorecard, submitted. The coach confirms owner 6.
  at('2026-11-27');
  for (const o of [o5, o6]) { await doM3(o); ok(await o('submitMission', { missionId: 'M3' })); }
  at('2026-11-28'); await review(c(owners[5]), owners[5].ownerId, 'M3');

  // 6. Mission 4 mid-test: two runs, the second saved a day late (A3), and a standby week (S2).
  at('2026-12-07', 18); await doM4(o6, { runs: [run('2026-12-07')], questions: false });
  at('2026-12-09', 9); ok(await o6('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-08', { order_ref: 'Order 4502' }) }));
  at('2026-12-10'); ok(await o6('requestStandby', { missionId: 'M4', note: 'Only two urgent orders came in: the plant was shut for two days.' }));

  // 1. Enrolled today: Mission 1 just opened, with the Day 1 Baseline Profile imported (P2: the six scores are missing).
  owners[0] = await enrol(people[0]);
  ok(await as(owners[0].userId)('importDay1', { file: baselineProfileFile() }));

  // Weekly check-ins (HK-1). Owner 2 has missed the last two weeks, so their coach sees an alert.
  for (const [i, o] of [o2, o3, o4, o5, o6, o7, o8].entries()) for (const weekStart of ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'])
    if (!(i === 0 && weekStart >= '2026-11-23')) ok(await o('saveCheckin', { weekStart, firesThisWeek: 3, overridesThisWeek: 2, slotDaysKept: 5, needFromCoach: '' }));

  // HK-44: move the story to today, in whole weeks, and copy it into the target store.
  const days = Math.floor(diffDays(DEMO_TODAY, today) / 7) * 7;
  const moved = shiftDates(store.dump(), days);
  for (const t of [...TABLES, ...HK_TABLES]) for (const row of moved[t] || []) await target.insert(t, row);
  clock += days * 86400000;
  return { store: target, B: createHackathonBackend({ store: target, clock: () => clock }), now: () => clock,
    ids: { admin: admin.id, cohortId: cohort.id, coaches, owners: owners.map(o => ({ ownerId: o.ownerId, userId: o.userId })) } };
}
