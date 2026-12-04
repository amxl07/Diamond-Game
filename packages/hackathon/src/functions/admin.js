// The administrator's functions (D5-4: statuses and counts; content only through a logged view). Enrolment (HK-29):
// one account per person across programmes, so an existing account with the same email is used; a person has one
// Hackathon role. Sign-in links come with the API (Phase 5).
import { refuse, isDate, addDays, istDate } from '@diamond/core/lib/util.js';
import { makeLink } from '@diamond/core/lib/passwords.js';
import { HK_TABLES } from '../index.js';
import { RECORDS } from '../config/programme.js';
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { setting } from '../config/settings.js';
import { audit, nowIso, reach, viewLog } from '../engine/access.js';
import * as C from '../engine/coach.js';
import * as M from '../engine/missions.js';
import * as CI from '../engine/checkin.js';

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

  def('cohorts', ['admin'], async ctx => {
    const owners = await ctx.store.find('hk_owners', {});
    return (await ctx.store.find('hk_cohorts', {})).map(c => ({ ...c, owners: owners.filter(o => o.cohortId === c.id).length }));
  });
  def('people', ['admin'], async ctx => {
    const people = await ctx.store.find('hk_people', {}), owners = await ctx.store.find('hk_owners', {});
    const user = async id => (await ctx.store.get('users', id)) || {};
    const out = { coaches: [], owners: [], admins: [] };
    for (const p of people) {
      const u = await user(p.userId), base = { userId: u.id, name: u.name, email: u.email, active: u.active !== false };
      if (p.role === 'coach') out.coaches.push({ ...base, owners: owners.filter(o => o.coachId === u.id).length });
      if (p.role === 'admin') out.admins.push(base);
      if (p.role === 'owner') { const o = owners.find(x => x.id === p.ownerId); out.owners.push({ ...base, ownerId: o.id, business: o.business, city: o.city, cohortId: o.cohortId, coachId: o.coachId, status: o.status, enrolledAt: o.enrolledAt }); }
    }
    return out;
  });
  // A new coach for an owner. The earlier coach stays in the owner's coach history; their coach records stay theirs.
  def('assignCoach', ['admin'], async (ctx, a) => {
    const owner = await ctx.store.get('hk_owners', a.ownerId);
    if (!owner) refuse('input', 'Choose an owner.');
    if (!(await ctx.store.one('hk_people', { userId: a.coachId ?? '', role: 'coach' }))) refuse('input', 'Choose a coach.');
    if (owner.coachId === a.coachId) refuse('input', 'That coach is already assigned.');
    await ctx.store.update('hk_owners', owner.id, { coachId: a.coachId, coachHistory: [...(owner.coachHistory || []), { coachId: owner.coachId, until: nowIso(ctx), by: ctx.user.id }] });
    await audit(ctx, 'Assigned a coach', owner.business, owner.id);
    return { ownerId: owner.id, coachId: a.coachId };
  });
  // The shared sign-in link (@diamond/core): it works for 7 days and the person chooses their password with it.
  def('signInLink', ['admin'], async (ctx, a) => {
    const user = a.userId ? await ctx.store.get('users', a.userId) : null;
    if (!user || user.active === false || !(await ctx.store.one('hk_people', { userId: user.id }))) refuse('input', 'Choose a person in the Hackathon.');
    const link = await makeLink(ctx, user);
    await audit(ctx, 'Made a sign-in link', user.name);
    return link;
  });

  // D5-4: one owner's data as JSON, logged. Staff names stay out (HK-12), as they do from every admin view.
  def('exportOwner', ['admin'], async (ctx, a) => {
    const owner = await reach(ctx, a.ownerId);
    const strip = (fields, data) => Object.fromEntries(Object.entries(data || {}).filter(([k]) => !fields.some(f => f.private && f.name === k)));
    const clean = (t, r) => {
      if (t === 'hk_records' || t === 'hk_versions') { const f = RECORDS[r.recordId].fields; return { ...r, data: strip(f, r.data), rows: Object.fromEntries(Object.entries(r.rows || {}).map(([n, list]) => [n, list.map(x => ({ ...x, data: strip(f, x.data), history: (x.history || []).map(h => ({ ...h, data: strip(f, h.data) })) }))])) }; }
      if (t === 'hk_day1') return { ...r, data: strip(WORKSHEETS[r.worksheetId].fields, r.data) };
      return r;
    };
    const out = { exportedAt: nowIso(ctx), owner };
    for (const t of HK_TABLES.filter(t => !['hk_people', 'hk_cohorts', 'hk_owners'].includes(t))) out[t] = (await ctx.store.find(t, { ownerId: owner.id })).map(r => clean(t, r));
    await viewLog(ctx, owner.id, 'Exported the owner\'s data');
    await audit(ctx, 'Exported an owner\'s data', owner.business, owner.id);
    return { filename: `hackathon-${owner.id}-${istDate(ctx.now())}.json`, json: JSON.stringify(out, null, 2) };
  });

  def('auditLog', ['admin'], async ctx => {
    const users = await ctx.store.find('users', {}), owners = await ctx.store.find('hk_owners', {});
    const who = id => users.find(u => u.id === id)?.name || (id === 'job' ? 'Scheduled job' : 'Public');
    const business = id => owners.find(o => o.id === id)?.business || '';
    const list = async t => (await ctx.store.find(t, { programme: 'hackathon' })).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 400).map(x => ({ ...x, who: who(x.userId), business: business(x.ownerId) }));
    return { audit: await list('audit'), views: await list('viewLog') };
  });

  // The daily job (Vercel Schedules, GET /api/hk/jobs/daily). Windows, standby weeks and missed check-ins are worked
  // out from dates whenever they are read, so nothing here changes a state: it counts what needs someone today and
  // keeps the count in the audit log. The notices that follow them come with HK-5.
  def('dailyJob', 'job', async ctx => {
    const today = istDate(ctx.now()), alerts = [];
    for (const o of await ctx.store.find('hk_owners', { status: 'Active' })) if ((await CI.status(ctx, o)).alert) alerts.push(o.id);
    const summary = {
      on: today, checkinAlerts: alerts.length, resubmissionCases: (await C.resubmissionCases(ctx)).length,
      standbyEnded: (await ctx.store.find('hk_standby', {})).filter(s => s.until === addDays(today, -1)).length,
    };
    await audit(ctx, 'Daily job', `${summary.checkinAlerts} check-in alerts, ${summary.resubmissionCases} resubmission cases, ${summary.standbyEnded} standby weeks ended yesterday`);
    return summary;
  });
}
