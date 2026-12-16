// The owner's functions. Reads are open to the owner, their coach and the admin (access.js decides how far); writes
// are the owner's own (V1). Every function names the rule it serves.
import * as R from '../engine/records.js';
import * as V from '../engine/versions.js';
import * as M from '../engine/missions.js';
import * as S from '../engine/standby.js';
import * as SC from '../engine/scorecard.js';
import * as D1 from '../engine/day1.js';
import * as CI from '../engine/checkin.js';
import * as PV from '../engine/privacy.js';
import { ownerView } from '../engine/coach.js';
import { own, ownerFor, seesPrivate } from '../engine/access.js';
import * as D from '../engine/derived.js';
import { refuse, istDate } from '@diamond/core/lib/util.js';
import { setting } from '../config/settings.js';
import { COPY } from '../config/copy.js';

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
  def('reviseLoops', ['owner'], async (ctx, a) => R.reviseLoops(ctx, await own(ctx, a), a)); // L39
  def('lockInitiative', ['owner'], async (ctx, a) => M.lockInitiative(ctx, await own(ctx, a), a)); // P24 L43 L45
  def('addSheetNote', ['owner'], async (ctx, a) => M.addSheetNote(ctx, await own(ctx, a), a)); // L46

  // Missions (Phase 3). home: every mission's state, the current one's next step and what is missing, and the
  // coach's latest decision as the owner sees it (D4-4).
  def('home', ['owner'], async ctx => {
    const owner = await own(ctx, {});
    const missions = (await M.missionsOf(ctx, owner)).map(m => ({ ...M.stationOf(m.missionId), state: m.state, final: !!m.final,
      openedAt: m.openedAt, submittedAt: m.submittedAt, confirmedAt: m.confirmedAt, standbyUntil: m.standbyUntil }));
    const current = await M.home(ctx, owner);
    const m = await M.missionRow(ctx, owner, current.missionId);
    return { business: owner.business, missions, current, feedback: ownerView(await M.coachRecordOf(ctx, m.lastSubmissionId)),
      day1: current.missionId === 'M1' ? await D1.items(ctx, owner) : null, checkins: await CI.status(ctx, owner) }; // P2, HK-1
  });
  def('submitMission', ['owner'], async (ctx, a) => M.submit(ctx, await own(ctx, a), a));       // P4 P5 P8 P10 P11 P14
  def('resubmitMission', ['owner'], async (ctx, a) => M.resubmit(ctx, await own(ctx, a), a));   // R1 R2 R4 R7
  def('requestStandby', ['owner'], async (ctx, a) => S.requestStandby(ctx, await own(ctx, a), a)); // S1 to S9
  def('lockAnchor', ['owner'], async (ctx, a) => M.lockAnchor(ctx, await own(ctx, a), a));      // L5 L7
  def('freezeWorkflow', ['owner'], async (ctx, a) => M.freezeWorkflow(ctx, await own(ctx, a), a)); // L11
  def('freezeBaseline', ['owner'], async (ctx, a) => M.freezeBaseline(ctx, await own(ctx, a), a)); // L32 L33
  def('addCorrectionNote', ['owner'], async (ctx, a) => M.addCorrectionNote(ctx, await own(ctx, a), a)); // L34
  // Mission 7's baseline at a glance: the NPR and its versions, the three figures, the frozen number and its notes.
  // Private figures: the owner and the coach only (V14).
  // Mission 8's loops at a glance: each with its deviations and the days left in the window (L41).
  def('loopsView', READERS, async (ctx, a) => D.loopsView(ctx, (await ownerFor(ctx, a, { content: true, what: 'Opened the loops' })).id, istDate(ctx.now()), COPY.loopsWatch));
  // Mission 9 at a glance: the gate, the locked sheet and card with their notes, the window, the logs and the result.
  // The starting values are private: the owner and the coach only (V14).
  def('climbView', ['owner', 'coach'], async (ctx, a) => D.climbView(ctx, (await ownerFor(ctx, a, { content: true, what: 'Opened the initiative' })).id, istDate(ctx.now())));
  def('baselineView', ['owner', 'coach'], async (ctx, a) => D.baselineView(ctx, (await ownerFor(ctx, a, { content: true, what: 'Opened the baseline' })).id));
  def('makeCardOfficial', ['owner'], async (ctx, a) => M.makeCardOfficial(ctx, await own(ctx, a), a)); // L22
  // Mission 5's handover test at a glance: the card under test, both logs, the days left and the result (A10, L21).
  def('handoverView', READERS, async (ctx, a) => D.handoverView(ctx, (await ownerFor(ctx, a, { content: true, what: 'Opened the handover test' })).id, istDate(ctx.now())));
  def('timelineView', READERS, async (ctx, a) => D.timelineView(ctx, (await ownerFor(ctx, a, { content: true, what: 'Opened the Revenue Timeline' })).id, { coach: ctx.role !== 'owner' })); // L27, P20

  // The scorecard (Deliverable 3): Checkpoints 1 to 3, entered by the coach alone (scoreScorecard, coach.js). Owners
  // do not see it while scorecard.ownerSees is off (HK-55).
  def('getScorecard', READERS, async (ctx, a) => {
    if (ctx.role === 'owner' && !setting('scorecard.ownerSees')) refuse('rule', 'HK-55 Your coach keeps the scorecard. It is not shown to owners for now.');
    return SC.view(ctx, await ownerFor(ctx, a, { content: true, what: 'Opened the ' + a.stage + ' scorecard' }), a.stage);
  });

  // Day 1 carry-in, called Foundation on the screens (HK-4, P2), and the weekly check-in (HK-1, switched off).
  def('getDay1', READERS, async (ctx, a) => D1.read(ctx, await ownerFor(ctx, a, { content: true, what: 'Opened the Foundation inputs' })));
  def('importDay1', ['owner'], async (ctx, a) => D1.importFile(ctx, await own(ctx, a), a));
  def('saveDay1', ['owner'], async (ctx, a) => D1.type(ctx, await own(ctx, a), a));
  def('getCheckins', READERS, async (ctx, a) => CI.status(ctx, await ownerFor(ctx, a, { content: true, what: 'Opened the weekly check-ins' })));
  def('saveCheckin', ['owner'], async (ctx, a) => CI.save(ctx, await own(ctx, a), a));

  // The owner's own data (D5-4): "Download my data" (HK-41) and "Ask to erase my data" (HK-42).
  def('exportMyData', ['owner'], async (ctx, a) => PV.exportMine(ctx, await own(ctx, a)));
  def('requestErasure', ['owner'], async (ctx, a) => PV.request(ctx, await own(ctx, a), a));
  def('myErasure', ['owner'], async (ctx, a) => PV.myRequest(ctx, await own(ctx, a)));

  // HK-5: the owner turns the reminder emails (resubmission closing, weekly check-in) off or on. Service notices
  // (invites, feedback, the next mission, an extra attempt, erasure) always go.
  def('setReminders', ['owner'], async (ctx, a) => {
    if (typeof a.on !== 'boolean') refuse('input', 'Choose on or off.');
    const owner = await own(ctx, a);
    await ctx.store.update('hk_owners', owner.id, { remindersOff: !a.on });
    return { reminders: a.on };
  });
}
