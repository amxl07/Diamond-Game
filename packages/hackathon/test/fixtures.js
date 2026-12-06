// A complete, passing set of values for each Mission 1 to 4 worksheet: an illustrative packaging unit tracing
// late dispatches. Required plain fields the rules do not look at are filled by fill(); the rest is written out.
import { WORKSHEETS } from '../src/config/generated/worksheets.js';

export const M14 = ['B1L1', 'B1L2', 'B1L3', 'B1L4', 'B1_D2V2', 'B2L1', 'B2L2', 'B2L3', 'B2_D2V3', 'B2L5'];
export const B3 = ['B3L1', 'B3L2', 'B3L3', 'B3_D2V4', 'B3L5']; // derived spec (Phase 6a)
export const STAGES = ['Enquiry', 'Quotation', 'Approval', 'Delivery', 'Invoicing', 'Payment'];
const SAY = 'Say (what they say the problem is)', FEEL = 'Feel (what they feel about it)', DO = 'Do (what they do in response)';
const T = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const clone = x => JSON.parse(JSON.stringify(x));

// Required top-level fields not given: tick boxes, take the first choice, the lowest number in range, a date for
// date fields, and a plain sentence for text.
function fill(id, given) {
  const def = WORKSHEETS[id], v = { ...given };
  const range = n => def.blocking_rules.number_ranges.find(r => r.name === n);
  for (const n of def.blocking_rules.required_fields) {
    if (n in v) continue;
    const f = def.fields.find(x => x.name === n);
    if (f.kind === 'checkbox') v[n] = true;
    else if (f.kind === 'select') v[n] = f.choices[0];
    else if (f.kind === 'number') v[n] = range(n)?.min ?? 1;
    else if (/date/.test(n)) v[n] = '2026-11-12';
    else v[n] = f.kind === 'long_text' ? 'On 12 November the quotation for order 4471 waited two days for approval.' : 'Dispatch desk';
  }
  return v;
}

const FIXTURES = {
  B1L1: fill('B1L1', {
    fires: T(5, i => ({
      fire_no: String(i + 1),
      original_complaint: 'Dispatch never tells me when a truck is late.',
      date_observed: `2026-11-0${i + 3}`,
      seat_involved: 'Dispatch clerk',
      what_happened: `Order ${4471 + i} left the factory two days after the promised date.`,
      verdict_words_removed: 'Yes',
    })),
  }),
  B1L2: fill('B1L2', {
    register: T(8, i => ({
      person_ref: 'P' + (i + 1), function: 'Prepares the quotation from the price list', step_in_chain: STAGES[i % 6],
      what_they_touch: 'Quotation sheet', name_private: i === 0 ? 'Suresh Kumar' : '', almost_forgotten: i === 7 ? 'Yes' : '',
    })),
  }),
  B1L3: fill('B1L3', {
    scan_id: 'S1', person_ref: 'P3', person_seat: 'Accounts clerk', scan_date: '2026-11-10', length_minutes: 35,
    how_recorded: 'Voice note, with their permission', written_up_within_hour: 'Yes',
    why_question_used: 'No', solution_offered: 'No', silence_used: 'Yes', hardest_rule: 'No why',
    entries: [
      { entry_code: 'S1-01', layer: SAY, verbatim_text: 'I only hear about rush orders when the truck is already waiting' },
      { entry_code: 'S1-02', layer: FEEL, verbatim_text: 'I feel like the last person to know' },
      { entry_code: 'S1-03', layer: DO, verbatim_text: 'I keep a second list in my own notebook' },
    ],
  }),
  B1L4: fill('B1L4', {
    contradictions: [['S1-01', 'S2-03'], ['S1-02', 'S3-01'], ['S2-02', 'S3-04']].map(([a, b], i) => ({
      contradiction_id: 'C' + (i + 1), entry_code_a: a, entry_code_b: b,
      statement_a: 'Sales says every order gets a date the same day', statement_b: 'Dispatch says dates arrive a week later',
      same_subject: 'Yes', both_can_be_true: 'No', conflict_restated: 'Two seats give different dates for the same order',
      intensity: '7', frequency: 'High', stakes: 'Time', overall_emotional_cost: 'High',
      missing_condition: 'No written cut-off time for urgent orders', economic_pull: 'Decision stalling',
    })),
  }),
  B1_D2V2: fill('B1_D2V2', {
    length_minutes: 30,
    entries: [
      { layer: SAY, verbatim: 'Nobody tells me which order goes first', entry_code: 'S1-01' },
      { layer: FEEL, verbatim: 'I feel stuck between sales and the floor', entry_code: 'S1-02' },
      { layer: DO, verbatim: 'I wait for the owner to call', entry_code: 'S1-03' },
    ],
    anchor_draft: 'Urgent orders have no written rule for who sets the dispatch date',
    issues: [{ issue_id: 'SI1', issue_line: 'No written rule decides which order ships first', distinct_people_count: '3',
      distinct_situations: 'Rush orders in week 1 and week 3', recurrence_confirmed: 'Yes' }],
    chain: [{ chain_id: 'CH1', issue_id: 'SI1', contradiction_id: 'C1', entry_code_a: 'S1-01', entry_code_b: 'S1-02' }],
    surface_fire_no: '2',
    whys: T(5, i => ({ rung_no: String(i + 1), answer: 'Because the dispatch date waits for the owner' })),
  }),
  B2L1: fill('B2L1', {
    orders_planned: T(3, i => ({ order_ref: `Order ${4501 + i}`, trace_method: 'Followed live' })),
  }),
  B2L2: fill('B2L2', {
    order_no: 1, order_ref: 'Order 4501', trace_method: 'Followed live', start_date: '2026-11-14', end_date: '2026-11-21', had_friction: 'Yes',
    map: T(3, i => ({
      stage: STAGES[i], seat: 'Sales desk', trigger: 'Customer email', tool: 'Email', output: 'Quotation PDF',
      handoff: 'Quotation saved in the shared folder', real_date: '2026-11-14', date_proven: 'Yes',
      owner_pulled_in: i === 1 ? 'Yes' : 'No', fails_first_if_absent: 'No',
    })),
    events: T(5, i => ({
      event_id: `O1-E${i + 1}`, stage: 'Quotation', event_date: '2026-11-15', seat_involved: 'Sales desk',
      what_happened: 'The quotation waited for the owner to approve the discount', owner_pulled_in: i < 2 ? 'Yes' : 'No',
      defensiveness_test: 'Yes', one_event_only: 'Yes',
    })),
  }),
  B2L3: fill('B2L3', {
    events_compared: ['O1-E2', 'O1-E4', 'O2-E1', 'O2-E3', 'O3-E2'].map((id, i) => ({
      event_id: id, event_date: `2026-11-1${5 + i}`, what_happened: 'The discount waited for the owner',
    })),
    pairs: [
      { event_id_a: 'O1-E2', event_id_b: 'O2-E1', same_weakness: 'Yes', failure_group_id: 'G1', reason: 'Both waited at quotation for a discount approval' },
      { event_id_a: 'O1-E4', event_id_b: 'O2-E3', same_weakness: 'Yes', failure_group_id: 'G1', reason: 'Both waited at quotation for a discount approval' },
    ],
    bottleneck_status: 'Named', bottleneck_group_id: 'G1',
    bottleneck_sentence: 'Quotations wait for the owner to approve every discount',
    everything_waiting_on: 'The discount approval', connects_to_anchor: 'Yes',
    anchor_connection: 'No written rule says who may approve a discount',
  }),
  B2_D2V3: fill('B2_D2V3', {
    flow: T(3, i => ({ step: STAGES[i], date: '2026-11-14', seat: 'Sales desk', pulled_in: 'No', handover: 'Quotation saved in the shared folder', fails_first: 'No' })),
    events: T(3, () => ({ step: 'Quotation', event: 'The discount waited for the owner' })),
    same_a: 'Event 1', same_b: 'Event 3', same_kind: 'A discount waiting for approval',
    five_questions: T(2, i => ({
      step: STAGES[i + 1], q1_owner_one_seat: 'Sales lead', q2_who_decides: 'Sales lead, up to 5 percent',
      q3_must_exist_before: 'A complete enquiry form', q4_complete_when: 'The quotation is sent to the customer',
      q5_moves_on_how: 'The sales lead marks it sent in the order book', answer_depends_on_who: 'No',
    })),
    handover_checks: [{
      from_step: 'Quotation', to_step: 'Approval', what_transferred: 'Quotation number, price and discount',
      receiver_checks: 'The discount is within 5 percent', may_reject_when: 'The price list is out of date',
      escalates_when: 'A discount above 5 percent', relies_on_someone_remembering: 'No',
    }],
  }),
  B2L5: fill('B2L5', {
    rescue_definition: 'Any time I stepped in, approved, fixed or chased, without being asked through the agreed escalation.',
    test_log: T(3, i => ({
      run_id: 'R' + (i + 1), log_date: `2026-11-2${i}`, order_ref: `Order ${4601 + i}`, step: 'Quotation',
      held_as_designed: 'Yes', owner_rescue: 'No', escalated_by_condition: 'No', extra_effort: 'No', workaround_seen: 'No', bottleneck_reappeared: 'No',
    })),
    decision: 'Freeze the workflow', freeze_declaration: true,
  }),
  // Bonus 3: the same unit hands discounts on repeat orders to the Sales Coordinator.
  B3L1: fill('B3L1', {
    decisions: T(10, i => ({
      decision_no: 'D' + (i + 1), decision_text: `Approve the discount on repeat order ${4701 + i}`, source: 'Day 1 override count',
      repeats: 'Yes', describable_as_rule: 'Yes', reversible: 'Yes', high_stakes: 'No', selected: i < 3 ? 'Yes' : 'No',
      ...(i < 3 ? { seat_role: 'The Sales Coordinator', stranger_test: 'Yes' } : {}),
    })),
    holder_seat: 'The Sales Coordinator', power_over_outcome: 'High', willingness: 'High', holder_role: null,
  }),
  B3L2: fill('B3L2', {
    workflow_name: 'Order to payment',
    step_owners: T(3, i => ({ step: STAGES[i], owning_seat: 'The Sales Coordinator', decides_same_as_owner: 'Yes', owner_name_hovering: 'No' })),
    limits: T(3, i => ({
      decision_ref: 'D' + (i + 1), seat_role: 'The Sales Coordinator', limit_text: 'Discounts up to 5 percent on repeat orders',
      uses_amount: 'Yes', uses_category: 'Yes', uses_count_or_frequency: 'No', uses_condition: 'No', read_aloud_done: 'Yes',
    })),
  }),
  B3L3: fill('B3L3', {
    decision_owners: T(3, i => ({ decision_ref: 'D' + (i + 1), seat_role: 'The Sales Coordinator', approve_but_someone_else_answers: 'No', outcome_owner: 'The Sales Coordinator' })),
    should_own_both: 'The Sales Coordinator',
  }),
  B3_D2V4: fill('B3_D2V4', {
    seat_cards: T(3, () => ({
      decision_that_returns: 'Discount requests on repeat orders', seat_role: 'The Sales Coordinator', decision_owned: 'Discounts on repeat orders',
      limit_text: 'Up to 5 percent on repeat orders', uses_amount: 'Yes', uses_category: 'Yes', uses_count_or_frequency: 'No', uses_condition: 'No',
      escalation_condition: 'A discount above 5 percent, or a first order from a new customer', escalates_to: 'The Sales Manager',
      what_happens_next: 'The Sales Manager answers within 4 hours', outcome_owner: 'The Sales Coordinator',
      two_people_test: 'Yes', empty_chair: 'Yes', read_aloud_done: 'Yes', name_crossed_out: 'Yes',
    })),
  }),
  B3L5: fill('B3L5', {
    handover_decision: 'Discounts on repeat orders', handover_seat: 'The Sales Coordinator', limit_text: 'Up to 5 percent on repeat orders',
    escalation_condition: 'A discount above 5 percent', announced_date: '2026-11-20', test_start_date: '2026-11-21', test_length_days: 7,
    override_definition: 'Any time I stepped into a decision that belongs to the seat, without being asked through the agreed escalation.',
    day1_override_baseline: 4, any_override: 'Yes',
    override_log: [{ override_id: 'O1', override_date: '2026-11-22', seat_role: 'The Sales Coordinator', decision: 'The discount on order 4710',
      what_i_did: 'I approved the discount myself', reason: 'Habit', told_seat_holder: 'Yes', outcome: 'The order shipped the same day' }],
    observed_decisions: T(3, i => ({
      obs_id: 'D' + (i + 1), obs_date: `2026-11-2${2 + i}`, decision: `The discount on order ${4711 + i}`, decided_by: 'Seat decided without me',
      inside_limit: 'Yes', escalated: 'No', escalated_correctly: 'Not applicable (not escalated)', result_as_fact: 'The order shipped the same day',
    })),
    card_status: 'Official: it is now my official way of working', official_declaration: true,
  }),
};

export const fixture = id => clone(FIXTURES[id]);
