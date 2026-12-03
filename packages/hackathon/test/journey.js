// Whole missions through the one door, for the mission, coach and standby tests: an illustrative packaging unit
// (Lakshmi Packaging, invented) working through Missions 1 to 4. Each doMn() fills every record the mission's
// submission needs; review() is the coach's side; through() takes owner A to a given mission, confirmed.
import { COACH_RECORDS } from '../src/config/generated/coach-records.js';
import { ok, register, entries, anchor, versionB, testRules, run, STAGES } from './world.js';

const T = (n, f) => Array.from({ length: n }, (_, i) => f(i));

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
    if (!r.data.owner_confirmed) ok(await a('confirmEntry', { instance: n, rowId: r.rowId }));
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
// The Checkpoint 1 scorecard is written by Phase 4's scorecard engine; until then the tests put it in the store.
export const scorecard = (w, ownerId = 'own_a', status = 'Submitted') => w.store.insert('hk_scorecards', { ownerId, cohortId: 'coh_1', stage: 'checkpoint_1', status, rows: [] });
export async function doM3(w, a, { orders = [1, 2, 3], note = bottleneckNote(), card = true } = {}) {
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
  if (card) await scorecard(w);
}

/* ---------------- Mission 4 ---------------- */
export const fiveQuestions = () => ['Approval', 'Delivery'].map(step => ({ step, q1_owner_one_seat: 'Dispatch desk', q2_who_decides: 'Dispatch desk',
  q3_must_exist_before: 'An approved quotation', q4_complete_when: 'The date is written in the order book', q5_moves_on_how: 'The order book', answer_depends_on_who: 'No' }));
export const handover = () => ({ from_step: 'Approval', to_step: 'Delivery', what_transferred: 'The approved order', receiver_checks: 'The date and the address',
  may_reject_when: 'The address is missing', escalates_when: 'The 2 pm cut-off has passed', relies_on_someone_remembering: 'No' });
export const fourQuestions = () => ({ q1_bottleneck_reappeared: 'No: every date was set by the dispatch desk', q2_anyone_bypassed: 'No',
  q3_anyone_worked_harder: 'No', q4_workaround_appeared: 'No', scenario_read: 'Scenario A: stable' });
export async function doM4(a, { runs = [run('2026-12-07'), run('2026-12-08'), run('2026-12-09')] } = {}) {
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB() }));
  ok(await a('saveRecord', { recordId: 'M4-B', values: { five_questions: fiveQuestions() } }));
  ok(await a('saveRecord', { recordId: 'M4-C', values: { handover_checks: [handover()] } }));
  ok(await a('saveRecord', { recordId: 'M4-D', values: testRules() }));
  if (runs.length) ok(await a('saveRecord', { recordId: 'M4-E', values: { test_log: runs } }));
  ok(await a('saveRecord', { recordId: 'M4-F', values: fourQuestions() }));
}
export const FREEZE = 'This is now my official way of working.';
export const DECLARE = 'I name this Anchor in my own words.';

/* ---------------- the coach ---------------- */
export const checksOf = missionId => COACH_RECORDS.find(r => r.mission === missionId).checks;
export const passAll = missionId => Object.fromEntries(checksOf(missionId).map(c => [c.name, 'pass']));
export async function pending(w, missionId, { coach = 'asha', ownerId = 'own_a' } = {}) {
  const item = ok(await w.as(coach)('queue')).find(i => i.missionId === missionId && i.ownerId === ownerId);
  if (!item) throw new Error(`No ${missionId} submission from ${ownerId} in ${coach}'s queue`);
  return item.submissionId;
}
export async function review(w, missionId, { status = 'Confirmed', checks = {}, coachFeedback, coach = 'asha', ownerId = 'own_a' } = {}) {
  const submissionId = await pending(w, missionId, { coach, ownerId });
  return ok(await w.as(coach)('saveCoachRecord', { submissionId, checks: { ...passAll(missionId), ...checks }, status, coachFeedback }));
}

// Owner A, from enrolment to `upto` Confirmed (the Anchor locked after Mission 2).
export async function through(w, upto) {
  const a = w.as('a');
  const steps = { M1: () => doM1(a), M2: () => doM2(a), M3: () => doM3(w, a), M4: async () => { await doM4(a); ok(await a('freezeWorkflow', { declaration: FREEZE })); } };
  for (const m of ['M1', 'M2', 'M3', 'M4']) {
    await steps[m]();
    ok(await a('submitMission', { missionId: m }));
    await review(w, m);
    if (m === 'M2') ok(await a('lockAnchor', { declaration: DECLARE }));
    if (m === upto) return;
  }
}
export const state = async (w, missionId, who = 'a') => ok(await w.as(who)('home')).missions.find(m => m.missionId === missionId).state;
