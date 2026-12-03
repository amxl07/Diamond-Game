// Whole missions through the one door, for the mission, coach and standby tests: an illustrative packaging unit
// (Lakshmi Packaging, invented) working through Missions 1 to 4. The steps live with the demo cohort
// (src/seed/demo-cohort.js); here they take the test world: review() is the coach's side and through() takes
// owner A to a given mission, confirmed.
import { COACH_RECORDS } from '../src/config/generated/coach-records.js';
import * as S from '../src/seed/demo-cohort.js';
import { ok } from './world.js';

export { fires, boundary, slot, scanRecord, doM1, confirmEntries, contradiction, PAIRS, doM2, order, map, event, bottleneckNote,
  fiveQuestions, handover, fourQuestions, doM4, named, testReady, baseline, checkpoint1, scoreRows, BASELINE, CHECKPOINT_1, passAll, FREEZE, DECLARE } from '../src/seed/demo-cohort.js';

export const doM3 = (w, a, opts) => S.doM3(a, opts);

/* ---------------- the coach ---------------- */
export const checksOf = missionId => COACH_RECORDS.find(r => r.mission === missionId).checks;
export async function pending(w, missionId, { coach = 'asha', ownerId = 'own_a' } = {}) {
  const item = ok(await w.as(coach)('queue')).find(i => i.missionId === missionId && i.ownerId === ownerId);
  if (!item) throw new Error(`No ${missionId} submission from ${ownerId} in ${coach}'s queue`);
  return item.submissionId;
}
export const review = (w, missionId, { coach = 'asha', ownerId = 'own_a', ...opts } = {}) => S.review(w.as(coach), ownerId, missionId, opts);

// Owner A, from enrolment to `upto` Confirmed (the Anchor locked after Mission 2).
export async function through(w, upto) {
  const a = w.as('a');
  const steps = { M1: () => S.doM1(a), M2: () => S.doM2(a), M3: () => S.doM3(a), M4: async () => { await S.doM4(a); ok(await a('freezeWorkflow', { declaration: S.FREEZE })); } };
  for (const m of ['M1', 'M2', 'M3', 'M4']) {
    await steps[m]();
    ok(await a('submitMission', { missionId: m }));
    await review(w, m);
    if (m === 'M2') ok(await a('lockAnchor', { declaration: S.DECLARE }));
    if (m === upto) return;
  }
}
export const state = async (w, missionId, who = 'a') => ok(await w.as(who)('home')).missions.find(m => m.missionId === missionId).state;
