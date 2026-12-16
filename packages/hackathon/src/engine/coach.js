// Coach confirmation records (Deliverable 4: K1 to K11), the coach's queue and review data, and the patterns view.
// One coach record per submission (R3). Only the owner's assigned coach writes it (K4, L16); the owner never does.
//
//   hk_coach_records: { submissionId, ownerId, cohortId, coachId, missionId, recordCode, submissionNo, checks,
//     status, coachFeedback, feedbackFlags, resubmissionCount, lockVerified, minutes, startedAt, decidedAt,
//     confirmedAt, updatedAt }
//
// A status, once saved, is final for that submission (HK-20): the mission has moved on. Afterwards only the minutes
// and, on M2-G, "lock verified" (ticked after the owner locks the Anchor) can be added.
import { refuse, istDate, addDays, isWorkingDay, workingDaysBetween } from '@diamond/core/lib/util.js';
import { COACH_COMMON_FIELDS, COACH_OUTCOME_LABELS, COACH_STATUS_VALUES } from '../config/generated/coach-records.js';
import { RECORDS, IN_SCOPE, SELF_CHECKS, MISSIONS } from '../config/programme.js';
import { setting } from '../config/settings.js';
import { COPY } from '../config/copy.js';
import { filled, isYes, isNo } from './fields.js';
import { ADVICE } from './flags-custom/B3L1.js';
import { scan } from './flags.js';
import { nowIso, reach } from './access.js';
import { find, privateNames, publicDef, readable, resolve } from './records.js';
import * as M from './missions.js';
import * as D from './derived.js';
import * as V from './versions.js';
import * as CI from './checkin.js';
import { STAGES as SC_STAGES } from './scorecard.js';

// The owner's side of the scorecard, which the coach alone fills since HK-55: never evidence for a check.
const OWNER_SCORECARD = ['SCORECARD.self_score', 'SCORECARD.evidence_links', 'SCORECARD.coach_score'];

const DENY = 'Not found, or this owner is not assigned to you.';
const UNDER_REVIEW = ['Submitted', 'Resubmitted'];
const outcomeLabel = (c, v) => (c.choices.includes('fix') ? COACH_OUTCOME_LABELS.pass_fix : COACH_OUTCOME_LABELS.pass_flag)[c.choices.indexOf(v)] ?? v;

// The submission a coach call is about, and its owner, reached through access.reach (K4: assigned coach only).
export async function submissionFor(ctx, submissionId, what) {
  const sub = submissionId ? await ctx.store.get('hk_submissions', submissionId) : null;
  if (!sub) refuse('assign', DENY);
  return { sub, owner: await reach(ctx, sub.ownerId, { content: true, what, ref: sub.id }) };
}

/* ---------------- writing the coach record ---------------- */
async function open(ctx, owner, sub) {
  const found = await M.coachRecordOf(ctx, sub.id);
  if (found) return found;
  const m = await M.missionRow(ctx, owner, sub.missionId);
  if (m.lastSubmissionId !== sub.id || !UNDER_REVIEW.includes(m.state)) refuse('rule', 'This submission is not waiting for a review.');
  const def = M.coachDef(sub.missionId), at = nowIso(ctx);
  return ctx.store.insert('hk_coach_records', {
    submissionId: sub.id, ownerId: owner.id, cohortId: owner.cohortId, coachId: ctx.user.id, missionId: sub.missionId, recordCode: def.record,
    submissionNo: sub.submissionNo, checks: {}, status: null, coachFeedback: null, feedbackFlags: [],
    resubmissionCount: sub.submissionNo - 1, // K5, R3: system-managed, never typed
    lockVerified: def.record === 'M2-G' ? false : null, minutes: 0, startedAt: at, decidedAt: null, confirmedAt: null, updatedAt: at,
  });
}

export async function startReview(ctx, owner, sub) {
  return present(await open(ctx, owner, sub));
}

const AFTER_STATUS = ['lockVerified', 'minutes'];

export async function saveCoachRecord(ctx, owner, sub, a) {
  const def = M.coachDef(sub.missionId), cr = await open(ctx, owner, sub);
  const given = k => a[k] !== undefined && a[k] !== null;
  if (cr.status && ['checks', 'status', 'coachFeedback'].some(given))
    refuse('rule', `${def.record} is complete: its status was saved on ${istDate(Date.parse(cr.decidedAt))}. A submission has one coach record.`);
  const next = { ...cr, checks: { ...cr.checks } };

  for (const [name, v] of Object.entries(a.checks || {})) {
    const c = def.checks.find(x => x.name === name);
    if (!c) refuse('input', `${def.record} has no check “${name}”.`);
    if (!c.choices.includes(v)) refuse('input', `${c.label}: choose ${c.choices.map(x => outcomeLabel(c, x)).join(' or ')}.`);
    next.checks[name] = v;
  }
  if (next.checks.scorecard_confirmed === 'pass' && a.checks?.scorecard_confirmed) { // SC-S10, the M3-H hint: Pass needs the card Agreed
    const card = await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage: 'checkpoint_1' });
    if (card?.status !== 'Agreed') refuse('rule', 'SC-S10 Score all six parameters on the Checkpoint 1 scorecard before you mark it confirmed.');
  }
  if (given('coachFeedback')) { // K8: plain facts; staff names and money are flagged, never blocked (F1)
    if (typeof a.coachFeedback !== 'string') refuse('input', 'Your feedback is text.');
    const field = COACH_COMMON_FIELDS.find(f => f.name === 'coach_feedback');
    next.coachFeedback = a.coachFeedback.trim() || null;
    next.feedbackFlags = scan({ fields: [field] }, { coach_feedback: a.coachFeedback }, { privateNames: await privateNames(ctx, owner.id) });
  }
  if (given('minutes')) {
    if (!Number.isInteger(a.minutes) || a.minutes < 0 || a.minutes > 600) refuse('input', 'Minutes: a whole number from 0 to 600.');
    next.minutes = a.minutes;
  }
  if (given('lockVerified')) {
    if (def.record !== 'M2-G') refuse('input', 'Only the Mission 2 coach record has “lock verified”.');
    const anchor = await find(ctx, owner.id, 'M2-F', null);
    if (a.lockVerified === true && anchor?.lock?.kind !== 'lock') refuse('rule', 'Tick “lock verified” after the owner locks the Anchor with the typed declaration.');
    next.lockVerified = a.lockVerified === true;
  }

  if (given('status')) {
    if (!COACH_STATUS_VALUES.includes(a.status)) refuse('input', `Status: ${COACH_STATUS_VALUES.join(' or ')}.`);
    const open = def.checks.filter(c => !next.checks[c.name]);
    if (open.length) refuse('rule', `K1 Answer every check before you save a status. Not answered: ${open.map(c => c.label).join('; ')}.`);
    const fixes = def.checks.filter(c => next.checks[c.name] === 'fix'), flags = def.checks.filter(c => next.checks[c.name] === 'flag');
    if (a.status === 'Confirmed' && fixes.length)
      refuse('rule', `K2 Confirmed needs no check marked “Needs fixing”. Marked: ${fixes.map(c => c.label).join('; ')}. A flag does not stop a confirmation.`);
    if (a.status === 'Needs resubmission') {
      if (!fixes.length && !flags.length) refuse('rule', 'K3 Needs resubmission needs at least one check marked “Needs fixing” or “Flag”.');
      if (!filled(next.coachFeedback)) refuse('rule', 'K3 R5 Write your feedback to the owner before you ask for a resubmission: plain facts about the evidence.');
    }
    const at = nowIso(ctx);
    Object.assign(next, { status: a.status, decidedAt: at, confirmedAt: a.status === 'Confirmed' ? at : null });
  }
  next.updatedAt = nowIso(ctx);
  const { id, ...patch } = next;
  await ctx.store.update('hk_coach_records', cr.id, patch);
  if (given('status')) await M.decided(ctx, owner, sub, a.status); // P13: Confirmed opens the next mission
  return present({ ...next, id: cr.id });
}

export const present = cr => cr && { ...cr };

// D4-4: the owner sees the status, the feedback and which checks were marked; coach hints stay with the coach.
export function ownerView(cr) {
  if (!cr?.status) return null;
  const def = M.coachDef(cr.missionId), sees = setting('coachRecord.ownerSees');
  return {
    recordCode: cr.recordCode, submissionNo: cr.submissionNo, decidedAt: cr.decidedAt,
    ...(sees.includes('status') ? { status: cr.status } : {}),
    ...(sees.includes('feedback') ? { feedback: cr.coachFeedback } : {}),
    ...(sees.includes('checkOutcomes') ? { marked: def.checks.filter(c => ['fix', 'flag'].includes(cr.checks[c.name]))
      .map(c => ({ name: c.name, label: c.label, outcome: cr.checks[c.name], outcomeLabel: outcomeLabel(c, cr.checks[c.name]) })) } : {}),
  };
}

// D4-2: the coach sees an extra attempt the admin granted, with its reason, on the owner and in the queue.
const extra = m => m.extraAttempt ? { at: m.extraAttempt.at, reason: m.extraAttempt.reason, dueOn: m.extraAttempt.dueOn } : null;

/* ---------------- the coach's queue (HK-2: a target, shown, never enforced) ---------------- */
const addWorkingDays = (d, n) => { let c = d, k = 0; while (k < n) { c = addDays(c, 1); if (isWorkingDay(c)) k++; } return c; };

export async function queue(ctx) {
  const today = istDate(ctx.now()), target = setting('coach.reviewTargetWorkingDays'), items = [];
  for (const owner of (await ctx.store.find('hk_owners', { coachId: ctx.user.id })).filter(o => !o.erasedAt)) {
    for (const m of await M.missionsOf(ctx, owner)) {
      if (!UNDER_REVIEW.includes(m.state)) continue;
      const sub = await ctx.store.get('hk_submissions', m.lastSubmissionId), cr = await M.coachRecordOf(ctx, sub.id);
      const submittedOn = istDate(Date.parse(sub.submittedAt)), dueBy = addWorkingDays(submittedOn, target);
      items.push({
        submissionId: sub.id, ownerId: owner.id, business: owner.business, missionId: m.missionId, missionName: M.missionOf(m.missionId).name,
        round: sub.submissionNo, submittedAt: sub.submittedAt, submittedOn, workingDaysWaiting: workingDaysBetween(addDays(submittedOn, 1), today),
        targetWorkingDays: target, dueBy, overdue: today > dueBy, started: !!cr, hasNote: !!sub.ownerNoteToCoach, standby: !!sub.standbyId,
        extraAttempt: extra(m),
      });
    }
  }
  return items.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)); // oldest first
}

// Each owner against the cohort calendar (HK-7, a pace guide only), with standby used, the resubmission clock and the
// check-in alert (HK-1). An admin sees every owner.
export async function owners(ctx) {
  const out = [], today = istDate(ctx.now());
  for (const o of (await ctx.store.find('hk_owners', ctx.role === 'admin' ? {} : { coachId: ctx.user.id })).filter(o => !o.erasedAt)) {
    const all = await M.missionsOf(ctx, o), cohort = await ctx.store.get('hk_cohorts', o.cohortId);
    const current = all.find(m => IN_SCOPE.includes(m.missionId) && m.state !== 'Confirmed') || null;
    const window = current && cohort?.calendar?.find(c => c.mission === current.missionId);
    out.push({ ownerId: o.id, business: o.business, city: o.city, cohortId: o.cohortId, cohort: cohort?.name ?? null, status: o.status, checkinAlert: (await CI.status(ctx, o)).alert,
      current: current && { missionId: current.missionId, state: current.state, final: !!current.final, standbyUntil: current.standbyUntil, standbyUsed: !!current.standbyUsedAt,
        resubmissionDueOn: M.resubmissionDue(current), extraAttempt: extra(current), calendar: window ? { from: window.from, to: window.to, behind: today > window.to } : null },
      missions: all.map(m => ({ missionId: m.missionId, state: m.state, final: !!m.final })) });
  }
  return out;
}

// One owner's file for the coach (and the admin, logged): missions, what is missing, scorecards, check-ins, reviews.
export async function ownerFile(ctx, owner) {
  const missions = (await M.missionsOf(ctx, owner)).map(m => ({ ...M.stationOf(m.missionId), state: m.state, final: !!m.final,
    standbyUntil: m.standbyUntil, resubmissionDueOn: M.resubmissionDue(m), submittedAt: m.submittedAt, confirmedAt: m.confirmedAt, extraAttempt: extra(m) }));
  const subs = await ctx.store.find('hk_submissions', { ownerId: owner.id });
  const reviews = [];
  for (const s of subs) { const cr = await M.coachRecordOf(ctx, s.id); reviews.push({ submissionId: s.id, missionId: s.missionId, submissionNo: s.submissionNo, submittedAt: s.submittedAt, status: cr?.status ?? null, decidedAt: cr?.decidedAt ?? null }); }
  const cohort = await ctx.store.get('hk_cohorts', owner.cohortId);
  return {
    owner: { id: owner.id, business: owner.business, city: owner.city, enrolledAt: owner.enrolledAt, status: owner.status },
    cohort: cohort && { id: cohort.id, name: cohort.name, startDate: cohort.startDate, calendar: cohort.calendar || [] },
    missions, current: await M.home(ctx, owner), checkins: await CI.status(ctx, owner),
    scorecards: (await ctx.store.find('hk_scorecards', { ownerId: owner.id })).filter(c => SC_STAGES.includes(c.stage)) // HK-55: no baseline
      .map(c => ({ stage: c.stage, status: c.status === 'Agreed' ? 'Agreed' : 'Draft', agreedAt: c.agreedAt ?? null })),
    reviews: reviews.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1)),
  };
}

/* ---------------- the review screen's data (K10, F5, F9, F11, S6) ---------------- */
// The spec's app_hint tells the app what to put beside a check ("Show the count of…"); the screen already does. The
// coach reads it as where to look: "Show" becomes "Look at", and field names read as their labels (readable).
export const coachHint = h => h && readable(h.replace(/\bShow:/g, 'Look for:').replace(/\bShow\b/g, 'Look at').replace(/^As (Q\d)\.$/, 'As for $1.'));

// F9: the coach-only prompts the system raises, from what was submitted. `owner: true` marks the ones the owner
// also sees on their own screen.
function prompts(byRecord) {
  const out = [];
  for (const v of byRecord['M3-B'] || []) if (v.data.trace_method === 'Memory only')
    out.push({ key: 'memory_only', recordId: 'M3-B', instance: v.instance, fields: ['trace_method'], message: `Order ${v.instance} was traced from memory only. ${COPY.memoryOnly}` });
  const runs = (byRecord['M4-E'] || []).flatMap(v => v.rows.test_log || []).filter(r => !r.withdrawn);
  for (const r of runs) if (r.backDated)
    out.push({ key: 'back_dated', recordId: 'M4-E', code: r.code, fields: ['log_date', 'entry_timestamp'], message: `${r.code} was saved on ${istDate(Date.parse(r.data.entry_timestamp))}, a later day than its log date, ${r.data.log_date}.` });
  for (const r of runs) if (isYes(r.data.owner_rescue) && isYes(r.data.escalated_by_condition))
    out.push({ key: 'rescue_and_escalation', recordId: 'M4-E', code: r.code, owner: true, fields: ['owner_rescue', 'escalated_by_condition'], message: `${r.code}: ${COPY.rescueAndEscalation}` });
  const broke = r => ['owner_rescue', 'escalated_by_condition', 'extra_effort', 'workaround_seen', 'bottleneck_reappeared'].some(k => isYes(r.data[k]));
  if (runs.length && !runs.some(broke)) out.push({ key: 'clean_log', recordId: 'M4-E', owner: true, fields: ['owner_rescue'], message: COPY.cleanLog });
  out.push(...chairPrompts(byRecord), ...truthPrompts(byRecord), ...freezePrompts(byRecord), ...cadencePrompts(byRecord), ...climbPrompts(byRecord));
  return out;
}

// F14: Mission 6's coach-only prompts. A proof date changed after the day the point was first saved (L27); a date no
// document backs; an instance not paid for yet, and a stable flow on other evidence: the coach decides both.
function truthPrompts(byRecord) {
  const out = [];
  for (const v of byRecord['M6-C'] || []) if (isNo(v.data.completed))
    out.push({ key: 'not_completed', recordId: 'M6-C', instance: v.instance, fields: ['completed'], message: `Instance ${v.instance}: ${COPY.notCompleted}` });
  for (const v of byRecord['M6-D'] || []) {
    const rows = (v.rows.points || []).filter(r => !r.withdrawn);
    for (const r of rows.filter(D.changedLater))
      out.push({ key: 'proof_date_changed', recordId: 'M6-D', instance: v.instance, code: r.data.point, fields: ['real_date', 'proof_reference'],
        message: `Instance ${v.instance}, ${r.data.point}: the date or document number was changed on a later day than the point was first saved.` });
    const open = rows.filter(r => !D.proven(r.data)).map(r => r.data.point).filter(Boolean);
    if (open.length) out.push({ key: 'not_proven', recordId: 'M6-D', instance: v.instance, fields: ['date_proven', 'missing_paper'], message: `Instance ${v.instance}: no document backs ${open.join(', ')}. ${COPY.notProven}` });
  }
  for (const v of byRecord['M6-A'] || []) for (const r of (v.rows.candidates || []).filter(r => !r.withdrawn && r.data.stabilised_basis === 'Other evidence'))
    out.push({ key: 'other_evidence', recordId: 'M6-A', code: r.code, fields: ['stabilised_basis'], message: `Candidate ${r.code} is stable on other evidence. ${COPY.otherEvidence}` });
  return out;
}
// F14, L30 and his app hints for M7-J: an exclusion for a reason not on the list and a set of fewer than five (L30);
// each leak's count against the records it ties to; a threat rank that differs from the frequency rank, with its
// reason; a trusted person of the type "Other" (L36).
function freezePrompts(byRecord) {
  const one = id => byRecord[id]?.[0] || null, live = (v, t) => (v?.rows[t] || []).filter(r => !r.withdrawn), out = [];
  const set = one('M7-A'), rows = live(set, 'instances');
  for (const r of rows.filter(r => r.data.exclusion_reason === 'Other'))
    out.push({ key: 'unlisted_exclusion', recordId: 'M7-A', code: r.code, fields: ['exclusion_reason'],
      message: `Instance ${r.code} (${r.data.instance_ref}) is left out for a reason not on the list. Leaving an order out because it looks poor is cherry-picking, and skipping breaks the baseline set.` });
  if (rows.length && rows.length < 5)
    out.push({ key: 'set_under_five', recordId: 'M7-A', fields: ['set_size_reason', 'selection_rule_confirmed'], message: `The set has ${rows.length} instances, fewer than five: “${set.data.set_size_reason ?? ''}”.` });
  for (const r of live(one('M7-C'), 'leaks')) {
    const links = r.data.linked_ids || [];
    out.push({ key: 'leak_links', recordId: 'M7-C', code: r.code, fields: ['count', 'linked_ids'],
      message: `${r.code}: a count of ${r.data.count ?? '–'}, tied to ${links.length} record${links.length === 1 ? '' : 's'} (${links.join(', ')}), ${r.data.instances_affected ?? 0} of them instances of the set.` });
  }
  for (const r of live(one('M7-D'), 'patterns').filter(r => r.data.frequency_rank != null && r.data.threat_rank !== r.data.frequency_rank))
    out.push({ key: 'rank_differs', recordId: 'M7-D', code: r.data.leak_id, fields: ['threat_rank', 'rank_reason'],
      message: `${r.data.leak_id}: threat rank ${r.data.threat_rank}, frequency rank ${r.data.frequency_rank}. ${filled(r.data.rank_reason) ? `The reason: “${r.data.rank_reason}”.` : 'No reason given.'}` });
  if (one('M7-I')?.data.person_type === 'Other')
    out.push({ key: 'trusted_person', recordId: 'M7-I', fields: ['person_type'], message: 'The trusted person is of the type “Other”: check it is not a member of staff and not the coach (L36).' });
  return out;
}

// F14 and his app hints for M8-H: back-dated deviations; a step-in for a reason other than "condition met", with the part
// that failed; a quiet loop that ran; the closed-on-time count per loop; the operational share and the recurring category.
function cadencePrompts(byRecord) {
  const one = id => byRecord[id]?.[0] || null, live = (v, t) => (v?.rows[t] || []).filter(r => !r.withdrawn), out = [];
  const log = live(one('M8-E'), 'deviation_log'), f = one('M8-F'), g = one('M8-G');
  for (const r of log.filter(r => r.backDated))
    out.push({ key: 'back_dated', recordId: 'M8-E', code: r.code, fields: ['observed_at'], message: `${r.code} was saved on ${istDate(Date.parse(r.data.entry_timestamp))}, a later day than it happened, ${istDate(Date.parse(r.data.observed_at))}.` });
  for (const r of log.filter(r => r.data.owner_involved === true && r.data.owner_reason !== 'Condition met'))
    out.push({ key: 'step_in', recordId: 'M8-E', code: r.code, fields: ['owner_involved', 'owner_reason', 'part_that_failed'],
      message: `${r.code}: you stepped in for “${r.data.owner_reason ?? 'no reason given'}”, not because the condition was met. The part that failed: ${r.data.part_that_failed ?? 'not said'}.` });
  const runs = [1, 2, 3].map(n => f?.data[`runs_loop_${n}`]), codes = (f?.data.runs_per_loop || []).map(x => x.split(':')[0]);
  for (const c of f?.data.quiet_loop_loops || [])
    out.push({ key: 'quiet_loop', recordId: 'M8-F', code: c, fields: ['quiet_loop_loops', 'quiet_loop_check'], message: `${c} ran ${runs[codes.indexOf(c)]} times and logged nothing. A quiet loop needs checking, not applause.` });
  if (codes.length) out.push({ key: 'closed_per_loop', recordId: 'M8-E', fields: ['closed', 'within_agreed_time'], message: 'Closed on time: ' + codes.map(c => {
    const rows = log.filter(r => r.data.loop_id === c);
    return `${c} ${rows.length ? `${rows.filter(r => r.data.closed === true).length} of ${rows.length}` : 'none logged'}`;
  }).join('; ') + '.' });
  if (g?.data.operational_share_percent) out.push({ key: 'operational_share', recordId: 'M8-G', fields: ['work_class', 'category'],
    message: `Operational share: ${g.data.operational_share_percent}. The category that recurs most: ${g.data.top_recurring_operational_category}.` });
  return out;
}

// F14 and his app hints for M9-N: back-dated log entries; the lock against the window's start; the strain by category
// and whether an entry met the rollback trigger. (An attempted edit of the locked sheet is added in reviewView.)
function climbPrompts(byRecord) {
  const one = id => byRecord[id]?.[0] || null, live = (v, t) => (v?.rows[t] || []).filter(r => !r.withdrawn), out = [];
  for (const [recordId, t] of [['M9-G', 'progress_log'], ['M9-H', 'strain_log']]) for (const r of live(one(recordId), t).filter(r => r.backDated))
    out.push({ key: 'back_dated', recordId, code: r.code, fields: ['entry_datetime'], message: `${r.code} was saved on ${istDate(Date.parse(r.data.entry_timestamp))}, a later day than it happened, ${istDate(Date.parse(r.data.entry_datetime))}.` });
  const d = one('M9-D'), f = one('M9-F');
  if (d?.data.lock_timestamp) out.push({ key: 'lock_before_window', recordId: 'M9-D', fields: ['lock_timestamp'],
    message: `Locked on ${istDate(Date.parse(d.data.lock_timestamp))}; ${f?.data.window_start ? `the window started on ${f.data.window_start}.` : 'the window has not started.'}` });
  const h = one('M9-H');
  if (h) {
    const rows = live(h, 'strain_log'), by = {};
    for (const r of rows) by[r.data.category] = (by[r.data.category] || 0) + 1;
    const met = rows.filter(r => r.data.rollback_condition_met === true).map(r => r.code);
    out.push({ key: 'strain_counts', recordId: 'M9-H', fields: ['category', 'once_or_pattern', 'rollback_condition_met'], message: (rows.length ? `Strain by category: ${Object.entries(by).map(([c, n]) => `${c} ${n}`).join('; ')}.` : 'No strain logged.')
      + (met.length ? ` ${met.join(', ')} met the rollback trigger.` : ' No entry met the rollback trigger.') });
  }
  return out;
}

// On the review, the hidden costs beside the owner's step-in hours (A12): hours, never priced.
function hiddenBesideStepIns(byRecord) {
  const f = byRecord['M6-F']?.[0];
  if (!f) return null;
  const rows = (f.rows.hidden_costs || []).filter(r => !r.withdrawn);
  const sum = k => rows.reduce((a, r) => a + (Number.isFinite(r.data[k]) ? r.data[k] : 0), 0);
  return {
    costs: rows.map(r => ({ code: r.code, date: r.data.cost_date ?? null, type: r.data.type ?? null, hours: r.data.hours ?? null, rupees: r.data.rupees ?? null,
      estimate: isYes(r.data.is_estimate), where: r.data.where_in_accounts ?? null, fixProposed: r.data.fix_proposed === true })),
    hours: Math.round(sum('hours') * 100) / 100, rupees: sum('rupees'), notInAccounts: rows.filter(r => r.data.where_in_accounts === 'Nowhere').length,
    stepIns: { count: f.data.owner_stepin_count ?? 0, hours: f.data.owner_stepin_hours ?? null },
  };
}

// F14: Mission 5's coach-only prompts, from what was submitted (the latest handover test's rows), on his fields (HK-71).
// M5-I's handover_chosen_well hint: the seat holder's People Role Map result with the worksheet's advice for it.
function chairPrompts(byRecord) {
  const one = id => byRecord[id]?.[0] || null, out = [];
  if (!one('M5-H') && !one('M5-G')) return out;
  const h = D.handoverFrom({ overrides: one('M5-F'), observed: one('M5-G'), result: one('M5-H') });
  if (h.overrides.length === 0 && h.observed.length > 0) // an empty override log after a week with observed decisions
    out.push({ key: 'clean_override_log', recordId: 'M5-F', fields: ['override_date'], message: COPY.cleanOverrideLog });
  const steps = h.observed.filter(r => D.STEPPED_IN.includes(r.data.decided_by));
  if (steps.length > h.overrides.length || steps.some(r => !filled(r.data.linked_override_id)))
    out.push({ key: 'unlogged_overrides', recordId: 'M5-G', fields: ['linked_override_id'], message: `Your Observed Decisions show ${steps.length} decision(s) where you stepped in, but your override log has ${h.overrides.length}. Log every step-in.` }); // B3L5's words
  for (const [recordId, rows, date] of [['M5-F', h.overrides, 'override_date'], ['M5-G', h.observed, 'obs_date']])
    for (const r of rows) if (r.backDated)
      out.push({ key: 'back_dated', recordId, code: r.code, fields: [date, 'entry_timestamp'], message: `${r.code} was saved on ${istDate(Date.parse(r.data.entry_timestamp))}, a later day than its date, ${r.data[date]}.` });
  for (const r of h.observed) if (isYes(r.data.escalated) && isNo(r.data.escalated_correctly))
    out.push({ key: 'condition_not_met', recordId: 'M5-G', code: r.code, fields: ['escalated_correctly'], message: `${r.code}: ${COPY.conditionNotMet}` });
  const e = one('M5-E')?.data;
  if (e?.announced_date && e.test_start_date && e.announced_date > e.test_start_date)
    out.push({ key: 'told_after_start', recordId: 'M5-E', fields: ['announced_date', 'test_start_date'], message: `The seat holder was told on ${e.announced_date}, after the test started on ${e.test_start_date}.` });
  const handed = one('M5-E')?.data.handover_card_id, role = (one('M5-D')?.rows.holders || []).find(r => !r.withdrawn && r.data.card_id === handed)?.data.role;
  if (ADVICE[role]) out.push({ key: 'role_map', recordId: 'M5-D', fields: ['role'], message: `${role}. ${ADVICE[role]}` });
  return out;
}

// On the review, each day of the handover test: the decisions observed beside any override the same day (08a).
function handoverByDay(byRecord) {
  const day = {}, at = d => (day[d] ||= { date: d, observed: [], overrides: [] });
  for (const v of byRecord['M5-G'] || []) for (const r of v.rows.observed_decisions || []) if (!r.withdrawn)
    at(r.data.obs_date).observed.push({ code: r.code, testId: r.testId ?? null, decision: r.data.decision, decidedBy: r.data.decided_by, backDated: !!r.backDated });
  for (const v of byRecord['M5-F'] || []) for (const r of v.rows.override_log || []) if (!r.withdrawn)
    at(r.data.override_date).overrides.push({ code: r.code, testId: r.testId ?? null, decision: r.data.decision, reason: r.data.reason, backDated: !!r.backDated });
  return Object.values(day).sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

export async function reviewView(ctx, owner, sub) {
  const def = M.coachDef(sub.missionId);
  const versions = (await Promise.all(sub.recordRefs.map(r => ctx.store.get('hk_versions', r.versionId)))).filter(Boolean);
  const byRecord = {};
  for (const v of versions) (byRecord[v.recordId] ||= []).push(v);
  for (const list of Object.values(byRecord)) list.sort((a, b) => (a.instance ?? 0) - (b.instance ?? 0));
  const one = id => byRecord[id]?.[0] || null;
  const card = sub.missionId === 'M3' ? await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage: 'checkpoint_1' }) : null;

  // Values the app works out, from what was submitted (Mission 4 reads the bottleneck Mission 3 confirmed).
  const derived = {};
  if (sub.missionId === 'M3') {
    const b = D.bottleneckFrom({ note: one('M3-F'), pairs: one('M3-E'), events: byRecord['M3-D'] || [] });
    Object.assign(derived, { 'M3-F.incident_count': b.incidentCount, 'M3-F.distinct_orders': b.distinctOrders, 'M3-F.minimum_met': b.minimumMet });
  }
  if (sub.missionId === 'M4') {
    const r = D.testResultFrom({ log: one('M4-E'), versionB: one('M4-A'), bottleneck: await D.bottleneck(ctx, owner.id) });
    for (const k of ['runs_logged', 'owner_rescue_count', 'extra_effort_count', 'workaround_count', 'bottleneck_reappeared_count', 'result']) derived['M4-F.' + k] = r[k];
    derived['M4-G.chain_complete'] = r.chainComplete;
  }
  if (sub.missionId === 'M5') { // A10: the seat result recomputed from the submitted logs (beside result_matches_log)
    const h = D.handoverFrom({ overrides: one('M5-F'), observed: one('M5-G'), result: one('M5-H') });
    for (const k of ['decisions_observed', 'decided_without_owner', 'overrides_logged', 'seat_result']) derived['M5-H.' + k] = h[k];
  }

  const evidence = ref => {
    const [rid, name] = ref.split('.');
    if (rid === 'SCORECARD') return { ref, recordId: 'M3-G', field: name, label: name, values: card ? [{ value: card[name] ?? (card.rows || []).map(r => r[name] ?? null) }] : [] };
    const f = RECORDS[rid]?.fields.find(x => x.name === name), list = byRecord[rid] || [];
    const values = f?.table
      ? list.flatMap(v => (v.rows[f.table] || []).map(r => ({ instance: v.instance, code: r.code ?? null, rowId: r.rowId, value: r.data[name] ?? null, withdrawn: !!r.withdrawn, ...(r.backDated ? { backDated: true } : {}) })))
      : list.length ? list.map(v => ({ instance: v.instance, value: v.data[name] ?? derived[ref] ?? null })) : ref in derived ? [{ instance: null, value: derived[ref] }] : [];
    return { ref, recordId: rid, field: name, label: f?.label ?? name, ...(SELF_CHECKS.includes(ref) ? { selfCheck: true, note: COPY.selfCheck } : {}), values };
  };
  const flagsOpen = versions.flatMap(v => (v.flagsOpen || []).map(f => ({ recordId: v.recordId, instance: v.instance, ...f })));
  const raised = prompts(byRecord);
  if (sub.missionId === 'M9') { // L46, F14: an attempted edit of the locked sheet or card, from the refusal log (HK-54)
    const tries = (await ctx.store.find('hk_refusals', { ownerId: owner.id })).filter(r => ['M9-D', 'M9-E'].includes(r.recordId) && (r.rules || []).includes('L46'));
    const n = tries.reduce((t, r) => t + (r.count || 1), 0);
    if (n) raised.push({ key: 'attempted_edit', recordId: 'M9-D', fields: ['status', 'dated_notes'],
      message: `An edit of the locked sheet or card was attempted ${n} time${n === 1 ? '' : 's'}, last on ${tries.map(r => r.day).sort().at(-1)}. It was refused; nothing was rewritten.` });
  }
  if (sub.missionId === 'M7') { // calculation_correct: the NPR recalculated from the submitted rows, beside the calculation (K13: never judged)
    const x = D.nprFrom({ set: one('M7-A'), costs: await find(ctx, owner.id, 'M6-F', null) }), stored = one('M7-E')?.data.npr_percent ?? null;
    raised.push({ key: 'npr_recalculated', recordId: 'M7-E', fields: ['npr_percent', 'net_kept'], message: x.npr_percent == null
      ? `It cannot be recalculated from the submitted rows: ${x.error}`
      : `Recalculated from the submitted rows with the confirmed formula: ${x.npr_percent}%, ${x.npr_percent === stored ? 'the same as the calculation.' : `but the calculation says ${stored ?? 'nothing'}%. Look again.`}` });
  }
  const cr = await M.coachRecordOf(ctx, sub.id);
  const previousSub = sub.submissionNo > 1 ? await ctx.store.one('hk_submissions', { ownerId: owner.id, missionId: sub.missionId, submissionNo: sub.submissionNo - 1 }) : null;
  const standby = sub.standbyId ? await ctx.store.get('hk_standby', sub.standbyId) : null;

  return {
    submission: { id: sub.id, missionId: sub.missionId, missionName: M.missionOf(sub.missionId).name, submissionNo: sub.submissionNo, submittedAt: sub.submittedAt,
      ownerNoteToCoach: sub.ownerNoteToCoach, noteFlags: sub.noteFlags || [] },
    owner: { id: owner.id, business: owner.business, city: owner.city },
    record: { code: def.record, title: def.title, unlocks: def.unlocks, notes: def.notes },
    standby: standby && { note: standby.note, from: standby.from, until: standby.until, notice: COPY.standbyNotPenalty }, // S6
    coachRecord: present(cr),
    previous: previousSub ? present(await M.coachRecordOf(ctx, previousSub.id)) : null,
    checks: def.checks.map(c => {
      const refs = new Set(c.evidence);
      return {
        name: c.name, label: c.label, choices: c.choices.map(v => ({ value: v, label: outcomeLabel(c, v) })), criterion: c.criterion,
        hint: coachHint(c.app_hint), note: c.note || null, answer: cr?.checks[c.name] ?? null, evidence: c.evidence.filter(r => !OWNER_SCORECARD.includes(r)).map(evidence),
        flags: flagsOpen.filter(f => refs.has(`${f.recordId}.${f.field}`)), // F5: hints, never a verdict
        prompts: raised.filter(p => p.fields.some(x => refs.has(`${p.recordId}.${x}`))), // F9
      };
    }),
    prompts: raised,
    handover: sub.missionId === 'M5' ? handoverByDay(byRecord) : null,
    hiddenCosts: sub.missionId === 'M6' ? hiddenBesideStepIns(byRecord) : null,
    baseline: sub.missionId === 'M7' ? await D.baselineView(ctx, owner.id) : null, // the number, its versions and its notes
    climb: sub.missionId === 'M9' ? await D.climbView(ctx, owner.id, istDate(ctx.now())) : null, // the sheet, the window, the logs, the result
    deviations: sub.missionId === 'M8' ? await D.deviationsBeside(ctx, await find(ctx, owner.id, 'M8-B', null), one('M8-E')) : null, // each beside its loop's version (L39)
    linked: Object.assign({}, ...await Promise.all(versions.map(v => resolve(ctx, RECORDS[v.recordId], v, true)))), // A4: links read as words
    records: versions.map(v => V.present(v, true)),
    defs: Object.fromEntries(Object.keys(byRecord).map(id => [id, publicDef(RECORDS[id])])), // labels for the records, from the config
  };
}

/* ---------------- patterns (K9, V9) ---------------- */
// Per check, how many reviews in the cohort marked it fix or flag, and the open flags by kind (F5). No owner names,
// no ids and nothing from private fields: only counts.
export async function patterns(ctx, { cohortId, missionId }) {
  const def = M.coachDef(missionId);
  if (!def) refuse('input', `There is no coach record for ${missionId}.`);
  if (!(await ctx.store.get('hk_cohorts', cohortId))) refuse('assign', 'There is no such cohort.');
  if (ctx.role === 'coach' && !(await ctx.store.find('hk_owners', { coachId: ctx.user.id, cohortId })).length) refuse('assign', 'You coach no one in this cohort.');
  const decided = (await ctx.store.find('hk_coach_records', { cohortId, missionId })).filter(r => r.status);
  const flags = {};
  for (const s of await ctx.store.find('hk_submissions', { cohortId, missionId }))
    for (const ref of s.recordRefs) for (const f of (await ctx.store.get('hk_versions', ref.versionId))?.flagsOpen || []) flags[f.key] = (flags[f.key] || 0) + 1;
  const count = (c, v) => decided.filter(r => r.checks[c.name] === v).length;
  return {
    cohortId, missionId, missionName: MISSIONS.find(m => m.id === missionId).name, recordCode: def.record, reviews: decided.length,
    checks: def.checks.map(c => ({ name: c.name, label: c.label, criterion: c.criterion, fix: count(c, 'fix'), flag: count(c, 'flag') })),
    flags: Object.entries(flags).map(([key, n]) => ({ key, count: n })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key)),
  };
}

/* ---------------- for the admin (R2, R4, D4-2) ---------------- */
// Owners whose mission cannot move on in the app: the one resubmission is used and a fix remains, or the window
// closed. The admin may grant one extra attempt per mission (D4-2); after that, the programme team talks to them.
export async function resubmissionCases(ctx) {
  const today = istDate(ctx.now()), out = [];
  for (const m of await ctx.store.find('hk_missions', { state: 'Needs resubmission' })) {
    const due = M.resubmissionDue(m);
    if (!m.final && today <= due) continue;
    const o = await ctx.store.get('hk_owners', m.ownerId);
    if (o.erasedAt) continue;
    out.push({ ownerId: o.id, business: o.business, cohortId: o.cohortId, coachId: o.coachId, missionId: m.missionId,
      rule: m.final ? 'R4' : 'R2', final: !!m.final, resubmissionDueOn: due, feedbackAt: m.feedbackAt, extraAttempt: extra(m) });
  }
  return out;
}

