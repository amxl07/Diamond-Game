// A small Hackathon world for the tests that go through the one door: an admin, two coaches and two owners in
// one cohort. Asha coaches owner A (Lakshmi Packaging, illustrative), Ben coaches owner B. Every business here
// is invented.
//
// DIAMOND_TEST_STORE names a module whose makeStore(data, tables) returns another store, so `npm run test:pg`
// runs these same tests on Postgres (apps/api/test). By default they use the in-memory store.
import { MemoryStore, TABLES } from '@diamond/core';
import { HK_TABLES } from '../src/index.js';
import { createHackathonBackend } from '../src/backend.js';

const ALL = [...TABLES, ...HK_TABLES];
const makeStore = process.env.DIAMOND_TEST_STORE
  ? (await import(process.env.DIAMOND_TEST_STORE)).makeStore
  : async (data, tables) => new MemoryStore(data, tables);

export const NOW = Date.parse('2026-12-04T12:00:00+05:30');
const user = (id, name) => ({ id, name, email: id + '@example.com', role: null, active: true });
const SEED = {
  users: [user('u_admin', 'Admin'), user('u_asha', 'Asha'), user('u_ben', 'Ben'), user('u_a', 'Owner A'), user('u_b', 'Owner B'), user('u_none', 'Not enrolled')],
  hk_cohorts: [{ id: 'coh_1', name: 'Cohort 1 (illustrative)', startDate: '2026-11-30', status: 'Running' }],
  hk_owners: [
    { id: 'own_a', userId: 'u_a', cohortId: 'coh_1', coachId: 'u_asha', business: 'Lakshmi Packaging (illustrative)', city: 'Kochi', status: 'Active', enrolledAt: '2026-11-30' },
    { id: 'own_b', userId: 'u_b', cohortId: 'coh_1', coachId: 'u_ben', business: 'Varma Steel (illustrative)', city: 'Thrissur', status: 'Active', enrolledAt: '2026-11-30' },
  ],
  hk_people: [
    { id: 'hp_admin', userId: 'u_admin', role: 'admin', ownerId: null },
    { id: 'hp_asha', userId: 'u_asha', role: 'coach', ownerId: null },
    { id: 'hp_ben', userId: 'u_ben', role: 'coach', ownerId: null },
    { id: 'hp_a', userId: 'u_a', role: 'owner', ownerId: 'own_a' },
    { id: 'hp_b', userId: 'u_b', role: 'owner', ownerId: 'own_b' },
  ],
};
export const WHO = { admin: 'u_admin', asha: 'u_asha', ben: 'u_ben', a: 'u_a', b: 'u_b', none: 'u_none' };

// The record tests work inside open missions: by default both owners have Missions 1 to 4 Open, written straight
// into the store as test scaffolding. world({ fresh: true }) starts from enrolment alone (P1: Mission 1 Open, the
// rest Locked), and only the state machine moves the missions on.
const OPEN = ['M1', 'M2', 'M3', 'M4'].flatMap(missionId => ['own_a', 'own_b'].map(ownerId => ({ id: `hkm_${ownerId}_${missionId}`,
  ownerId, cohortId: 'coh_1', missionId, state: 'Open', final: false, openedAt: '2026-11-30', submissionCount: 0, lastSubmissionId: null, history: [] })));

export async function world({ fresh = false } = {}) {
  const store = await makeStore(fresh ? SEED : { ...SEED, hk_missions: OPEN }, ALL);
  let clock = NOW;
  const B = createHackathonBackend({ store, clock: () => clock });
  const as = who => (fn, args) => B.call(fn, WHO[who], args);
  return { B, store, as, tick: days => { clock += days * 86400000; } };
}

export const ok = r => { if (!r.ok) throw new Error(r.code + ': ' + r.error); return r.data; };
export const refused = (r, code, re) => {
  if (r.ok) throw new Error('Expected a refusal, got ' + JSON.stringify(r.data).slice(0, 200));
  if (code && r.code !== code) throw new Error(`Expected ${code}, got ${r.code}: ${r.error}`);
  if (re && !re.test(r.error)) throw new Error(`Refusal "${r.error}" does not match ${re}`);
  return r;
};

/* ---------- illustrative values for the records the tests use ---------- */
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
export const versionB = (line1) => ({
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
