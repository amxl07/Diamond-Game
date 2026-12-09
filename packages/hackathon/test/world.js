// A small Hackathon world for the tests that go through the one door: an admin, two coaches and two owners in
// one cohort. Asha coaches owner A (Lakshmi Packaging, illustrative), Ben coaches owner B. Every business here
// is invented.
//
// DIAMOND_TEST_STORE names a module whose makeStore(data, tables) returns another store, so `npm run test:pg`
// runs these same tests on Postgres (apps/api/test). By default they use the in-memory store.
import { MemoryStore, TABLES } from '@diamond/core';
import { HK_TABLES } from '../src/index.js';
import { createHackathonBackend } from '../src/backend.js';
import { SETTINGS } from '../src/config/settings.js';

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
  // HK-40: everyone in the test world has acknowledged the privacy notice (privacy.test.js checks the gate itself).
  hk_privacy: ['u_admin', 'u_asha', 'u_ben', 'u_a', 'u_b'].map(userId => ({ id: 'hpv_' + userId, userId, version: 1, at: '2026-11-30T04:30:00.000Z' })),
};
export const WHO = { admin: 'u_admin', asha: 'u_asha', ben: 'u_ben', a: 'u_a', b: 'u_b', none: 'u_none' };

// The record tests work inside open missions: by default both owners have Missions 1 to 4 Open, written straight
// into the store as test scaffolding. world({ fresh: true }) starts from enrolment alone (P1: Mission 1 Open, the
// rest Locked), and only the state machine moves the missions on.
const OPEN = ['M1', 'M2', 'M3', 'M4'].flatMap(missionId => ['own_a', 'own_b'].map(ownerId => ({ id: `hkm_${ownerId}_${missionId}`,
  ownerId, cohortId: 'coh_1', missionId, state: 'Open', final: false, openedAt: '2026-11-30', submissionCount: 0, lastSubmissionId: null, history: [] })));

// Any other option goes to the backend (mailer, appUrl, mailCap, supportEmail for the HK-5 tests).
export async function world({ fresh = false, ...opts } = {}) {
  const store = await makeStore(fresh ? SEED : { ...SEED, hk_missions: OPEN }, ALL);
  let clock = NOW;
  const B = createHackathonBackend({ store, clock: () => clock, ...opts });
  const as = who => (fn, args) => B.call(fn, WHO[who], args);
  return { B, store, as, tick: days => { clock += days * 86400000; } };
}

// An empty store of the same kind, for the demo cohort and the enrolment scenario.
export const emptyStore = () => makeStore({}, ALL);

// fn with a setting changed, put back after: a switched-off feature (the weekly check-in, HK-1) keeps its tests.
export const withSetting = (key, value, fn) => async (...args) => {
  const before = SETTINGS[key].value;
  SETTINGS[key].value = value;
  try { return await fn(...args); } finally { SETTINGS[key].value = before; }
};
export const checkinsOn = fn => withSetting('checkin.enabled', true, fn);

export const ok = r => { if (!r.ok) throw new Error(r.code + ': ' + r.error); return r.data; };
export const refused = (r, code, re) => {
  if (r.ok) throw new Error('Expected a refusal, got ' + JSON.stringify(r.data).slice(0, 200));
  if (code && r.code !== code) throw new Error(`Expected ${code}, got ${r.code}: ${r.error}`);
  if (re && !re.test(r.error)) throw new Error(`Refusal "${r.error}" does not match ${re}`);
  return r;
};

/* ---------- illustrative values for the records the tests use (shared with the demo cohort) ---------- */
export { STAGES, SAY, FEEL, DO, register, entries, anchor, versionB, testRules, run } from '../src/seed/demo-cohort.js';
