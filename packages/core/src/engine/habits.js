// The weekly habit loop (Stage 6): Monday bandwidth check and one if-then plan, Tuesday to Thursday one tiny
// action a day, Friday evidence upload and two retrieval questions. Five habit tasks, 1 point each, capped at 5,
// written as one "Habit week" points entry when the week closes (Component 9).
import { HABIT, RETRIEVAL, MONTH_STEP, MONTH_THEMES, bandwidthResult } from '../config/habits.js';
import { POINTS, STEPS } from '../config/programme.js';
import { refuse, addDays, mondayOf, weekday, programmeMonth, diffDays } from '../lib/util.js';
import { today, nowIso } from './core.js';

export function habitCount(w) {
  if (!w) return 0;
  if (w.pause) return POINTS.habitWeekCap; // a pause week still earns that week's habit points (Stage 6 §2)
  const t = w.tiny || {};
  const n = (w.bandwidth ? 1 : 0) + (w.plan ? 1 : 0) + (t.tue && t.wed && t.thu ? 1 : 0) + (w.evidence ? 1 : 0)
    + (w.retrieval && w.retrieval.questions && w.retrieval.questions.every(q => (w.retrieval.answers || {})[q]) ? 1 : 0);
  return Math.min(POINTS.habitWeekCap, n * POINTS.habitPerTask);
}
export function weekIndex(eng, weekStart) { return Math.floor(diffDays(mondayOf(eng.startDate), weekStart) / 7); }
export function themeFor(eng, d) {
  const m = Math.min(12, programmeMonth(eng.startDate, d));
  const wk = Math.min(3, Math.floor(diffDays(addDays(eng.startDate, 0), d) / 7) % 4);
  return { month: m, theme: (MONTH_THEMES[m] || [])[wk] || '', step: MONTH_STEP[m] };
}

// Two questions: one from the current step, one interleaved from an earlier step. After a seal, that step's
// questions come back at +1 week, +1 month and +3 months (spaced review).
export function pickRetrieval(eng, weekStart, seals) {
  const idx = weekIndex(eng, weekStart);
  const cur = themeFor(eng, weekStart).step;
  const order = STEPS.map(s => s.id);
  const curQs = RETRIEVAL.filter(q => q.step === cur);
  const q1 = curQs.length ? curQs[idx % curQs.length] : RETRIEVAL[idx % RETRIEVAL.length];
  const weekEnd = addDays(weekStart, 6);
  const due = seals.map(s => ({ s, step: s.step })).filter(({ s }) => HABIT.spacedDays.some(d => { const x = addDays(s.earnedOn, d); return x >= weekStart && x <= weekEnd; }));
  let pool;
  if (due.length) pool = RETRIEVAL.filter(q => q.step === due[0].step && q.id !== q1.id);
  else { const earlier = order.slice(0, Math.max(1, order.indexOf(cur))); pool = RETRIEVAL.filter(q => earlier.includes(q.step) && q.id !== q1.id); }
  if (!pool.length) pool = RETRIEVAL.filter(q => q.id !== q1.id);
  const q2 = pool[(idx * 7 + 3) % pool.length];
  return { questions: [q1.id, q2.id], spaced: due.length ? due[0].step : null, answers: {} };
}

export async function weekRow(ctx, eng, weekStart, create = true) {
  let w = await ctx.store.one('weeks', { engagementId: eng.id, weekStart });
  if (!w && create) {
    const seals = (await ctx.store.find('seals', { memberId: eng.memberId })).map(s => Object.assign({}, s, { step: stepOfSeal(s.type) }));
    w = await ctx.store.insert('weeks', { engagementId: eng.id, memberId: eng.memberId, weekStart, bandwidth: null, plan: null, tiny: { tue: false, wed: false, thu: false },
      evidence: false, retrieval: pickRetrieval(eng, weekStart, seals), pause: null, closed: false, habitCount: 0 });
  }
  return w;
}
const SEAL_STEP = { number_declared: 'O', anchor_locked: 'P1', flow_frozen: 'P2', seats_certified: 'P3', number_explained: 'P4', rhythm_running: 'P5', cycle_closed: 'P6' };
export const stepOfSeal = t => SEAL_STEP[t];

export async function updateWeek(ctx, eng, part, value) {
  const t = today(ctx);
  const ws = mondayOf(t);
  const w = await weekRow(ctx, eng, ws);
  if (w.closed) refuse('rule', 'This week is closed.');
  const patch = {};
  if (part === 'bandwidth') {
    const result = bandwidthResult(value);
    patch.bandwidth = { answers: value, result, at: nowIso(ctx) };
  } else if (part === 'plan') {
    if (!String(value.text || '').trim() || !/\bif\b/i.test(value.text) || !/\bthen\b/i.test(value.text)) refuse('input', 'Write the plan as “If …, then I …”.');
    patch.plan = { barrier: value.barrier, text: String(value.text).trim().slice(0, 300), at: nowIso(ctx) };
  } else if (part === 'tiny') {
    if (!['tue', 'wed', 'thu'].includes(value.day)) refuse('input', 'Tiny actions are Tuesday, Wednesday and Thursday.');
    patch.tiny = Object.assign({}, w.tiny, { [value.day]: !!value.done });
  } else if (part === 'evidence') patch.evidence = !!value;
  else if (part === 'retrieval') {
    const wd = weekday(t);
    if (!(wd === 5 || wd === 6 || wd === 0)) refuse('rule', 'Retrieval questions open on Friday.');
    if (!w.retrieval.questions.includes(value.id)) refuse('input', 'That question is not this week’s.');
    if (!String(value.answer || '').trim()) refuse('input', 'Write an answer. A wrong answer is fine; it is information.');
    patch.retrieval = Object.assign({}, w.retrieval, { answers: Object.assign({}, w.retrieval.answers, { [value.id]: String(value.answer).trim().slice(0, 600) }) });
  } else if (part === 'pause') {
    if (w.pause) refuse('rule', 'This week is already a pause week.');
    const used = (await ctx.store.find('weeks', { engagementId: eng.id })).filter(x => x.pause).length;
    if (used >= HABIT.pauseWeeksPerYear) refuse('rule', 'You have used all ' + HABIT.pauseWeeksPerYear + ' pause weeks this year.');
    if (!String(value.reason || '').trim()) refuse('input', 'Give a one-line reason.');
    patch.pause = { reason: String(value.reason).trim().slice(0, 200), at: nowIso(ctx) };
  } else refuse('input', 'Unknown part of the week.');
  const next = await ctx.store.update('weeks', w.id, patch);
  return ctx.store.update('weeks', w.id, { habitCount: habitCount(next) });
}

// Close every finished week since the engagement started: one Habit week points entry each.
export async function closeWeeks(ctx, eng) {
  if (eng.status !== 'Active') return;
  const thisMonday = mondayOf(today(ctx));
  for (let ws = mondayOf(eng.startDate); ws < thisMonday; ws = addDays(ws, 7)) {
    let w = await ctx.store.one('weeks', { engagementId: eng.id, weekStart: ws });
    if (w && w.closed) continue;
    if (!w) w = await ctx.store.insert('weeks', { engagementId: eng.id, memberId: eng.memberId, weekStart: ws, bandwidth: null, plan: null, tiny: {}, evidence: false, retrieval: null, pause: null, closed: false, habitCount: 0 });
    const n = habitCount(w);
    await ctx.store.update('weeks', w.id, { closed: true, habitCount: n, closedAt: nowIso(ctx) });
    if (!(await ctx.store.find('points', { engagementId: eng.id })).some(p => p.lineage === 'habit:' + ws))
      await ctx.store.insert('points', { engagementId: eng.id, memberId: eng.memberId, type: 'Habit week', points: n, lineage: 'habit:' + ws, sourceTable: 'weeks', sourceId: w.id, label: 'Habit week of ' + ws + (w.pause ? ' (pause week)' : ''), weekStart: ws, at: nowIso(ctx) });
  }
}
export async function missedStreak(ctx, eng) {
  const ws = (await ctx.store.find('weeks', { engagementId: eng.id })).filter(w => w.closed).sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1));
  let n = 0; for (const w of ws) { if (w.habitCount === 0 && !w.pause) n++; else break; }
  return n;
}
export async function pausesUsed(ctx, eng) { return (await ctx.store.find('weeks', { engagementId: eng.id })).filter(w => w.pause).length; }
