// Standby weeks (S1 to S11, D5-1): one extra 7-day practice period, once per mission, in Missions 3 to 6 only (Mission 6's
// when no flow candidate passes its three tests, S10),
// asked for by the owner with a note to the coach. In Missions 4 and 5 it moves the end of the test window out by
// 7 days: the test does not restart, the pinned versions stay pinned and test_length_days is not touched (S4, S7, S10).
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
import { RECORDS } from '../config/programme.js';
import { Refusal } from '@diamond/core/lib/util.js';
import { find, write, privateNames } from './records.js';
import { missionRow, missionOf, setStandby } from './missions.js';
import * as D from './derived.js';

// The test window of Mission 4 (Test Rules) or Mission 5 (Handover Rules): the start date and length the owner set
// (7 to 10 days, S7, S12), plus the standby week if one was used (S4, S10). Null until the rules give a start date
// and a length.
const RULES = { M4: 'M4-D', M5: 'M5-E', M8: 'M8-D', M9: 'M9-F' };
// The window's start and length on each rules record (Mission 8's observation window, S10).
const WINDOW = { M8: ['window_start_date', 'window_length_days'], M9: ['window_start', 'window_length_days'] };
export async function practiceWindow(ctx, owner, missionId = 'M4') {
  const rules = await find(ctx, owner.id, RULES[missionId], null);
  const [s, l] = WINDOW[missionId] || ['test_start_date', 'test_length_days'];
  const start = rules?.data[s], length = rules?.data[l];
  if (!start || !length) return null;
  const m = await missionRow(ctx, owner, missionId), end = addDays(start, length - 1);
  const standbyDays = m.standbyUsedAt ? setting('standby.days') : 0;
  return { start, lengthDays: length, end, standbyDays, endWithStandby: addDays(end, standbyDays) };
}

export async function requestStandby(ctx, owner, { missionId, note }) {
  const m = await missionRow(ctx, owner, missionOf(missionId).id);
  const missions = setting('standby.missions').map(x => x.slice(1));
  if (!setting('standby.missions').includes(missionId)) refuse('rule', `S1 A standby week is for Missions ${missions.slice(0, -1).join(', ')} and ${missions.at(-1)}, where the practice window can be thin.`);
  if (!['Open', 'Needs resubmission'].includes(m.state) || m.final) refuse('rule', `S1 A standby week is for a mission you are still working on. Mission ${missionId.slice(1)} is ${m.state.toLowerCase()}.`);
  const used = (await ctx.store.find('hk_standby', { ownerId: owner.id, missionId })).length;
  if (used >= setting('standby.perMission')) refuse('rule', `S3 You have used the standby week for Mission ${missionId.slice(1)}. It is one extra ${setting('standby.days')}-day period, once per mission.`);
  if (missionId === 'M6' && (await D.candidatePasses(ctx, owner.id)))
    refuse('rule', 'S10 In Mission 6 a standby week is for when none of your flow candidates passes its three tests. One of yours passes them.');
  if (missionId === 'M9' && !(await D.climbWindow(ctx, owner.id)))
    refuse('rule', 'S10 In Mission 9 a standby week extends your window, so it is for after the window has started.');
  if (missionId === 'M8' && !(await D.cycle(ctx, owner.id)).perLoop.some(l => Number.isInteger(l.runs) && l.runs < 3))
    refuse('rule', 'S10 In Mission 8 a standby week is for when a loop ran fewer than three times. Count each loop\'s runs on your Observation Cycle Summary first.');
  if (!filled(note) || typeof note !== 'string') refuse('input', 'S2 Write a short note to your coach saying why you need the standby week. Orders and runs must be real: never invent them.');
  const days = setting('standby.days'), today = istDate(ctx.now());
  const window = RULES[missionId] ? await practiceWindow(ctx, owner, missionId) : null;
  // S4, S10: in Missions 4 and 5 the window's end moves out by 7 days; otherwise the 7 days start today.
  const until = window ? addDays(window.end > today ? window.end : today, days) : addDays(today, days - 1);
  const noteFlags = scan({ fields: [{ name: 'note', scan_for_flags: true, flags: ['money_figure', 'private_name'] }] }, { note }, { privateNames: await privateNames(ctx, owner.id) });
  const row = await ctx.store.insert('hk_standby', { ownerId: owner.id, cohortId: owner.cohortId, missionId, note: note.trim(), noteFlags, requestedAt: nowIso(ctx), from: today, until, by: ctx.user.id });
  await setStandby(ctx, m, row);
  if (missionId === 'M5') { // S10: the Handover Rules show the new end; the test does not restart and the card stays pinned
    try { await write(ctx, owner, RECORDS['M5-E'], null, async () => ({})); } catch (e) { if (!(e instanceof Refusal)) throw e; }
  }
  return { standby: row, practiceWindow: RULES[missionId] ? await practiceWindow(ctx, owner, missionId) : null, notice: COPY.standbyNotPenalty };
}
