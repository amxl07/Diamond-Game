// The owner's functions. Reads are open to the owner, their coach and the admin (access.js decides how far); writes
// are the owner's own (V1). Every function names the rule it serves.
import * as R from '../engine/records.js';
import * as V from '../engine/versions.js';
import * as M from '../engine/missions.js';
import * as S from '../engine/standby.js';
import { ownerView } from '../engine/coach.js';
import { own, ownerFor, seesPrivate } from '../engine/access.js';

const READERS = ['owner', 'coach', 'admin'];

export function register(def) {
  def('getMission', READERS, async (ctx, a) => R.mission(ctx, await ownerFor(ctx, a), a.missionId));
  def('getRecord', READERS, async (ctx, a) => R.getRecord(ctx, a));
  def('listVersions', READERS, async (ctx, a) => V.listVersions(ctx, await ownerFor(ctx, a, { content: true, what: 'Opened the versions of ' + a.recordId }), a, seesPrivate(ctx)));

  def('saveRecord', ['owner'], async (ctx, a) => R.saveRecord(ctx, await own(ctx, a), a));
  def('addRow', ['owner'], async (ctx, a) => R.addRow(ctx, await own(ctx, a), a));
  def('editRow', ['owner'], async (ctx, a) => R.editRow(ctx, await own(ctx, a), a));
  def('withdrawRow', ['owner'], async (ctx, a) => R.withdrawRow(ctx, await own(ctx, a), a));
  def('splitEntry', ['owner'], async (ctx, a) => R.splitEntry(ctx, await own(ctx, a), a));     // L3
  def('restoreEntry', ['owner'], async (ctx, a) => R.restoreEntry(ctx, await own(ctx, a), a)); // L3
  def('confirmEntry', ['owner'], async (ctx, a) => R.confirmEntry(ctx, await own(ctx, a), a)); // DEC-4
  def('recordChange', ['owner'], async (ctx, a) => R.recordChange(ctx, await own(ctx, a), a)); // L6, L12

  // Missions (Phase 3). home: every mission's state, the current one's next step and what is missing, and the
  // coach's latest decision as the owner sees it (D4-4).
  def('home', ['owner'], async ctx => {
    const owner = await own(ctx, {});
    const missions = (await M.missionsOf(ctx, owner)).map(m => ({ missionId: m.missionId, name: M.missionOf(m.missionId).name, state: m.state, final: !!m.final,
      openedAt: m.openedAt, submittedAt: m.submittedAt, confirmedAt: m.confirmedAt, standbyUntil: m.standbyUntil }));
    const current = await M.home(ctx, owner);
    const m = await M.missionRow(ctx, owner, current.missionId);
    return { business: owner.business, missions, current, feedback: ownerView(await M.coachRecordOf(ctx, m.lastSubmissionId)) };
  });
  def('submitMission', ['owner'], async (ctx, a) => M.submit(ctx, await own(ctx, a), a));       // P4 P5 P8 P10 P11 P14
  def('resubmitMission', ['owner'], async (ctx, a) => M.resubmit(ctx, await own(ctx, a), a));   // R1 R2 R4 R7
  def('requestStandby', ['owner'], async (ctx, a) => S.requestStandby(ctx, await own(ctx, a), a)); // S1 to S9
  def('lockAnchor', ['owner'], async (ctx, a) => M.lockAnchor(ctx, await own(ctx, a), a));      // L5 L7
  def('freezeWorkflow', ['owner'], async (ctx, a) => M.freezeWorkflow(ctx, await own(ctx, a), a)); // L11
}
