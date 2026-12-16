// Whole missions through the one door, for the mission, coach and standby tests: an illustrative packaging unit
// (Lakshmi Packaging, invented) working through Missions 1 to 4. The steps live with the demo cohort
// (src/seed/demo-cohort.js); here they take the test world: review() is the coach's side and through() takes
// owner A to a given mission, confirmed.
import { coachDef } from '../src/engine/missions.js';
import * as S from '../src/seed/demo-cohort.js';
import { ok, checkinsOn } from './world.js';
import { RECORDS } from '../src/config/programme.js';

export { fires, boundary, slot, scanRecord, doM1, confirmEntries, contradiction, PAIRS, doM2, order, map, event, bottleneckNote,
  fiveQuestions, handover, fourQuestions, doM4, named, testReady, checkpoint1, scoreRows, CHECKPOINT_1, passAll, FREEZE, DECLARE,
  decisions, stepOwners, seatCard, seatCards, holder, holders, handoverRules, override, observed, result5, CARD_STATUS, setupM5, doM5, OFFICIAL, SEATS,
  candidates, timelineHead, points, moment, hiddenCost, audit, commercialDecision, doM6,
  baselineInstance, baselineSet, distortion, leak, impact, npr, threeFigures, stackAnswers, BASELINE, trustedPerson, day1Figure, doM7,
  activities, loop, presentation, observationRules, deviation, cycleSummary, profileValues, profileSummary, doM8,
  ideas, initiative, gate, sheet, card, LOCK, windowRules, progress, strain, paceReview, result9, doM9 } from '../src/seed/demo-cohort.js';

export const doM3 = (w, a, opts) => S.doM3(a, opts);

/* ---------------- the coach ---------------- */
export const checksOf = missionId => coachDef(missionId).checks;
export async function pending(w, missionId, { coach = 'asha', ownerId = 'own_a' } = {}) {
  const item = ok(await w.as(coach)('queue')).find(i => i.missionId === missionId && i.ownerId === ownerId);
  if (!item) throw new Error(`No ${missionId} submission from ${ownerId} in ${coach}'s queue`);
  return item.submissionId;
}
export const review = (w, missionId, { coach = 'asha', ownerId = 'own_a', ...opts } = {}) => S.review(w.as(coach), ownerId, missionId, opts);

// Owner A, from enrolment to `upto` Confirmed (the Anchor locked after Mission 2, the workflow frozen in Mission 4,
// the card made Official in Mission 5, both timeline instances on file in Mission 6 when the journey goes on to
// Mission 7, and the baseline frozen in Mission 7).
export async function through(w, upto) {
  const a = w.as('a');
  const steps = { M1: () => S.doM1(a), M2: () => S.doM2(a), M3: () => S.doM3(a), M4: async () => { await S.doM4(a); ok(await a('freezeWorkflow', { declaration: S.FREEZE })); },
    M5: () => S.doM5(a), M6: () => S.doM6(a, { instances: upto === 'M6' ? 1 : 2 }), M7: () => S.doM7(a), M8: () => S.doM8(a), M9: () => S.doM9(a) };
  for (const m of ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9']) {
    await steps[m]();
    ok(await a('submitMission', { missionId: m }));
    await review(w, m);
    if (m === 'M2') ok(await a('lockAnchor', { declaration: S.DECLARE }));
    if (m === upto) return;
  }
}
export const state = async (w, missionId, who = 'a') => ok(await w.as(who)('home')).missions.find(m => m.missionId === missionId).state;

/* ---------------- the sentinel journey (HK-42, HK-5) ---------------- */
// Owner A's calls with SENTINEL added to every text the owner types into a record.
export const SENT = 'ZQXSENTINEL';
function marked(call) {
  const text = f => f && ['short_text', 'long_text'].includes(f.kind) && !f.system;
  const mark = (def, values, table) => Object.fromEntries(Object.entries(values || {}).map(([k, v]) => {
    const f = def.fields.find(x => x.name === k && (table ? x.table === table : true));
    if (Array.isArray(v) && def.tables[k]) return [k, v.map(row => mark(def, row, k))];
    const link = (table ? `${table}.${k}` : k) in def.links; // links hold codes, not words
    return [k, typeof v === 'string' && v && text(f) && !link ? `${v} ${SENT}` : v];
  }));
  return (fn, args = {}) => {
    const def = RECORDS[args.recordId];
    if (def && ['saveRecord', 'addRow', 'editRow'].includes(fn)) args = { ...args, values: mark(def, args.values, args.table) };
    return call(fn, args);
  };
}

// A whole Mission 1 to 4 journey with the sentinel in every text field the owner writes, in the notes to the coach,
// the coach's feedback, a check-in, Day 1 items, a standby note and the erasure request.
export async function sentinelJourney(w) {
  const a = marked(w.as('a')), sw = { ...w, as: who => (who === 'a' ? a : w.as(who)) };
  await S.doM1(a);
  ok(await a('submitMission', { missionId: 'M1', ownerNote: 'Fewer scans than I hoped ' + SENT }));
  await review(sw, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice ' + SENT });
  ok(await a('resubmitMission', { missionId: 'M1', ownerNote: 'Fixed scan 2 ' + SENT }));
  await review(sw, 'M1');
  await S.doM2(a); ok(await a('submitMission', { missionId: 'M2' })); await review(sw, 'M2');
  ok(await a('lockAnchor', { declaration: S.DECLARE }));
  await S.doM3(a); ok(await a('submitMission', { missionId: 'M3' })); await review(sw, 'M3');
  ok(await a('requestStandby', { missionId: 'M4', note: 'The plant was shut ' + SENT }));
  await S.doM4(a); ok(await a('freezeWorkflow', { declaration: S.FREEZE })); ok(await a('submitMission', { missionId: 'M4' })); await review(sw, 'M4');
  await checkinsOn(async () => ok(await a('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 2, overridesThisWeek: 1, slotDaysKept: 5, needFromCoach: 'Time on Friday ' + SENT })))(); // saved before HK-1 was switched off
  ok(await a('saveDay1', { worksheetId: 'D1V3', values: { strengths: 'Customers come back ' + SENT } }));
  return a;
}
