// Every decision the build depends on, with its value. docs/hackathon/DECISIONS.md is the register (its reasoning is in
// docs/hackathon/DECISION-LOG-2026-12-05.md); a test keeps the two in step. To change one: change the value and its
// status here, its row in the register, and add a line to the register's change log. Never scatter a value through
// the code: read it with setting(key).
export const SETTINGS = {
  'scanPlan.keepDeclinedAttempts': { value: true, decision: 'D3-1', status: 'Decided' },
  'resubmission.windowDays': { value: 7, decision: 'D4-1', status: 'Decided' },
  'resubmission.adminMayGrantExtra': { value: true, decision: 'D4-2', status: 'Decided' },
  'submission.ownerNote': { value: true, decision: 'D4-3', status: 'Decided' },
  'coachRecord.ownerSees': { value: ['status', 'feedback', 'checkOutcomes'], decision: 'D4-4', status: 'Decided' },
  'standby.missions': { value: ['M3', 'M4', 'M5', 'M6', 'M8', 'M9'], decision: 'D5-1', status: 'Decided' },
  'standby.days': { value: 7, decision: 'D5-1', status: 'Decided' },
  'standby.perMission': { value: 1, decision: 'D5-1', status: 'Decided' },
  'standby.extendsResubmission': { value: false, decision: 'S9', status: 'Decided' },
  'reissue.enabled': { value: true, decision: 'D5-2', status: 'Decided' },
  'admin.contentAccess': { value: 'logged-view', decision: 'D5-4', status: 'Decided' },
  'auth.communityLink': { value: 'plain', decision: 'D5-5', status: 'Decided' },
  'checkin.enabled': { value: false, decision: 'HK-1', status: 'Decided' },
  'coach.reviewTargetWorkingDays': { value: 3, decision: 'HK-2', status: 'Decided' },
  'award.enabled': { value: false, decision: 'HK-3', status: 'Decided' },
  'day1.importJson': { value: true, decision: 'HK-4', status: 'Decided' },
  'notify.channel': { value: 'email', decision: 'HK-5', status: 'Decided' },
  'notify.provider': { value: 'resend', decision: 'HK-5', status: 'Decided' },
  'notify.coachDigest': { value: 'daily', decision: 'HK-5', status: 'Decided' },
  'notify.resubmissionReminderDays': { value: 2, decision: 'HK-5', status: 'Decided' },
  'notify.checkinReminder': { value: true, decision: 'HK-5', status: 'Decided' },
  'scorecard.ownerSees': { value: false, decision: 'HK-55', status: 'Decided' },
  // Privacy (D5-4, HK-40 to HK-43). Erasure redacts content and never deletes a row. Since 12 December 2026 a note on
  // the Hackathon's sign-in page replaces the notice, the owner's export and erasure request, and the retention list
  // (HK-66): they are switched off here, and the admin's erasure stays.
  'privacy.notice': { value: false, decision: 'HK-40', status: 'Decided' },
  'privacy.noticeVersion': { value: 1, decision: 'HK-40', status: 'Decided' },
  'privacy.ownerExport': { value: false, decision: 'HK-41', status: 'Decided' },
  'erasure.onRequest': { value: false, decision: 'HK-42', status: 'Decided' },
  'erasure.noticeHours': { value: 48, decision: 'HK-42', status: 'Decided' },
  'erasure.withinDays': { value: 30, decision: 'HK-42', status: 'Decided' },
  'retention.cohorts': { value: false, decision: 'HK-43', status: 'Decided' },
  'retention.monthsAfterCohortEnd': { value: 12, decision: 'HK-43', status: 'Decided' },
  'retention.logDays': { value: 365, decision: 'HK-43', status: 'Decided' },
  // A pace guide only (P1): dates never open or close a mission. Weeks count from the cohort's start.
  'calendar.default': {
    value: [
      { mission: 'M1', fromWeek: 1, toWeek: 2 }, { mission: 'M2', fromWeek: 3, toWeek: 3 },
      { mission: 'M3', fromWeek: 4, toWeek: 4, checkpoint: 1 }, { mission: 'M4', fromWeek: 5, toWeek: 6 },
      { mission: 'M5', fromWeek: 7, toWeek: 7 }, { mission: 'M6', fromWeek: 8, toWeek: 8 },
      { mission: 'M7', fromWeek: 9, toWeek: 9 }, { mission: 'M8', fromWeek: 10, toWeek: 11 },
      { mission: 'M9', fromWeek: 12, toWeek: 13 }, // HK-65: Checkpoint 1 only
    ],
    decision: 'HK-7', status: 'Decided',
  },
};

export function setting(key) {
  if (!(key in SETTINGS)) throw new Error('Unknown setting ' + key);
  return SETTINGS[key].value;
}
