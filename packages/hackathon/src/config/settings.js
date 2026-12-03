// Every open decision the build depends on, with the default it uses. docs/hackathon/DECISIONS.md is the register;
// a test keeps the two in step. When the client answers: change the value, set status to 'Confirmed', and update
// the register. Never scatter a default through the code: read it with setting(key).
export const SETTINGS = {
  'scanPlan.keepDeclinedAttempts': { value: true, decision: 'D3-1', status: 'Default' },
  'scorecard.cp3FourNeedsReasonOn': { value: 'agreed', decision: 'D3-2', status: 'Default' },
  'scorecard.baselineOwnerOnly': { value: true, decision: 'D3-3', status: 'Default' },
  'scorecard.cp1AboveBaseline': { value: 'warn', decision: 'D3-4', status: 'Default' },
  'resubmission.windowDays': { value: 7, decision: 'D4-1', status: 'Default' },
  'resubmission.adminMayGrantExtra': { value: false, decision: 'D4-2', status: 'Default' },
  'submission.ownerNote': { value: true, decision: 'D4-3', status: 'Default' },
  'coachRecord.ownerSees': { value: ['status', 'feedback', 'checkOutcomes'], decision: 'D4-4', status: 'Default' },
  'standby.missions': { value: ['M3', 'M4'], decision: 'D5-1', status: 'Default' },
  'standby.days': { value: 7, decision: 'D5-1', status: 'Default' },
  'standby.perMission': { value: 1, decision: 'D5-1', status: 'Default' },
  'standby.extendsResubmission': { value: false, decision: 'S9', status: 'Default' },
  'reissue.enabled': { value: true, decision: 'D5-2', status: 'Default' },
  'admin.contentAccess': { value: 'logged-view', decision: 'D5-4', status: 'Default, needs client' },
  'auth.communityLink': { value: 'plain', decision: 'D5-5', status: 'Default, needs client' },
  'checkin.enabled': { value: true, decision: 'HK-1', status: 'Default' },
  'coach.reviewTargetWorkingDays': { value: 3, decision: 'HK-2', status: 'Default' },
  'award.enabled': { value: false, decision: 'HK-3', status: 'Default' },
  'day1.importJson': { value: true, decision: 'HK-4', status: 'Default' },
  'notify.channel': { value: 'email', decision: 'HK-5', status: 'Default' },
  // A pace guide only (P1): dates never open or close a mission. Weeks count from the cohort's start.
  'calendar.default': {
    value: [
      { mission: 'M1', fromWeek: 1, toWeek: 2 }, { mission: 'M2', fromWeek: 3, toWeek: 3 },
      { mission: 'M3', fromWeek: 4, toWeek: 4, checkpoint: 1 }, { mission: 'M4', fromWeek: 5, toWeek: 6 },
      { mission: 'M5', fromWeek: 7, toWeek: 7 }, { mission: 'M6', fromWeek: 8, toWeek: 8, checkpoint: 2 },
      { mission: 'M7', fromWeek: 9, toWeek: 9 }, { mission: 'M8', fromWeek: 10, toWeek: 11 },
      { mission: 'M9', fromWeek: 12, toWeek: 13, checkpoint: 3 },
    ],
    decision: 'HK-7', status: 'Default',
  },
};

export function setting(key) {
  if (!(key in SETTINGS)) throw new Error('Unknown setting ' + key);
  return SETTINGS[key].value;
}
