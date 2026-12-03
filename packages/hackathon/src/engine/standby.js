// Standby weeks (S1 to S9, D5-1): one extra 7-day practice period, once per mission, in Missions 3 and 4 only,
// asked for by the owner with a note to the coach. In Mission 4 it moves the end of the practice window out by
// 7 days: the test does not restart, the pinned versions stay pinned and test_length_days is not touched (S4, S7).
// It never lowers the minimum of 3 real runs (S5), the coach sees it and it is never a penalty (S6), and it does not
// extend the resubmission window (S9, missions.resubmissionDue).
//
//   hk_standby: { ownerId, cohortId, missionId, note, noteFlags, requestedAt, from, until, by }
import { refuse, istDate, addDays } from '@diamond/core/lib/util.js';
import { setting } from '../config/settings.js';
import { COPY } from '../config/copy.js';
import { filled } from './fields.js';
import { scan } from './flags.js';
import { nowIso } from './access.js';
import { find, privateNames } from './records.js';
import { missionRow, missionOf, setStandby } from './missions.js';

// Mission 4's practice window: the test start date and test length the owner set (7 to 10 days, S7), plus the
// standby week if one was used (S4). Null until the Test Rules give a start date and a length.
export async function practiceWindow(ctx, owner) {
  const rules = await find(ctx, owner.id, 'M4-D', null);
  const start = rules?.data.test_start_date, length = rules?.data.test_length_days;
  if (!start || !length) return null;
  const m = await missionRow(ctx, owner, 'M4'), end = addDays(start, length - 1);
  const standbyDays = m.standbyUsedAt ? setting('standby.days') : 0;
  return { start, lengthDays: length, end, standbyDays, endWithStandby: addDays(end, standbyDays) };
}

export async function requestStandby(ctx, owner, { missionId, note }) {
  const m = await missionRow(ctx, owner, missionOf(missionId).id);
  if (!setting('standby.missions').includes(missionId)) refuse('rule', `S1 A standby week is for Missions ${setting('standby.missions').map(x => x.slice(1)).join(' and ')}, where the practice window can be thin.`);
  if (!['Open', 'Needs resubmission'].includes(m.state) || m.final) refuse('rule', `S1 A standby week is for a mission you are still working on. Mission ${missionId.slice(1)} is ${m.state.toLowerCase()}.`);
  const used = (await ctx.store.find('hk_standby', { ownerId: owner.id, missionId })).length;
  if (used >= setting('standby.perMission')) refuse('rule', `S3 You have used the standby week for Mission ${missionId.slice(1)}. It is one extra ${setting('standby.days')}-day period, once per mission.`);
  if (!filled(note) || typeof note !== 'string') refuse('input', 'S2 Write a short note to your coach saying why you need the standby week. Orders and runs must be real: never invent them.');
  const days = setting('standby.days'), today = istDate(ctx.now());
  const window = missionId === 'M4' ? await practiceWindow(ctx, owner) : null;
  // S4: in Mission 4 the window's end moves out by 7 days; otherwise the 7 days start today.
  const until = window ? addDays(window.end > today ? window.end : today, days) : addDays(today, days - 1);
  const noteFlags = scan({ fields: [{ name: 'note', scan_for_flags: true, flags: ['money_figure', 'private_name'] }] }, { note }, { privateNames: await privateNames(ctx, owner.id) });
  const row = await ctx.store.insert('hk_standby', { ownerId: owner.id, cohortId: owner.cohortId, missionId, note: note.trim(), noteFlags, requestedAt: nowIso(ctx), from: today, until, by: ctx.user.id });
  await setStandby(ctx, m, row);
  return { standby: row, practiceWindow: missionId === 'M4' ? await practiceWindow(ctx, owner) : null, notice: COPY.standbyNotPenalty };
}
