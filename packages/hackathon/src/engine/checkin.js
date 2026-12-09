// The weekly check-in (HK-1): owner-only fires this week, owner overrides this week, the days the 20-minute slot was
// kept (0 to 7) and one thing I need from my coach. Two missed weeks in a row raise a coach alert.
//
//   hk_checkins: { ownerId, cohortId, weekStart, firesThisWeek, overridesThisWeek, slotDaysKept, needFromCoach,
//                  needFlags, savedAt, by, history }
//
// HK-28: programme weeks count from the cohort's start date. A second save for the same week changes it and keeps
// the earlier answers in its history. A week is missed when it has ended with no check-in, counting from the week
// the owner enrolled.
import { refuse, istDate, addDays, diffDays, isDate } from '@diamond/core/lib/util.js';
import { setting } from '../config/settings.js';
import { filled } from './fields.js';
import { scan } from './flags.js';
import { nowIso } from './access.js';
import { privateNames } from './records.js';

const NEED = { fields: [{ name: 'needFromCoach', scan_for_flags: true, flags: ['money_figure', 'private_name'] }] };
const whole = (v, what, max = null) => (Number.isInteger(v) && v >= 0 && (max == null || v <= max) ? v
  : refuse('input', `HK-1 ${what}: a whole number${max == null ? ', 0 or more' : ` from 0 to ${max}`}.`));

async function startOf(ctx, owner) {
  return (await ctx.store.get('hk_cohorts', owner.cohortId))?.startDate || owner.enrolledAt;
}
const weekOf = (start, day) => addDays(start, Math.floor(diffDays(start, day) / 7) * 7);

export async function save(ctx, owner, a) {
  if (!setting('checkin.enabled')) refuse('rule', 'HK-1 The weekly check-in is switched off for this programme.');
  const start = await startOf(ctx, owner), today = istDate(ctx.now());
  if (!isDate(a.weekStart) || a.weekStart < start || diffDays(start, a.weekStart) % 7 !== 0)
    refuse('input', `HK-1 A check-in is for one programme week. Weeks start on ${start} and every 7 days after.`);
  if (a.weekStart > today) refuse('input', 'HK-1 That week has not started yet.');
  if (a.needFromCoach != null && typeof a.needFromCoach !== 'string') refuse('input', 'HK-1 What you need from your coach is text.');
  const values = {
    firesThisWeek: whole(a.firesThisWeek, 'Owner-only fires this week'),
    overridesThisWeek: whole(a.overridesThisWeek, 'Owner overrides this week'),
    slotDaysKept: whole(a.slotDaysKept, 'Days I kept my 20-minute slot', 7),
    needFromCoach: filled(a.needFromCoach) ? a.needFromCoach.trim() : null,
  };
  const needFlags = scan(NEED, values, { privateNames: await privateNames(ctx, owner.id) });
  const at = nowIso(ctx), found = await ctx.store.one('hk_checkins', { ownerId: owner.id, weekStart: a.weekStart });
  if (!found) return ctx.store.insert('hk_checkins', { ownerId: owner.id, cohortId: owner.cohortId, weekStart: a.weekStart, ...values, needFlags, savedAt: at, by: ctx.user.id, history: [] });
  const { id, history, ...was } = found;
  return ctx.store.update('hk_checkins', id, { ...values, needFlags, savedAt: at, history: [...history, was] });
}

// The weeks that have ended since the owner enrolled, which have a check-in, and the alert (two missed in a row).
// While the check-in is switched off no week is missed and nothing alerts; check-ins saved earlier are still listed.
export async function status(ctx, owner) {
  const start = await startOf(ctx, owner), today = istDate(ctx.now()), enabled = setting('checkin.enabled');
  const done = new Map((await ctx.store.find('hk_checkins', { ownerId: owner.id })).map(c => [c.weekStart, c]));
  const weeks = [];
  if (enabled) for (let w = weekOf(start, owner.enrolledAt > start ? owner.enrolledAt : start); addDays(w, 6) < today; w = addDays(w, 7)) weeks.push({ weekStart: w, done: done.has(w) });
  const lastTwo = weeks.slice(-2);
  return {
    enabled, start, currentWeek: weekOf(start, today), weeks, checkins: [...done.values()],
    missed: weeks.filter(w => !w.done).map(w => w.weekStart), alert: lastTwo.length === 2 && lastTwo.every(w => !w.done),
  };
}
