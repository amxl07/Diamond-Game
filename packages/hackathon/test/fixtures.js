// A complete, passing set of values for each Mission 1 to 4 worksheet: an illustrative packaging unit tracing
// late dispatches. Required plain fields the rules do not look at are filled by fill(); the rest is written out.
import { WORKSHEETS } from '../src/config/generated/worksheets.js';

export const M14 = ['B1L1', 'B1L2', 'B1L3', 'B1L4', 'B1_D2V2', 'B2L1', 'B2L2', 'B2L3', 'B2_D2V3', 'B2L5'];
export const B3 = ['B3L1', 'B3L2', 'B3L3', 'B3_D2V4', 'B3L5']; // derived spec (Phase 6a)
export const B46 = ['B4L1', 'B4_D3V1', 'B4L3', 'B4L4', 'B4L5', 'B5L1', 'B5_D3V2', 'B5L3', 'B5L4', 'B5L5', 'B6L1', 'B6L2', 'B6_D3V3', 'B6L4', 'B6L5']; // derived spec (Phase 8a)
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
    if (f.read_only) continue; // a calculated field: the engine fills it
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
  // Bonus 4 to 6 (derived spec, Phase 8a): the same unit finds its number, keeps a rhythm and grows one step.
  B4L1: fill('B4L1', {
    candidates: [
      { candidate_no: 'F1', flow_name: 'Urgent carton orders from enquiry to payment', test_defined: 'Yes', test_stable: 'Yes', test_evidence: 'Yes', kept: 'Yes' },
      { candidate_no: 'F2', flow_name: 'Export orders through the agent', test_defined: 'Yes', test_stable: 'No', test_evidence: 'No', kept: 'No', why_cut: 'The agent changes the steps on every order.' },
      { candidate_no: 'F3', flow_name: 'Sample boxes for new customers', test_defined: 'No', test_stable: 'No', test_evidence: 'Yes', kept: 'No', why_cut: 'There is no clear end.' },
    ],
    boundary_start: 'The enquiry email arrives', boundary_end: 'The payment lands in the bank', expected_reason: 'Urgent orders carry the overtime and the extra trips.',
  }),
  B4_D3V1: fill('B4_D3V1', {
    flow_name: 'Urgent carton orders', flow_start: 'The enquiry email arrives', flow_end: 'The payment lands in the bank',
    test_defined: 'Yes', test_stable: 'Yes', test_evidence: 'Yes', chosen_moment: 'The payment lands', moment_reason: 'Only a payment in the bank is money I can use.',
    instance_ref: 'Order 4710', order_date: '01/11/2026', invoice_date: '03/11/2026', payment_date: '20/11/2026', delivery_date: '05/11/2026', books_date: '03/11/2026',
    proofs: ['Order confirmation', 'Invoice', 'Bank entry', 'Delivery proof', 'Ledger entry'].map((proof_type, i) => ({
      point: ['Order comes in', 'Invoice goes out', 'Payment lands', 'Work is delivered', 'Recorded in my books'][i], date_proven: 'Yes', proof_type,
      proof_reference: 'REF-' + (101 + i), paper_missing: 'No' })),
    prove_it_asked: 'A trusted person', recorded_early: 'Yes', recorded_note: 'The sales ledger shows the order on the invoice date, 3 November.',
  }),
  B4L3: fill('B4L3', {
    hidden_costs: T(5, i => ({
      cost_id: 'H' + (i + 1), cost_date: `${10 + i}/11/2026`, cost_type: ['Rework', 'Unplanned trip or visit', 'Overtime', 'Waiting for approval', 'Emergency purchase'][i],
      what_happened: `Order ${4710 + i} was packed twice before dispatch.`, seat_involved: 'The Dispatch Coordinator',
      hours: i % 2 ? 2.5 : '', rupees: i % 2 ? '' : 1200.5 + i, is_estimate: i === 0 ? 'Yes' : 'No', where_in_accounts: i < 3 ? 'Nowhere' : 'Inside salaries',
      evidence_ref: 'Packing register page ' + (20 + i),
    })),
    owner_stepin_count: 4, owner_stepin_hours: 6.5,
    energy_audit: [['Chasing dispatch dates', 2, 3, 2], ['Approving rush orders', 3, 2, 1], ['Calling the transporter', 1, 2, 2]].map(([activity, mental, operational, emotional], i) => ({
      activity_no: 'A' + (i + 1), activity, mental: String(mental), operational: String(operational), emotional: String(emotional) })),
    commercial_decisions: [{ decision_id: 'CD1', decision_date: '14/11/2026', decision_type: 'Discount before closing', decision_text: 'A 5 percent discount on order 4712 before the quote was signed.',
      effect_on_flow: 'The quote went out a day late.', seat_with_authority: 'The Sales Coordinator', inside_seat_limit: 'Yes', recorded_anywhere: 'No' }],
  }),
  B4L4: fill('B4L4', {
    instances_looked_at: 5,
    distortions: T(3, i => ({ vd_id: 'VD' + (i + 1), what_happened: `The overtime for order ${4710 + i} sat in salaries.`, period_or_date: 'November 2026', count_in_set: 2,
      should_have_shown_up: 'The cost of the order', what_report_shows: 'A normal month of salaries', report_source: 'Books', facts_not_causes: 'Yes' })),
    leaks: [
      { leak_id: 'LP1', pattern_text: 'Urgent orders are packed twice', leak_count: 4, leak_dates: '03/11, 08/11, 15/11, 22/11', instances_affected: 3, feeling_check: 'Yes',
        it_profit_unpredictable: 'Yes', it_repeated_delays: 'Yes', it_planning_confidence: 'No', it_keeps_affecting_customers: 'Yes', it_triggers_decisions: 'No', threat_rank: 1 },
      { leak_id: 'LP2', pattern_text: 'A transporter charged for waiting', leak_count: 1, leak_dates: '12/11', instances_affected: 1, feeling_check: 'Yes' },
    ],
  }),
  B4L5: fill('B4L5', {
    chosen_moment: 'The payment lands', set_rule_confirmed: true,
    instances: T(5, i => ({ instance_no: 'I' + (i + 1), instance_ref: `Order ${4710 + i}`, completed: 'Yes', order_confirmation_ref: 'OC-' + i, invoice_ref: 'INV-' + i,
      bank_entry_ref: 'BANK-' + i, delivery_proof_ref: 'DP-' + i, books_entry_ref: 'LED-' + i, chosen_moment_proven: 'Yes', revenue_earned: 20000, direct_cost: 15000,
      cost_evidence_refs: 'Purchase bills ' + i, cost_complete: 'Yes' })),
    hidden_costs_priced_total: 5000, hidden_costs_estimate_part: 1000, owner_hours_unpriced: 6, arithmetic_checked: true,
    reported_npr: 18, expected_npr: 15, expected_on_paper: true,
    stack_review: T(6, i => ({ record_type: ['Revenue Timeline (Lesson 2)', 'Hidden Cost Record (Lesson 3)', 'Commercial Decision Record (Lesson 3)', 'Visibility Distortion Record (Lesson 4)',
      'Leakage Record (Lesson 4)', 'Impact Trace (Lesson 4)'][i], complete: 'Yes', dated: 'Yes', consistent_with_others: 'Yes' })),
    freeze_declaration: true, trusted_person_type: 'Accountant', share_status: 'I have shared it', share_date: '30/11/2026', asked_how_do_you_know: 'Yes', not_posted: true,
    any_correction: 'Yes', corrections: [{ correction_date: '02/12/2026', genuine_error: 'Order 4713 was entered twice.', correction_evidence: 'Bank statement line 14', correction_effect: 'None on the number' }],
  }),
  B5L1: fill('B5L1', {
    activities: T(10, i => ({ activity_no: 'A' + (i + 1), activity_text: `Repeating task ${i + 1} at the dispatch desk`, repeats: 'Yes',
      moves: i < 5 ? ['Delivery reliability', 'Customer satisfaction', 'Profit', 'Operational stability', 'Delivery reliability'][i] : 'None of these', selected: i < 3 ? 'Yes' : 'No',
      ...(i < 3 ? { going_wrong: `More than 2 urgent orders a week leave after the promised date (activity ${i + 1}).`, anchor_link: i === 0 ? 'The flow I steadied in Step 2' : 'Other' } : {}) })),
  }),
  B5_D3V2: fill('B5_D3V2', {
    loops: T(3, i => ({ loop_id: 'L' + (i + 1), activity: ['Dispatch of urgent orders', 'Rush order approvals', 'Transporter booking'][i],
      deviation_definition: 'An urgent order leaves more than 1 working day after the promised date.', owner_seat: 'The Dispatch Coordinator',
      correction_steps: 'Call the customer with the new date.\nBook the next transporter slot.', correction_time_number: 2, correction_time_unit: 'Working hours',
      escalation_condition: 'More than 3 late urgent orders in one week.', escalation_threshold_number: 3, escalates_to_seat: 'The Operations Manager',
      answer_returns_when: 'Within 2 hours', evidence_items: 'Dispatch register\nTransporter booking sheet', stranger_test: 'Yes', mistake_vague_word: 'No', mistake_two_owners: 'No',
      mistake_escalation_is_feeling: 'No', mistake_correction_sort_it_out: 'No', mistake_evidence_is_memory: 'No', no_early_stepin: 'Yes', version_no: '1' })),
  }),
  B5L3: fill('B5L3', {
    window_start: '01/12/2026', window_length_days: 7, planned_runs_loop1: 3, planned_runs_loop2: 3, planned_runs_loop3: 3, any_deviation: 'Yes',
    deviation_log: T(3, i => ({ deviation_id: 'DV' + (i + 1), loop_id: 'Loop ' + (i + 1), lcr_version: '1', observed_at: `0${2 + i}/12/2026 10:00`,
      what_happened: `Order ${4720 + i} left 1 day after the promised date.`, standard_broken: 'Yes', noticed_first_by: 'Loop owner',
      correction_done: 'Called the customer with the new date.\nBooked the next transporter slot.', correction_followed_in_order: 'Yes', agreed_time_number: 2, time_unit: 'Working hours',
      time_taken_number: 1, escalation_required: 'No', escalated: 'No', escalated_by_condition: 'Not applicable (not escalated)', owner_involved: 'No',
      solved_the_problem: 'Yes', evidence_refs: 'Dispatch register page ' + (30 + i) })),
  }),
  B5L4: fill('B5L4', {
    loops: T(3, i => ({ loop_id: 'Loop ' + (i + 1), runs: 5, deviations: 1, closed_on_time: 1, noticed_first_loop_owner: 1, noticed_first_owner: 0, owner_involved: 0, owner_outside_condition: 0 })),
    l3_deviations_total: 3, day1_override_count: 6, bonus3_override_count: 2,
    what_recurs: 'Each loop logged 1 deviation in 5 runs.', escalation_review: 'No escalation was needed in 3 deviations.', involvement_review: 'I was involved in 0 of 3 deviations.',
    summary_statements: '3 deviations across 3 loops.\n3 of 3 closed on time.\n0 owner involvements.', presented_to_team: 'No',
  }),
  B5L5: fill('B5L5', {
    day1_override_count: 6, bonus3_override_count: 2, window_outside_condition_count: 1,
    touchpoints: T(5, i => ({ touchpoint_id: 'T' + (i + 1), touchpoint_date: `0${2 + i}/12/2026`, description: `Approved the dispatch date of order ${4730 + i}.`, kind: 'Approval',
      work_class: 'Operational', category: i < 2 ? 'Dispatch dates' : `Supplier call ${i}`, seat_with_authority: 'The Dispatch Coordinator', work_waited: 'Yes', manager_bypassed: 'No', decision_delayed: 'No' })),
    seat_loads: [{ seat: 'The Owner', reviews_held: 2, approvals_held: 3, escalation_triggers: 1 }, { seat: 'The Dispatch Coordinator', reviews_held: 1, approvals_held: 2, escalation_triggers: 2 }],
    dependency_reading: 'Dispatch dates came to me 2 times in 5 touchpoints.', statement_of_fact: 'I handled 5 of 5 touchpoints.',
    structural_improvement_text: 'Give the Dispatch Coordinator the dispatch dates up to 2 days late.', evidence_links: 'T1, T2',
    three_records_done: 'Yes', deviation_log_kept: 'Yes', cycle_done: 'Yes', corrections_closed_honest: 'Yes, all of them',
  }),
  B6L1: fill('B6L1', {
    baseline_frozen: 'Yes, my baseline is frozen (Bonus 4, Lesson 5)', ideas_alive: 3, ideas_moved_frozen: 1, list_ideas: 'Yes',
    ideas_list: [['A second packing line', 'No'], ['A dispatch checklist', 'Yes'], ['A new transporter', 'No']].map(([idea_text, moved_frozen], i) => ({ idea_no: 'I' + (i + 1), idea_text, moved_frozen })),
  }),
  B6L2: fill('B6L2', {
    initiative_text: 'Introduce a written dispatch checklist for every urgent order.', profit_driver: 'Delivery reliability', source_of_idea: 'A leak I parked in Bonus 4',
    source_note: 'Leak LP1 in my Leakage Record: urgent orders packed twice.', problem_not_initiative: 'Yes', one_driver: 'Yes',
    q1_absorb: 'Yes', q1_evidence: 'The deviation log shows 3 deviations in 15 runs.', q2_structural_reason: 'Yes', q2_evidence: 'Leak LP1 appears in 3 of 5 instances.',
    q3_reversible: 'Yes', q3_way_back: 'Stop using the checklist on the next order.', q4_emotional_push: 'No', q4_note: 'The leak record, not my mood, picked this one.',
    q5_other_major_issue: 'No', q5_evidence: 'No other leak is a pattern in my records.', gate_decision: 'Go',
  }),
  B6_D3V3: fill('B6_D3V3', {
    gate_decision: 'Go', initiative_text: 'Introduce a written dispatch checklist for every urgent order.', profit_driver: 'Delivery reliability', early_sign: 'Fewer orders packed twice',
    perf_name: 'Urgent orders dispatched on the promised date', perf_start: 60, perf_source: 'Dispatch register, November', perf_direction: 'Up', perf_first_review: 3,
    health_name: 'Overtime hours in the packing team', health_start: 12, health_source: 'Attendance register, November', health_direction: 'Hold', health_first_review: 3,
    learn_name: 'Checklists filled in full', learn_start: 0, learn_source: 'Checklist file', learn_direction: 'Up', learn_first_review: 3,
    rollback_number: 3, rollback_count: 3, rollback_unit: 'Runs', rollback_condition: 'Overtime above 15 hours in 3 runs in a row.', rollback_action: 'Go back to the old packing order.',
    rollback_decider_seat: 'The Operations Manager', rollback_told_by_seat: 'The Dispatch Coordinator', rollback_means: 'The checklist stops.', rollback_next: 'Review the checklist at the next cycle.',
    anchor_ref: 'My locked Anchor, version 2', flow_ref: 'Urgent carton orders', seat_ref: 'Seat Card SC1', baseline_status: 'Verified and frozen in Bonus 4, Lesson 5', baseline_npr: 12.5,
    locked: true, nothing_rewritten: true,
  }),
  B6L4: fill('B6L4', {
    window_start: '01/12/2026', window_length_days: 7, any_strain: 'Yes', rollback_check: 'No',
    progress_log: T(2, i => ({ entry_id: 'P' + (i + 1), logged_when: `0${2 + i}/12/2026`, what_changed: 'The checklist was used on order ' + (4740 + i) + '.',
      what_i_saw: `${4 + i} of 5 urgent orders left on the promised date.`, linked_number: 'Performance', neutral_test: 'Yes', no_cause_claimed: 'Yes' })),
    strain_log: [{ strain_id: 'S1', logged_when: '03/12/2026', category: 'Rework', what_happened: 'Order 4741 was repacked once.', appeared_before: 'No' }],
  }),
  B6L5: fill('B6L5', {
    q1_strain_increased: 'No', q1_evidence: 'The Strain Log has 1 entry in 7 days.', q2_temporary_or_recurring: 'No strain to judge', q3_new_piece_increases_instability: 'No',
    q4_pace_decision: 'Maintain', pace_reason: 'The Strain Log shows 1 entry and no pattern.', rolled_back: 'No',
    results: [['Performance', 60, 'Up', 75], ['Health', 12, 'Hold', 12], ['Learning', 0, 'Up', 8]].map(([kind, locked_start, expected_direction, observed_value]) => ({
      kind, locked_start, expected_direction, observed_value, read: 'As I expected' })),
    outcome: 'Confirmed', learning_kept_separate: 'Yes', next_gate_decision: 'Any second initiative goes through the gate again.', nothing_rewritten: true,
  }),
};

export const fixture = id => clone(FIXTURES[id]);
