// The mission state machine (Deliverable 5, mission_states). This module is the only writer of hk_missions.state.
//
//   Locked --(previous coach record Confirmed: P3, P7, P9, P12, P13)--> Open
//   Open --(owner submits; complete: P4, P5, P8, P10, P11, P14)--> Submitted
//   Submitted --(coach: no fix)--> Confirmed (and the next mission opens)
//   Submitted --(coach: fix or flag, with feedback)--> Needs resubmission
//   Needs resubmission --(owner fixes what was marked, within the window: R1, R2, R7)--> Resubmitted
//   Resubmitted --(coach: no fix)--> Confirmed;  --(still a fix)--> Needs resubmission, final (R4, D4-2)
//   Needs resubmission, final or past its window --(the admin's one extra attempt, D4-2)--> Needs resubmission, open again
//
// Dates never open or close a mission (P1). Mission 1 opens when the owner is enrolled; every other mission starts
// Locked. A mission's row is written at its first change; until then it reads as its starting state.
//
//   hk_missions: { ownerId, cohortId, missionId, state, final, openedAt, submissionCount, lastSubmissionId,
//                  submittedAt, feedbackAt, resubmissionDueOn, confirmedAt, standbyUsedAt, standbyUntil, history,
//                  extraAttempt: { at, by, reason, rule, dueOn, allows } }
import { refuse, istDate, addDays } from '@diamond/core/lib/util.js';
import { MISSIONS, IN_SCOPE, OPENS, RECORDS, WORKFLOW, HANDOVER } from '../config/programme.js';
import { COACH_RECORDS } from '../config/generated/coach-records.js';
import { setting } from '../config/settings.js';
import { COPY } from '../config/copy.js';
import { filled, isYes } from './fields.js';
import { SEAT_DECIDED } from './calcs.js';
import { scan } from './flags.js';
import { nowIso } from './access.js';
import { lockNotReady } from './flags-custom/B1_D2V2.js';
import { find, write, privateNames, sameValue } from './records.js';
import { missionGaps } from './complete.js';
import * as V from './versions.js';
import * as D from './derived.js';

export const STATES = ['Locked', 'Open', 'Submitted', 'Needs resubmission', 'Resubmitted', 'Confirmed'];
const NEXT = { Locked: ['Open'], Open: ['Submitted'], Submitted: ['Confirmed', 'Needs resubmission'], 'Needs resubmission': ['Resubmitted'], Resubmitted: ['Confirmed', 'Needs resubmission'], Confirmed: [] };
const UNDER_REVIEW = ['Submitted', 'Resubmitted'];
const Q4 = ['four_question_test_q1', 'four_question_test_q2', 'four_question_test_q3', 'four_question_test_q4'];

export const missionOf = id => MISSIONS.find(m => m.id === id) || refuse('input', `There is no mission ${id}.`);
const name = id => `Mission ${missionOf(id).no}`;
// A mission as the Rod shows it: its number, name and step, and the checkpoint that closes it, if any.
export const stationOf = id => { const m = missionOf(id); return { missionId: m.id, no: m.no, name: m.name, step: m.step, checkpoint: m.checkpoint ?? null, inApp: IN_SCOPE.includes(m.id) }; };
// Checks the client retired: Mission 1's "Say, feel and do are all present" left with the layers (HK-56). K15: an
// inactive check (M9-N award_check_reviewed) is not shown to the coach and is not needed to save the record. Missions
// 6 to 9's coach records are imported (HK-62) and used from each mission's session, when it is in scope.
const RETIRED_CHECKS = ['three_layers_present'];
const COACH_DEFS = COACH_RECORDS.filter(d => IN_SCOPE.includes(d.mission))
  .map(d => ({ ...d, checks: d.checks.filter(c => !RETIRED_CHECKS.includes(c.name) && c.active !== false) }));
export const coachDef = missionId => COACH_DEFS.find(r => r.mission === missionId) || null;

/* ---------------- reading ---------------- */
function starting(owner, missionId) { // P1
  return {
    id: null, ownerId: owner.id, cohortId: owner.cohortId, missionId, state: missionId === 'M1' ? 'Open' : 'Locked', final: false,
    openedAt: missionId === 'M1' ? owner.enrolledAt ?? null : null, submissionCount: 0, lastSubmissionId: null, submittedAt: null,
    feedbackAt: null, resubmissionDueOn: null, confirmedAt: null, standbyUsedAt: null, standbyUntil: null, history: [],
  };
}
export async function missionRow(ctx, owner, missionId) {
  missionOf(missionId);
  return (await ctx.store.one('hk_missions', { ownerId: owner.id, missionId })) || starting(owner, missionId);
}
export async function missionsOf(ctx, owner) {
  const saved = await ctx.store.find('hk_missions', { ownerId: owner.id });
  return MISSIONS.map(m => saved.find(r => r.missionId === m.id) || starting(owner, m.id));
}
export const coachRecordOf = (ctx, submissionId) => (submissionId ? ctx.store.one('hk_coach_records', { submissionId }) : null);

/* ---------------- the one writer of state ---------------- */
// P1: enrolment opens Mission 1. Its row is written now; every other mission's row at its first change.
export async function enrolled(ctx, owner) {
  const { id, ...row } = { ...starting(owner, 'M1'), openedAt: owner.enrolledAt, history: [{ from: null, to: 'Open', at: nowIso(ctx), by: ctx.user.id }] };
  return ctx.store.insert('hk_missions', row);
}

async function move(ctx, m, to, set = {}) {
  if (!NEXT[m.state].includes(to)) throw new Error(`Mission ${m.missionId}: ${m.state} cannot move to ${to}`);
  const at = nowIso(ctx);
  const next = { ...m, ...set, state: to, history: [...(m.history || []), { from: m.state, to, at, by: ctx.user.id }] };
  if (m.id) await ctx.store.update('hk_missions', m.id, next);
  else { const { id, ...row } = next; Object.assign(next, await ctx.store.insert('hk_missions', row)); }
  return next;
}

// A standby week (standby.js) is not a change of state; its dates are kept on the mission row, written here.
export async function setStandby(ctx, m, standby) {
  const set = { standbyUsedAt: standby.requestedAt, standbyUntil: standby.until, standbyId: standby.id };
  if (m.id) { await ctx.store.update('hk_missions', m.id, set); return { ...m, ...set }; }
  const { id, ...row } = { ...m, ...set };
  return ctx.store.insert('hk_missions', row);
}

const lockedMessage = missionId => {
  const m = missionOf(missionId), prev = MISSIONS[m.no - 2];
  if (missionId === 'M7') return `P20 ${name(missionId)} opens when your coach confirms ${name(prev.id)} and both your Revenue Timeline instances are on file.`;
  return `${OPENS[missionId] || 'P13'} ${name(missionId)} opens when your coach confirms ${name(prev.id)}.`;
};
const reviewMessage = missionId => `L15 ${name(missionId)} is with your coach for review. What you submitted stays as it is until the review is done.`;

/* ---------------- the guard on every owner write (records.write) ---------------- */
// Before the change: a Locked mission's records cannot be written (P3, P7, P9, P13); submitted work is read-only
// under review (L15); after Needs resubmission only the records the coach marked can change (R7), and after the
// final one nothing can (R4). Confirmed missions stay open to later work: catch-up scans, entry confirmations, and
// a locked Anchor or frozen workflow changed by a dated decision (HK-19).
export async function guardWrite(ctx, owner, def) {
  const m = await missionRow(ctx, owner, def.mission);
  if (m.state === 'Locked') refuse('rule', lockedMessage(def.mission));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage(def.mission));
  if (m.state !== 'Needs resubmission') return { m };
  if (m.final) refuse('rule', `R4 ${name(def.mission)} has had its one resubmission. Your coach and the programme team will talk to you about what happens next.`);
  const marked = await markedRecords(ctx, m);
  const standbyActive = !!m.standbyUntil && istDate(ctx.now()) <= m.standbyUntil;
  if (!marked.has(def.record) && !LOG_TABLE[def.record] && !(await followsResult(ctx, owner, def))) refuse('rule', markedMessage(def, marked));
  return { m, marked, standbyActive };
}
// L11, L13: the freeze or the Failure Note follows the test result, so it can always be written; on Did not hold,
// so can the revised Version B the Failure Note names. HK-53: Mission 5's result and card status (M5-H) likewise,
// and on Adjusted, the Seat Cards it changes (L22).
async function followsResult(ctx, owner, def) {
  if (def.record === 'M4-G' || def.record === 'M5-H' || def.record === 'M7-H') return true; // M7-H: the freeze after a reissue (R9, L34)
  if (def.record === 'M5-C') return String((await find(ctx, owner.id, 'M5-H', null))?.data.card_status ?? '').startsWith('Adjusted');
  return def.record === 'M4-A' && (await D.testResult(ctx, owner.id)).result === 'Did not hold';
}
// The test logs: a resubmission adds no rows to them, except in a standby week (R7, S10).
const LOG_TABLE = { 'M4-E': 'test_log', 'M5-F': 'override_log', 'M5-G': 'observed_decisions', 'M8-E': 'deviation_log', 'M9-G': 'progress_log', 'M9-H': 'strain_log' };
// After the change (nothing is stored yet): a resubmission adds no runs to the Test Log, except in a standby week (R7).
export function guardChange(g, def, before, rec) {
  const table = LOG_TABLE[def.record];
  if (g.m.state !== 'Needs resubmission' || !table) return;
  const n = before.rows[table].length;
  if (rec.rows[table].length > n && !g.standbyActive)
    refuse('rule', def.record === 'M4-E' ? 'R7 A resubmission fixes what your coach marked. It adds no runs to the Test Log, except in a standby week.'
      : `R7 A resubmission fixes what your coach marked. It adds nothing to your ${def.title}, except in a standby week.`);
  const edited = !sameValue(before.rows[table], rec.rows[table].slice(0, n)) || !sameValue(before.data, rec.data);
  if (edited && !g.marked.has(def.record)) refuse('rule', markedMessage(def, g.marked));
}
function markedMessage(def, marked) {
  const titles = [...marked].map(id => RECORDS[id]?.title).filter(Boolean);
  return `R7 A resubmission fixes what your coach marked. ${def.title} was not marked.` + (titles.length ? ` You can change: ${titles.join(', ')}.` : '');
}

// The records behind every check the coach marked fix or flag on the latest coach record (R7, L15).
export async function markedRecords(ctx, m) {
  const cr = await coachRecordOf(ctx, m.lastSubmissionId), def = coachDef(m.missionId), out = new Set();
  if (!cr || !def) return out;
  for (const c of def.checks) if (['fix', 'flag'].includes(cr.checks[c.name]))
    for (const ref of c.evidence) if (!ref.startsWith('SCORECARD.')) out.add(ref.split('.')[0]); // the coach keeps the scorecard (HK-55)
  return out;
}

/* ---------------- the tests: Mission 4's (P10, L9) and Mission 5's handover test (DR1, L20, L21) ---------------- */
// Each test has its rules record (with the start date), the records pinned when it starts, its logs, and its start
// gate. Test ids are T{n} in Mission 4 and H{n} in Mission 5, so a restart of one never touches the other's pins.
const TESTS = {
  M4: { rules: 'M4-D', pinned: WORKFLOW, logs: { 'M4-E': 'test_log' }, prefix: 'T',
    noStart: 'L9 Write your Test Rules, with the test start date, before you log a run.' },
  M5: { rules: 'M5-E', pinned: HANDOVER, logs: { 'M5-F': 'override_log', 'M5-G': 'observed_decisions' }, prefix: 'H',
    noStart: 'L21 Write your Handover Rules, with the test start date, before you log an override or a decision.' },
};
// P10: no test start date and no test log until the Bottleneck Note is Named with at least two incidents.
async function gateM4(ctx, owner) {
  if (!(await D.bottleneck(ctx, owner.id)).named)
    refuse('rule', 'P10 No test can start until your Bottleneck Note is Named, with at least two incidents. Work with the sample set in the session, and finish your catch-up tracing first.');
}
// DR1 (on his fields since HK-71): no test start date and no log rows until the Seat Card handed over is complete (a
// measurable form, the owner's name crossed out), has its seat holder, with one willing person, and the seat holder
// has been told out loud. His card has no empty-chair question, so the draft's empty chair is gone. L20: and no limit on
// any Seat Card still holds a [placeholder], which is fine while drafting. (P16, M4-H Confirmed, holds already: nothing
// in Mission 5 is written before it opens, P15.)
async function gateM5(ctx, owner, rules) {
  const { cards, holders } = await D.handoverCard(ctx, owner.id), missing = [], code = rules?.data.handover_card_id ?? null;
  const card = code ? (cards?.rows.seat_cards || []).find(r => !r.withdrawn && r.code === code) : null;
  const holder = code ? (holders?.rows.holders || []).find(r => !r.withdrawn && r.data.card_id === code) : null;
  if (!card) missing.push('the Seat Card you hand over first (Handover Rules)');
  else {
    if (!(card.data.limit_forms || []).length) missing.push(`a measurable form for the limit on ${card.code}`);
    if (!isYes(card.data.owner_name_crossed_out)) missing.push(`your name crossed out on ${card.code}`);
  }
  if (rules?.data.one_willing_person !== true || !filled(holder?.data.person_ref)) missing.push('one willing person named as the seat holder');
  if (rules?.data.announced_out_loud !== true) missing.push('the seat holder told out loud');
  if (missing.length) refuse('rule', `DR1 The handover test cannot start yet. Still needed: ${missing.join('; ')}.`);
  const held = (cards?.rows.seat_cards || []).filter(r => !r.withdrawn && /\[[^\]]*\]/.test(r.data.limit_text ?? '')).map(r => r.code);
  if (held.length) refuse('rule', `L20 The handover test cannot start while a limit holds a [placeholder]. Write the real number or condition on ${held.join(', ')}.`);
}
// L9, L21, HK-25: the first log row of a test starts it. The current versions are pinned as the test, and every row
// carries the test it was logged in. A row logged when the pinned records are not all pinned by one test (after a
// restart, or once the test has ended) starts the next test.
export async function guardTest(ctx, owner, def, before, rec) {
  const t = TESTS[def.mission];
  if (!t) return;
  const dated = def.record === t.rules && filled(rec.data.test_start_date) && rec.data.test_start_date !== before.data.test_start_date;
  const table = t.logs[def.record], fresh = table ? rec.rows[table].filter(r => !r.testId) : [];
  if (!dated && !fresh.length) return;
  const rules = def.record === t.rules ? rec : await find(ctx, owner.id, t.rules, null);
  if (def.mission === 'M4') await gateM4(ctx, owner); else await gateM5(ctx, owner, rules);
  if (!fresh.length) return;
  if (!filled(rules?.data.test_start_date)) refuse('rule', t.noStart);
  const recs = (await Promise.all(t.pinned.map(id => find(ctx, owner.id, id, null)))).filter(Boolean);
  const pins = new Set(recs.map(r => r.pinnedBy ?? null));
  let testId = pins.size === 1 && !pins.has(null) ? [...pins][0] : null;
  if (!testId) {
    const no = x => Number(String(x ?? '').slice(1)) || 0;
    const logged = [rec.rows[table], ...await Promise.all(Object.entries(t.logs).filter(([id]) => id !== def.record).map(async ([id, tb]) => (await find(ctx, owner.id, id, null))?.rows[tb] || []))].flat();
    testId = t.prefix + (Math.max(0, ...logged.map(r => no(r.testId)), ...recs.map(r => no(r.pinnedBy))) + 1);
    for (const r of recs) if (r.pinnedBy) await ctx.store.update('hk_records', r.id, { pinnedBy: null });
    await V.pin(ctx, owner.id, testId, t.pinned);
  }
  for (const r of fresh) r.testId = testId;
}

/* ---------------- submitting ---------------- */
function inScope(missionId) {
  missionOf(missionId);
  if (!IN_SCOPE.includes(missionId)) refuse('rule', `${name(missionId)} is not in the app yet.`); // HK-6, HK-22
}

// The owner's note to the coach (D4-3, R6): optional, and flagged for staff names and money like any other text.
async function noteOf(ctx, owner, raw) {
  if (!filled(raw)) return { note: null, flags: [] };
  if (typeof raw !== 'string') refuse('input', 'Your note to your coach is text.');
  if (!setting('submission.ownerNote')) refuse('rule', 'D4-3 Notes to the coach are switched off for this programme.');
  const def = { fields: [{ name: 'note', scan_for_flags: true, flags: ['money_figure', 'private_name'] }] };
  return { note: raw.trim(), flags: scan(def, { note: raw }, { privateNames: await privateNames(ctx, owner.id) }) };
}

function refuseGaps(missionId, gaps) {
  const rules = [...new Set(gaps.map(g => g.rule))];
  const shown = gaps.slice(0, 3).map(g => g.message).join(' ');
  refuse('rule', `${rules.join(' ')} ${name(missionId)} is not ready to submit. ${shown}${gaps.length > 3 ? ` And ${gaps.length - 3} more.` : ''}`, { gaps });
}

// A submission takes the current version of every record in the mission, so the coach reviews exactly what was
// sent; a later change is a new version beside it (L15, D5-3).
async function file(ctx, owner, m, no, rawNote) {
  const { note, flags } = await noteOf(ctx, owner, rawNote);
  const gaps = await missionGaps(ctx, owner, m.missionId, { ownerNote: note, standbyUsed: !!m.standbyUsedAt });
  if (gaps.length) refuseGaps(m.missionId, gaps);
  const recordRefs = [];
  for (const rec of await ctx.store.find('hk_records', { ownerId: owner.id, missionId: m.missionId })) {
    if (rec.recordId === 'M9-M') continue; // L53: Diamond Interest is never reviewed
    const v = await V.ensureVersion(ctx, rec);
    recordRefs.push({ recordId: rec.recordId, instance: rec.instance, recordKey: rec.id, versionNo: v.versionNo, versionId: v.id });
  }
  const at = nowIso(ctx);
  const standby = m.standbyUsedAt ? await ctx.store.one('hk_standby', { ownerId: owner.id, missionId: m.missionId }) : null;
  const sub = await ctx.store.insert('hk_submissions', {
    ownerId: owner.id, cohortId: owner.cohortId, missionId: m.missionId, submissionNo: no, ownerNoteToCoach: note, noteFlags: flags,
    submittedAt: at, recordRefs, standbyId: standby?.id ?? null, by: ctx.user.id,
  });
  const moved = await move(ctx, m, no === 1 ? 'Submitted' : 'Resubmitted', { submissionCount: no, lastSubmissionId: sub.id, submittedAt: at });
  return { submission: sub, mission: moved };
}

export async function submit(ctx, owner, { missionId, ownerNote }) {
  inScope(missionId);
  const m = await missionRow(ctx, owner, missionId);
  if (m.state === 'Locked') refuse('rule', lockedMessage(missionId));
  if (m.state === 'Needs resubmission') refuse('rule', `R1 Your coach asked for changes to ${name(missionId)}. Fix what was marked, then resubmit.`);
  if (m.state !== 'Open') refuse('rule', `${name(missionId)} was submitted already.`);
  return file(ctx, owner, m, 1, ownerNote);
}

// R2 (D4-1): the window counts from the coach's feedback. A standby week does not extend it (S9), unless the
// programme switches that on.
export function resubmissionDue(m) {
  if (!m.resubmissionDueOn) return null;
  const extend = setting('standby.extendsResubmission') && m.standbyUsedAt && m.standbyUsedAt >= m.feedbackAt;
  return extend ? addDays(m.resubmissionDueOn, setting('standby.days')) : m.resubmissionDueOn;
}

export async function resubmit(ctx, owner, { missionId, ownerNote }) {
  inScope(missionId);
  const m = await missionRow(ctx, owner, missionId);
  if (m.state === 'Needs resubmission' && (m.final || m.submissionCount >= allowed(m)))
    refuse('rule', `R4 You have used your one resubmission for ${name(missionId)}. Your coach and the programme team will talk to you about what happens next.`);
  if (m.state !== 'Needs resubmission') refuse('rule', `R1 You can resubmit ${name(missionId)} once, after your coach asks for changes.`);
  const due = resubmissionDue(m);
  if (istDate(ctx.now()) > due) refuse('rule', `R2 The resubmission window closed on ${due}. It is ${setting('resubmission.windowDays')} days from your coach's feedback.`);
  return file(ctx, owner, m, m.submissionCount + 1, ownerNote);
}

// How many submissions a mission allows: the first and the one resubmission (R4), and one more after the admin's
// extra attempt in the R4 case (D4-2). After an R2 grant the one resubmission is still the one to make.
const allowed = m => m.extraAttempt?.allows ?? 2;

// D4-2: the admin's one extra attempt per mission, with a written reason. It is for a mission that cannot move on:
// a fix remains after the one resubmission (R4), or the resubmission window closed unused (R2). It opens a new
// window of resubmission.windowDays from today and allows one more resubmission. The state stays Needs
// resubmission; the mission's history records the grant.
export async function grantExtra(ctx, owner, { missionId, reason }) {
  inScope(missionId);
  if (!setting('resubmission.adminMayGrantExtra')) refuse('rule', 'D4-2 Extra attempts are switched off for this programme.');
  const m = await missionRow(ctx, owner, missionId), today = istDate(ctx.now());
  if (m.extraAttempt) refuse('rule', `D4-2 ${name(missionId)} has had its one extra attempt already, on ${istDate(Date.parse(m.extraAttempt.at))}.`);
  const rule = m.state !== 'Needs resubmission' ? null : m.final ? 'R4' : today > resubmissionDue(m) ? 'R2' : null;
  if (!rule) refuse('rule', `D4-2 An extra attempt is for a mission that cannot move on: a fix remains after the one resubmission (R4), or the resubmission window closed unused (R2). ${name(missionId)} is ${m.state}${m.state === 'Needs resubmission' ? ', inside its window' : ''}.`);
  if (typeof reason !== 'string' || reason.trim().length < 3) refuse('input', 'D4-2 Write the reason for the extra attempt.');
  const at = nowIso(ctx), dueOn = addDays(today, setting('resubmission.windowDays'));
  const extraAttempt = { at, by: ctx.user.id, reason: reason.trim(), rule, dueOn, allows: m.submissionCount + 1 };
  const next = { ...m, final: false, resubmissionDueOn: dueOn, extraAttempt,
    history: [...(m.history || []), { from: m.state, to: m.state, at, by: ctx.user.id, grant: 'Extra attempt', reason: extraAttempt.reason }] };
  const { id, ...patch } = next;
  await ctx.store.update('hk_missions', id, patch);
  return next;
}

/* ---------------- the coach's decision (called by coach.js) ---------------- */
export async function decided(ctx, owner, sub, status) {
  const m = await missionRow(ctx, owner, sub.missionId);
  if (m.lastSubmissionId !== sub.id || !UNDER_REVIEW.includes(m.state)) throw new Error(`Submission ${sub.id} is not under review`);
  const at = nowIso(ctx);
  if (status === 'Confirmed') { // P13: the next mission opens
    const done = await move(ctx, m, 'Confirmed', { confirmedAt: at, resubmissionDueOn: null });
    const next = MISSIONS[missionOf(sub.missionId).no];
    if (next && (sub.missionId !== 'M6' || (await D.instancesOnFile(ctx, owner.id)) >= 2)) { // P20: Mission 7 waits for the second instance
      const n = await missionRow(ctx, owner, next.id); if (n.state === 'Locked') await move(ctx, n, 'Open', { openedAt: at });
    }
    return done;
  }
  const final = sub.submissionNo >= allowed(m); // R4, D4-2: after the one resubmission the next mission stays locked
  return move(ctx, m, 'Needs resubmission', { final, feedbackAt: at, resubmissionDueOn: final ? null : addDays(istDate(ctx.now()), setting('resubmission.windowDays')) });
}

// P20: a second Revenue Timeline instance saved after Mission 6 is Confirmed opens Mission 7 then.
export async function timelineSaved(ctx, owner) {
  const m6 = await missionRow(ctx, owner, 'M6');
  if (m6.state !== 'Confirmed' || (await D.instancesOnFile(ctx, owner.id)) < 2) return;
  const m7 = await missionRow(ctx, owner, 'M7');
  if (m7.state === 'Locked') await move(ctx, m7, 'Open', { openedAt: nowIso(ctx) });
}

/* ---------------- locks that need the coach ---------------- */
const words = s => String(s ?? '').toLowerCase().replace(/[“”"'‘’.!]/g, '').replace(/\s+/g, ' ').trim();
export const sameSentence = (typed, sentence) => !!words(typed) && words(typed) === words(sentence); // HK-17

// L5: only the owner locks the Anchor, after the coach's four-question test on the current Mission 2 submission has
// passed (the coach record's status saved, HK-21) and the owner's own readiness checks pass. L4: every Structural
// Issue behind it rests on a complete chain. L7: the app says what locking means.
export async function lockAnchor(ctx, owner, { declaration }) {
  const m = await missionRow(ctx, owner, 'M2');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M2'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', 'L5 Your coach is reviewing Mission 2. You can lock your Anchor once your coach\'s four-question test has passed.');
  const cr = await coachRecordOf(ctx, m.lastSubmissionId);
  if (!cr?.status) refuse('rule', 'L5 Your coach runs the four-question test when you submit Mission 2. You can lock your Anchor once it has passed.');
  const def = coachDef('M2'), failed = def.checks.filter(c => Q4.includes(c.name) && cr.checks[c.name] !== 'pass');
  if (failed.length) refuse('rule', `L5 Your coach's four-question test has not passed yet: ${failed.map(c => c.label).join('; ')}. Work on your coach's feedback first.`);
  if (!sameSentence(declaration, COPY.anchorDeclaration)) refuse('input', `L5 Type the declaration: “${COPY.anchorDeclaration}”`);
  const rec = await find(ctx, owner.id, 'M2-F', null);
  if (!rec) refuse('input', 'Write your Anchor before you lock it.');
  if (rec.lock) refuse('rule', 'Your Anchor is locked already.');
  const chain = await find(ctx, owner.id, 'M2-C', null), whys = await find(ctx, owner.id, 'M2-E', null), issues = await find(ctx, owner.id, 'M2-B', null);
  const d = rec.data;
  const notReady = lockNotReady({
    locked_declaration: declaration, q1_issue_contradictions: d.q1_every_issue_has_contradictions, q2_explains_most: d.q2_explains_most_recurring,
    q3_structure: d.q3_structure_not_symptom, q4_everyone_changes: d.q4_survives_everyone_changing,
    stranger_could_follow: chain?.data.stranger_could_follow, points_same_way_as_draft: whys?.data.points_same_way_as_draft,
    mistake_one_dramatic_conversation: d.mistake_one_dramatic_conversation, mistake_describes_person: d.mistake_describes_person,
    mistake_missing_links: d.mistake_missing_links, mistake_secret_recommendation: d.mistake_secret_recommendation,
    mistake_too_broad: d.mistake_too_broad, mistake_opinions_as_contradictions: d.mistake_opinions_as_contradictions,
    truth_check_done: d.truth_check_done, issues: (issues?.rows.issues || []).filter(r => !r.withdrawn).map(r => r.data),
  });
  if (notReady.length) refuse('rule', `L5 Your Anchor is not ready to lock. Not ready: ${notReady.join('; ')}.`);
  const l4 = (await missionGaps(ctx, owner, 'M2')).filter(g => g.rule === 'L4');
  if (l4.length) refuse('rule', `L4 ${l4[0].message}`, { gaps: l4 });
  const view = await V.lock(ctx, owner.id, { declaration: declaration.trim() });
  return { ...view, notice: COPY.lockNotice };
}

// L11: only the owner freezes, only on Held with a complete chain, with the typed declaration. L13: on Did not hold
// the owner writes a Failure Note instead; that is always allowed.
export async function freezeWorkflow(ctx, owner, { declaration }) {
  const m = await missionRow(ctx, owner, 'M4');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M4'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage('M4'));
  const r = await D.testResult(ctx, owner.id);
  if (r.result !== 'Held') {
    const why = r.result === 'Did not hold' ? ' Your log says “Did not hold”: write a Failure Note instead.'
      : r.result ? ` Your log says “${r.result}”.` : ' Your Test Log is not complete yet.';
    refuse('rule', `L11 A freeze needs the result Held: no rescues, extra effort, workarounds or reappearances across at least ${r.minRuns} real runs.${why}`);
  }
  if (!r.chainComplete) {
    const missing = [!r.chain.bottleneck && 'a proven bottleneck (Named, with at least two incidents)', !r.chain.versionB && 'Version B written in full', !r.chain.realRuns && `${r.minRuns} real runs`].filter(Boolean);
    refuse('rule', `L11 The chain is not complete. Missing: ${missing.join('; ')}.`);
  }
  const workflow = (await Promise.all(WORKFLOW.map(id => find(ctx, owner.id, id, null)))).filter(Boolean);
  if (workflow.some(x => x.pinnedBy !== r.testId)) refuse('rule', `L11 L9 Your workflow changed after test ${r.testId}, so the test restarted. Log runs on the new version first.`);
  if (!sameSentence(declaration, COPY.freezeDeclaration)) refuse('input', `L11 Type the declaration: “${COPY.freezeDeclaration}”`);
  await write(ctx, owner, RECORDS['M4-G'], null, async rec => { rec.data = { ...rec.data, freeze_declaration: declaration.trim(), chain_complete: true }; return {}; });
  return V.freeze(ctx, owner.id);
}

// L22 (M5-Q7): only the owner makes the card Official, only on the seat result "Seat decided without me" (at least
// three real decisions and at least one without the owner), with the typed declaration. The server stamps the time.
// L22: the Seat Cards and the result are then read-only; a later change is a dated decision.
export async function makeCardOfficial(ctx, owner, { declaration }) {
  const m = await missionRow(ctx, owner, 'M5');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M5'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage('M5'));
  const h = await D.handover(ctx, owner.id);
  if (h.seat_result !== SEAT_DECIDED)
    refuse('rule', `L22 A card is made Official only on the seat result “${SEAT_DECIDED}”: at least three real decisions, and at least one without you. `
      + (h.seat_result ? `Your logs say “${h.seat_result}”. Choose Adjusted or Withdrawn, or keep testing.` : 'Your logs and your result are not complete yet.'));
  if (!sameSentence(declaration, COPY.officialDeclaration)) refuse('input', `L22 Type the declaration: “${COPY.officialDeclaration}”`);
  if ((await find(ctx, owner.id, 'M5-C', null))?.lock) refuse('rule', 'Your Seat Card is Official already.');
  const official = RECORDS['M5-H'].fields.find(f => f.name === 'card_status').choices.find(c => c.startsWith('Official'));
  const at = nowIso(ctx);
  await write(ctx, owner, RECORDS['M5-H'], null, async rec => { rec.data = { ...rec.data, card_status: official, official_declaration: declaration.trim(), official_timestamp: at }; return {}; });
  return V.makeOfficial(ctx, owner.id, at);
}

// L32, L33: only the owner freezes the baseline, once everything before it is complete and the evidence stack passes,
// by typing the declaration (no signature, DEC-3). The number is copied from the NPR Calculation and frozen with the
// records behind it (versions.freezeBaseline). After a coach-directed reissue the next freeze is version 2 (L34).
export async function freezeBaseline(ctx, owner, { declaration }) {
  const m = await missionRow(ctx, owner, 'M7');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M7'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage('M7'));
  const h = await find(ctx, owner.id, 'M7-H', null);
  if (h?.lock) refuse('rule', `L34 Your baseline is frozen already. ${COPY.baselineFrozen.replace(/^Your baseline is frozen\. /, '')}`);
  const gaps = (await missionGaps(ctx, owner, 'M7')).filter(g => !['M7-H', 'M7-I'].includes(g.recordId));
  if (gaps.length) refuse('rule', `L32 Your baseline cannot be frozen yet. ${gaps.slice(0, 3).map(g => g.message).join(' ')}${gaps.length > 3 ? ` And ${gaps.length - 3} more.` : ''}`, { gaps });
  if (!sameSentence(declaration, COPY.baselineDeclaration)) refuse('input', `L33 Type the declaration: “${COPY.baselineDeclaration}”`);
  const npr = (await find(ctx, owner.id, 'M7-E', null)).data.npr_percent, at = nowIso(ctx);
  const no = (h?.locks || []).filter(l => l.kind === 'baseline').length + 1;
  await write(ctx, owner, RECORDS['M7-H'], null, async rec => {
    rec.data = { ...rec.data, baseline_version_no: no, verified_npr: npr, evidence_snapshot_id: `BS${no}-${owner.id}-${at}`, freeze_declaration: declaration.trim(), freeze_timestamp: at, status: 'Frozen' };
    return {};
  });
  return V.freezeBaseline(ctx, owner.id, at);
}

// L34: after the freeze a genuine error gets a dated correction note beside the number: the error, the evidence and its
// effect. The number is never edited. It is the one thing that stays open after the freeze, a resubmission included
// (R9); the server dates it. No names and no amounts: flagged, never blocked.
const NOTE = { fields: [['genuine_error', ['money_figure', 'private_name', 'verdict_word']], ['evidence', ['money_figure', 'private_name']], ['effect', ['money_figure', 'private_name']]]
  .map(([name, flags]) => ({ name, scan_for_flags: true, flags })) };
export async function addCorrectionNote(ctx, owner, a) {
  const m = await missionRow(ctx, owner, 'M7');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M7'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage('M7'));
  const h = await find(ctx, owner.id, 'M7-H', null);
  if (h?.lock?.kind !== 'baseline') refuse('rule', 'L34 ' + COPY.correctionBeforeFreeze);
  const note = {};
  for (const [k, what] of [['genuine_error', 'the genuine error'], ['evidence', 'the evidence'], ['effect', 'its effect on the number']]) {
    if (typeof a[k] !== 'string' || !a[k].trim()) refuse('input', `L34 Write ${what}.`);
    note[k] = a[k].trim();
  }
  const notes = h.data.correction_notes || [], at = nowIso(ctx);
  const n = { no: notes.length + 1, date: istDate(ctx.now()), ...note, flags: scan(NOTE, note, { privateNames: await privateNames(ctx, owner.id) }), at, by: ctx.user.id };
  await ctx.store.update('hk_records', h.id, { data: { ...h.data, correction_notes: [...notes, n] }, updatedAt: at });
  return n;
}

// P24, L43, L45: only the owner locks the sheet and card together, once the baseline is frozen, the gate says go and
// both are complete, by typing the declaration (no signature, DEC-3). The statement and the gate lock with them.
export async function lockInitiative(ctx, owner, { declaration }) {
  const m = await missionRow(ctx, owner, 'M9');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M9'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage('M9'));
  if (D.lockedSheet(await find(ctx, owner.id, 'M9-D', null))) refuse('rule', 'L46 Your sheet and card are locked already. A change is a dated note on the number.');
  if (!D.frozen(await find(ctx, owner.id, 'M7-H', null))) refuse('rule', 'P24 You can lock your numbers only once your baseline is frozen (Mission 7).');
  const decision = (await find(ctx, owner.id, 'M9-C', null))?.data.decision;
  if (decision !== 'Go') refuse('rule', decision === 'Not yet' ? 'L43 The gate said not yet, so the sheet waits: not locked and not rewritten.' : 'L43 Answer the gate first: only “Go” lets you lock.');
  const gaps = (await missionGaps(ctx, owner, 'M9')).filter(g => V.INITIATIVE.includes(g.recordId) && !g.lockGap);
  if (gaps.length) refuse('rule', `L45 Your sheet and card are not ready to lock. ${gaps.slice(0, 3).map(g => g.message).join(' ')}${gaps.length > 3 ? ` And ${gaps.length - 3} more.` : ''}`, { gaps });
  if (!sameSentence(declaration, COPY.lockDeclaration)) refuse('input', `L45 Type the declaration: “${COPY.lockDeclaration}”`);
  const at = nowIso(ctx);
  await write(ctx, owner, RECORDS['M9-D'], null, async rec => { rec.data = { ...rec.data, lock_declaration: declaration.trim(), lock_timestamp: at, status: 'Locked' }; return {}; });
  await write(ctx, owner, RECORDS['M9-E'], null, async rec => { rec.data = { ...rec.data, locked_with_sheet: true }; return {}; });
  return V.lockInitiative(ctx, owner.id, at);
}

// L46: after the lock a number changes only by a dated note (what and why), the server's date; the value is never
// edited. Flagged like any text (no names, no amounts), never blocked.
const SHEET_NOTE = { fields: [['what', ['money_figure', 'private_name', 'verdict_word']], ['why', ['money_figure', 'private_name', 'verdict_word']]].map(([name, flags]) => ({ name, scan_for_flags: true, flags })) };
export async function addSheetNote(ctx, owner, a) {
  const m = await missionRow(ctx, owner, 'M9');
  if (m.state === 'Locked') refuse('rule', lockedMessage('M9'));
  if (UNDER_REVIEW.includes(m.state)) refuse('rule', reviewMessage('M9'));
  const d = await find(ctx, owner.id, 'M9-D', null);
  if (!D.lockedSheet(d)) refuse('rule', 'L46 A dated note is for after the lock. Before it, change the sheet itself.');
  const row = (d.rows.numbers || []).find(r => !r.withdrawn && r.data.kind === a.kind);
  if (!row) refuse('input', `Which number? ${D.KINDS.join(', ')}.`);
  const note = {};
  for (const [k, what] of [['what', 'what the note says'], ['why', 'why']]) {
    if (typeof a[k] !== 'string' || !a[k].trim()) refuse('input', `L46 Write ${what}.`);
    note[k] = a[k].trim();
  }
  const at = nowIso(ctx), notes = row.data.dated_notes || [];
  const n = { no: notes.length + 1, kind: a.kind, date: istDate(ctx.now()), ...note, flags: scan(SHEET_NOTE, note, { privateNames: await privateNames(ctx, owner.id) }), at, by: ctx.user.id };
  row.data = { ...row.data, dated_notes: [...notes, n] };
  await ctx.store.update('hk_records', d.id, { rows: d.rows, updatedAt: at });
  return n;
}

/* ---------------- the owner's home ---------------- */
// The mission the owner is working on: the first in scope that is not Confirmed.
export async function home(ctx, owner) {
  const all = await missionsOf(ctx, owner);
  const current = all.find(m => IN_SCOPE.includes(m.missionId) && m.state !== 'Confirmed') || all.find(m => !IN_SCOPE.includes(m.missionId));
  if (!current) return { missionId: 'M9', name: missionOf('M9').name, state: 'Confirmed', final: false, nextAction: COPY.programmeEnded, missing: [], resubmissionDueOn: null, // the end:
    marked: [], standbyUntil: null, canSubmit: false, canResubmit: false }; // M9-N Confirmed ends the programme window, and nothing opens after it
  const out = { missionId: current.missionId, name: missionOf(current.missionId).name, state: current.state, final: !!current.final };
  const today = istDate(ctx.now());
  if (!IN_SCOPE.includes(current.missionId)) return { ...out, nextAction: `${name(current.missionId)} is not in the app yet.`, missing: [] };
  const due = resubmissionDue(current);
  const missing = ['Open', 'Needs resubmission'].includes(current.state) && !current.final
    ? await missionGaps(ctx, owner, current.missionId, { standbyUsed: !!current.standbyUsedAt }) : [];
  const blocking = missing.filter(g => !g.noteResolves); // a note to the coach resolves the rest (D4-3)
  const nextAction =
    current.state === 'Open' ? (blocking.length ? `Complete ${name(current.missionId)}: ${blocking.length} to do.` : `Submit ${name(current.missionId)} for review.`)
    : UNDER_REVIEW.includes(current.state) ? 'Your coach is reviewing your work.'
    : current.final || today > due ? 'Your coach and the programme team will talk to you about what happens next.'
    : `Fix what your coach marked and resubmit by ${due}.`;
  const marked = current.state === 'Needs resubmission' ? [...await markedRecords(ctx, current)].map(id => ({ recordId: id, title: RECORDS[id]?.title ?? id })) : [];
  return { ...out, nextAction, missing, resubmissionDueOn: due, marked, standbyUntil: current.standbyUntil, canSubmit: current.state === 'Open' && !blocking.length,
    canResubmit: current.state === 'Needs resubmission' && !current.final && today <= due && !blocking.length };
}

