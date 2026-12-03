// The administrator's functions (D5-4: statuses and counts; content only through a logged view). Enrolment (HK-29):
// one account per person across programmes, so an existing account with the same email is used; a person has one
// Hackathon role. Sign-in links come with the API (Phase 5).
import { refuse, isDate, addDays, istDate } from '@diamond/core/lib/util.js';
import { setting } from '../config/settings.js';
import { audit, nowIso } from '../engine/access.js';
import * as C from '../engine/coach.js';
import * as M from '../engine/missions.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const text = (v, what) => (typeof v === 'string' && v.trim().length >= 2 ? v.trim() : refuse('input', `Enter ${what}.`));

async function person(ctx, a) {
  const name = text(a.name, 'a name'), email = String(a.email || '').trim().toLowerCase();
  if (!EMAIL.test(email)) refuse('input', 'Enter a valid email.');
  const user = (await ctx.store.one('users', { email })) || await ctx.store.insert('users', { email, name, role: null, active: true, label: '' });
  if (await ctx.store.one('hk_people', { userId: user.id })) refuse('rule', 'HK-29 This person already has a role in the Hackathon.');
  return user;
}

export function register(def) {
  def('resubmissionCases', ['admin'], async ctx => C.resubmissionCases(ctx)); // R2, R4, D4-2

  // HK-7: the cohort calendar is a pace guide only (P1). Weeks count from the start date.
  def('createCohort', ['admin'], async (ctx, a) => {
    const name = text(a.name, 'a cohort name');
    if (!isDate(a.startDate)) refuse('input', 'Choose the start date.');
    const calendar = setting('calendar.default').map(w => ({ mission: w.mission, from: addDays(a.startDate, (w.fromWeek - 1) * 7), to: addDays(a.startDate, w.toWeek * 7 - 1), ...(w.checkpoint ? { checkpoint: w.checkpoint } : {}) }));
    const c = await ctx.store.insert('hk_cohorts', { name, startDate: a.startDate, calendar, liveCallDay: a.liveCallDay ?? null, status: 'Open', createdAt: nowIso(ctx) });
    await audit(ctx, 'Created a cohort', name);
    return c;
  });
  def('addCoach', ['admin'], async (ctx, a) => {
    const u = await person(ctx, a);
    await ctx.store.insert('hk_people', { userId: u.id, role: 'coach', ownerId: null });
    await audit(ctx, 'Added a coach', u.name);
    return { userId: u.id };
  });
  def('enrolOwner', ['admin'], async (ctx, a) => {
    if (!(await ctx.store.get('hk_cohorts', a.cohortId))) refuse('input', 'Choose a cohort.');
    if (!(await ctx.store.one('hk_people', { userId: a.coachId ?? '', role: 'coach' }))) refuse('input', 'Choose a coach.');
    const business = text(a.business, 'the business name');
    const u = await person(ctx, a);
    const owner = await ctx.store.insert('hk_owners', { userId: u.id, cohortId: a.cohortId, coachId: a.coachId, business, city: a.city ?? null, status: 'Active', enrolledAt: istDate(ctx.now()) });
    await ctx.store.insert('hk_people', { userId: u.id, role: 'owner', ownerId: owner.id });
    await M.enrolled(ctx, owner); // P1: Mission 1 opens
    await audit(ctx, 'Enrolled an owner', business, owner.id);
    return { ownerId: owner.id, userId: u.id };
  });
}
