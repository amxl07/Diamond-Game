// Which notice goes when (HK-5, the email table in DECISION-LOG-2026-12-05.md). outbox.js writes and sends them.
//   Owners: invite, sign-in link (shared.js), feedback ready, next mission open, extra attempt, erasure warning
//           (privacy.js), and two reminders from the daily job: resubmission closes soon, weekly check-in.
//   Coaches: invite, extra attempt, and one daily digest when there is something.
// Reminders respect the owner's "Email me reminders" (hk_owners.remindersOff); service notices always go.
import { istDate, addDays } from '@diamond/core/lib/util.js';
import { makeLink } from '@diamond/core/lib/passwords.js';
import { setting } from '../config/settings.js';
import { MISSIONS, IN_SCOPE } from '../config/programme.js';
import { DIGEST_PARTS, fill } from '../config/copy.js';
import * as M from '../engine/missions.js';
import * as CI from '../engine/checkin.js';
import { queue } from '../engine/coach.js';
import { notify, retry, longDate } from './outbox.js';

const userOf = (ctx, id) => (id ? ctx.store.get('users', id) : null);
const missionLink = id => '#/hk/mission/' + id;

// The invite (D5-5): a set-password link that works once, for 7 days, opening on the /hackathon page.
export async function invite(ctx, user, ownerId = null) {
  const made = await makeLink(ctx, user);
  const row = await notify(ctx, 'invite', user, { link: made.path }, { ownerId });
  return { ...made, path: 'hackathon' + made.path, email: row?.status ?? null };
}

// The coach saved a status (HK-47): Confirmed with the next mission open in the app says so; otherwise the feedback
// is ready (Needs resubmission, or a Confirmed after which no mission opens in the app).
export async function reviewed(ctx, owner, sub, status) {
  const user = await userOf(ctx, owner.userId), m = M.missionOf(sub.missionId), next = MISSIONS[m.no];
  if (status === 'Confirmed' && next && IN_SCOPE.includes(next.id))
    return notify(ctx, 'nextMission', user, { n: next.no, name: next.name, prev: m.no, link: missionLink(next.id) }, { ownerId: owner.id });
  return notify(ctx, 'feedbackReady', user, { n: m.no, name: m.name, link: missionLink(m.id) }, { ownerId: owner.id });
}

// D4-2: the owner and the coach are told. The coach's link opens the owner's file; neither email names the owner.
export async function extraAttempt(ctx, owner, m) {
  const vars = { n: M.missionOf(m.missionId).no, date: longDate(m.extraAttempt.dueOn) };
  await notify(ctx, 'extraAttempt', await userOf(ctx, owner.userId), { ...vars, link: missionLink(m.missionId) }, { ownerId: owner.id });
  await notify(ctx, 'extraAttempt', await userOf(ctx, owner.coachId), { ...vars, link: '#/hk/owner/' + owner.id }, { ownerId: owner.id });
}

/* ---------------- the daily job ---------------- */
// Retries first, then the owners' reminders, then each coach's digest. Every reminder and digest has a key, so a
// second run on the same day sends nothing twice.
export async function daily(ctx) {
  const today = istDate(ctx.now()), days = setting('notify.resubmissionReminderDays'), soon = addDays(today, days), yesterday = addDays(today, -1);
  const out = { ...(await retry(ctx)), resubmissionReminders: 0, checkinReminders: 0, digests: 0 };
  const owners = (await ctx.store.find('hk_owners', { status: 'Active' })).filter(o => !o.erasedAt);
  const facts = new Map();
  for (const o of owners) {
    const due = (await ctx.store.find('hk_missions', { ownerId: o.id, state: 'Needs resubmission' })).filter(m => !m.final && M.resubmissionDue(m) === soon);
    const ci = await CI.status(ctx, o), current = (await M.missionsOf(ctx, o)).find(m => IN_SCOPE.includes(m.missionId) && m.state !== 'Confirmed');
    facts.set(o.id, { due, ci, current });
    if (o.remindersOff) continue;
    const user = await userOf(ctx, o.userId);
    for (const m of due) {
      const sent = await notify(ctx, 'resubmissionDue', user, { n: M.missionOf(m.missionId).no, days, date: longDate(soon), link: missionLink(m.missionId) }, { ownerId: o.id, key: `resubmissionDue:${m.id}:${soon}` });
      if (sent) out.resubmissionReminders++;
    }
    // The last day of a programme week with no check-in for it.
    const lastDay = addDays(ci.currentWeek, 6) === today && ci.currentWeek >= ci.start && !ci.checkins.some(c => c.weekStart === ci.currentWeek);
    if (lastDay && setting('notify.checkinReminder') && setting('checkin.enabled')
      && await notify(ctx, 'checkin', user, { link: '#/hk/checkin' }, { ownerId: o.id, key: `checkin:${o.id}:${ci.currentWeek}` })) out.checkinReminders++;
  }

  for (const p of (await ctx.store.find('hk_people', { role: 'coach' })).filter(p => !p.erasedAt)) {
    const coach = await userOf(ctx, p.userId), mine = owners.filter(o => o.coachId === p.userId);
    if (!coach || !mine.length) continue;
    const last = (await ctx.store.find('hk_outbox', { userId: coach.id, kind: 'digest' })).map(r => r.createdAt).sort().at(-1) || '';
    const names = new Map();
    for (const o of mine) names.set(o.id, (await userOf(ctx, o.userId))?.name || o.business);
    const line = (ownerId, missionId) => `${names.get(ownerId)}${missionId ? `, Mission ${M.missionOf(missionId).no}` : ''}`;
    const parts = {
      // New since the coach's last digest.
      submissions: (await queue({ ...ctx, user: coach })).filter(q => q.submittedAt > last).map(q => [q.ownerId, q.missionId]),
      // The alert is new: the second missed week ended yesterday.
      checkins: mine.filter(o => { const ci = facts.get(o.id).ci; return ci.alert && addDays(ci.weeks.at(-1).weekStart, 6) === yesterday; }).map(o => [o.id, facts.get(o.id).current?.missionId]),
      resubmissions: mine.flatMap(o => facts.get(o.id).due.map(m => [o.id, m.missionId])),
    };
    const k = Object.values(parts).reduce((n, l) => n + l.length, 0);
    if (!k) continue;
    const list = Object.entries(parts).filter(([, l]) => l.length).map(([part, l]) => [fill(DIGEST_PARTS[part], { days }) + ':', ...l.map(([o, m]) => line(o, m))].join('\n')).join('\n\n');
    const about = [...new Set(Object.values(parts).flat().map(([o]) => o))];
    if (await notify(ctx, 'digest', coach, { k, list, link: '#/hk' }, { aboutOwners: about, key: `digest:${coach.id}:${today}` })) out.digests++;
  }
  return out;
}
