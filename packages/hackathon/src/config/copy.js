// Words the app shows that the engine needs. Each is the client's own wording where the spec has it (the source is
// named beside it); the rest is plain app copy. Copy rules: "Community", never "Hub" (U1); approved names exactly (U2).
import { SCAN_PLAN } from './generated/scan-plan.js';

export const COPY = {
  // L7, Mission 2 Block 7: shown when the owner locks the Anchor. It never blocks.
  lockNotice: 'Locking means that for this round you stop adding scans and stop looking for other Anchors.',
  // DEC-3: typed declarations, no signature. The owner types the sentence (HK-17).
  anchorDeclaration: 'I name this Anchor in my own words.',
  freezeDeclaration: 'This is now my official way of working.',
  officialDeclaration: 'This is now my official way of working.', // L22, M5-Q7: the same sentence makes a Seat Card Official
  // L22, B3L5: once Official, a card changes only by a dated decision.
  officialLocked: 'Once official, the card changes only by a deliberate decision, never by a quiet tweak.',
  // F14, B3L5's own words: the coach's prompts on the handover logs.
  cleanOverrideLog: 'A log with no overrides should make you ask whether every step-in was logged.',
  conditionNotMet: 'The condition was not met, so this was an escalation outside the rule. Is the condition clear to the seat?',
  // Mission 6 (F14, L27): the coach decides an instance not paid for yet and a flow stable on other evidence (his
  // dictionary); a date no document backs is the worksheet's honest result (B4_D3V1).
  notCompleted: 'payment has not been received for it yet. You decide whether it counts as a completed instance.',
  notProven: 'The honest next step is to find the paper. That is a valid result.',
  otherEvidence: 'Read what the owner gave, and decide whether it shows the flow holds up under real work, without the owner rescuing it.',
  // HK-59, HK-69: the expected figure stays on paper. B4L1 section 3's own guidance, with Mission 7 for its "Lesson 5".
  expectedOnPaper: 'Write down the Net Profit Ratio you quietly expect for this flow, and why. You recorded a reported figure on Day 1. This is your gut figure for this one flow. The app does not keep this number, so write the figure on paper, fold it, and put it away. Do not type it here. You will bring it to Mission 7, where three figures are set side by side: the reported one, this one, and the one built from evidence. The gap between them is a finding in its own right. It is not an embarrassment.',
  // Mission 7. L33, U7: the owner types B4L5's freeze sentence (DEC-3, no signature). L34, R9: after the freeze the
  // number is never edited; B4L5's words. HK-59: the expected figure is typed once (B4L5). F12: B4L4's instruction on a
  // parked fix.
  baselineDeclaration: 'This is where my business honestly is today. It is a measurement, not a target.',
  baselineFrozen: 'Your baseline is frozen. The number and the records behind it are read-only: a genuine error gets a dated correction note beside it, never an edit. Only your coach can direct a reissue, for a material issue.',
  expectedTypedOnce: 'Your expected figure is typed once, exactly as you wrote it on paper. A guess only teaches you something if you never edit it.',
  correctionBeforeFreeze: 'A correction note is for after the freeze. Before it, fix the evidence itself.',
  parkedFix: 'When you name a gap, you will want to fix it. Park it. This worksheet records. It does not repair. Change no price, discount or cost.',
  // Mission 9. L45: the owner types B6_D3V3's lock sentence (DEC-3, no signature). The end of the programme window.
  lockDeclaration: 'These numbers and this trigger are locked before I begin. I will not rewrite them.',
  programmeEnded: 'Mission 9 is confirmed. The programme window has ended.',
  // L41, B5_D3V2's own words: what a loop is for.
  loopsWatch: 'Each loop watches and corrects. None of them changes a price, a discount or a cost.',
  // E9, Deliverable 3: shown when a person declines a Pain Scan.
  declined: SCAN_PLAN.behaviours.find(b => b.id === 'E9').text,
  // S6, Mission 3 Block 7: a standby week is never a penalty.
  standbyNotPenalty: 'Standby weeks are there for this.',
  // F9: the coach's system prompts, in the worksheets' words (B2L2 trace_method, B2L5 test log).
  memoryOnly: '“Memory only” is allowed but weaker: memory changes, records do not.',
  cleanLog: 'A log with no breaks should make you suspicious, not proud. Did you log every rescue, extra effort and workaround?',
  rescueAndEscalation: 'You answered Yes to both. Which was it? If your stated condition was met and used, that is the system working, not a rescue. If you stepped in because you had a feeling, that is a rescue. Answer one of them No.',
  // F11: self-check answers sit beside the notes and carry no penalty.
  selfCheck: 'A self-check answer carries no penalty. The notes decide.',
  // D5-5: "Email me a sign-in link" answers the same way whoever asks.
  linkAnswer: 'If this email is enrolled in the Hackathon, a link is on its way.',
};

// HK-35: labels for the 27 fields the client's files leave without one (REVIEW-2026-12-04.md), until the client
// approves wording. Screens never show a raw field name.
export const LABELS = {
  'M1-D2.scan_id': 'Scan',
  'M2-A.person_ref_a': 'Person (entry A)', 'M2-A.person_ref_b': 'Person (entry B)',
  'M2-A.seat_a': 'Seat (entry A)', 'M2-A.seat_b': 'Seat (entry B)', 'M2-A.test_result': 'Contradiction test result',
  'M2-C.scan_id_a': 'Scan (entry A)', 'M2-C.scan_id_b': 'Scan (entry B)', 'M2-C.chain_complete': 'Evidence chain complete',
  'M2-F.version_no': 'Version', 'M4-A.version_no': 'Version',
  'M2-F.solution_words_found': 'Solution words found', 'M3-D.solution_words_found': 'Solution words found',
  'M2-F.names_found': 'Names found', 'M3-A.anchor_version_ref': 'Locked Anchor version', 'M3-D.verdict_words_found': 'Verdict words found',
  'M3-D.linked_fire_no': 'Linked fire', 'M3-E.pair_id': 'Pair', 'M3-F.owner_rescue_count': 'Owner rescues',
  'M4-A.bottleneck_ref': 'Bottleneck Note', 'M4-A.failure_group_id': 'Failure group', 'M4-A.flow_ref': 'Workflow',
  'M4-E.entry_timestamp': 'Logged at', 'M4-G.frozen_version_no': 'Frozen version', 'M4-G.status': 'Status',
  'M4-G.change_log': 'Change log', 'M4-G.revised_version_no': 'Revised version',
};

export { ruleIds } from './rule-ids.js'; // HK-38

// HK-66 (the client, 12 December 2026): the note under the Hackathon's sign-in form, in place of the privacy set.
// {support} is HK_SUPPORT_EMAIL; until it is set, the last sentence is eraseNoSupport.
export const SIGN_IN_NOTE = {
  text: 'What you write here is seen only by you and your coach. The programme admin sees your progress, not your private figures. Other owners never see your work, nothing is posted to the Community for you, and no AI reads it.',
  erase: 'To have your data erased, email {support}.',
  eraseNoSupport: 'To have your data erased, ask your coach.',
};

// HK-40: the privacy notice, version 1, as written in DECISION-LOG-2026-12-05.md. {support} is HK_SUPPORT_EMAIL.
// Switched off since 12 December 2026 (HK-66).
export const PRIVACY_NOTICE = {
  title: 'Your data in the Be The Rod Hackathon',
  sections: [
    ['What we keep.', 'What you write in your missions, check-ins and scorecards, and the names you add to your Person Register. It is stored with this app\'s hosting providers.'],
    ['Who sees it.', 'You, and the coach assigned to you. The programme admin sees your progress. If the admin opens your work, the app records it, and staff names stay hidden from them. Other owners never see your work.'],
    ['What we never do.', 'No AI reads your work, and nothing you write is sent anywhere else. Our emails only name the mission.'],
    ['How long.', 'Until 12 months after your cohort ends. Then it is erased, and we email you 48 hours before.'],
    ['Your choices.', 'Download everything you wrote at any time ("Download my data" in your account). Ask us to erase it ("Ask to erase my data", or email {support}). We do it within 30 days and email you 48 hours before. A short record that something happened (who, what and when, with none of your words) is kept for one year.'],
    ['Staff names.', 'Write them only in the fields marked private.'],
  ],
  button: 'I\'ve read this',
};

// HK-5: the emails, word for word from the decision log (notify/outbox.js adds the sign-off and the footer). No owner
// content beyond the mission's number and name; the coach's digest also names the owner. `reminder` marks the ones an
// owner can turn off; the rest are service notices and always go.
// HK-54: what a person was trying to do when the app stopped them, on the admin's Pilot page.
export const FN_LABELS = {
  submitMission: 'Submit a mission', resubmitMission: 'Resubmit a mission', saveRecord: 'Save a record', addRow: 'Add a row',
  editRow: 'Change a row', withdrawRow: 'Withdraw a row', splitEntry: 'Split an entry', restoreEntry: 'Restore an entry',
  confirmEntry: 'Confirm an entry', recordChange: 'Record a change', lockAnchor: 'Lock the Anchor', freezeWorkflow: 'Freeze the workflow',
  makeCardOfficial: 'Make a card Official', requestStandby: 'Ask for a standby week', saveScorecard: 'Save a scorecard',
  submitScorecard: 'Submit a scorecard', importDay1: 'Import a Foundation file', saveDay1: 'Save Foundation items', saveCheckin: 'Save a check-in',
  requestErasure: 'Ask to erase my data', setReminders: 'Turn reminders on or off', saveCoachRecord: 'Save a coach record',
  startReview: 'Start a review', scoreScorecard: 'Score a scorecard', directReissue: 'Direct a reissue', setPassword: 'Choose a password',
  requestSignInLink: 'Email me a sign-in link', acknowledgePrivacy: 'Read the privacy notice', enrolOwner: 'Enrol an owner',
  addCoach: 'Add a coach', createCohort: 'Create a cohort', grantExtraAttempt: 'Grant an extra attempt', scheduleErasure: 'Schedule an erasure',
};

export const EMAIL_SIGNOFF ='TFS Team'; // changed 8 December 2026 (DECISIONS.md change log)
export const EMAIL_FOOTER = 'Questions? Reply to this email or write to {support}.';
export const EMAIL_FOOTER_NO_SUPPORT = 'Questions? Reply to this email.';
export const EMAIL_REMINDERS = 'You can turn reminders off in your account.';
export const DIGEST_PARTS = { submissions: 'New submissions', checkins: 'Owners with two missed check-ins', resubmissions: 'Resubmissions due in {days} days' };
export const EMAILS = {
  feedbackReady: { subject: 'Your coach has reviewed Mission {n}', body: 'Your coach\'s feedback on Mission {n}, {name}, is ready: {link}' },
  resubmissionDue: { reminder: true, subject: 'Mission {n}: {days} days left to resubmit', body: 'Your window to resubmit Mission {n} closes on {date}. Fix what your coach marked, then resubmit: {link}' },
  nextMission: { subject: 'Mission {n} is open', body: 'Your coach confirmed Mission {prev}. Mission {n}, {name}, is open: {link}' },
  checkin: { reminder: true, subject: 'Your weekly check-in', body: 'This week\'s check-in takes two minutes: {link}' },
  digest: { subject: 'Today in the Hackathon: {k} to review', body: '{list}\n\nYour queue: {link}' },
  invite: { subject: 'Your place in the Be The Rod Hackathon', body: 'You have been enrolled in the Be The Rod Hackathon. Set your password with this link. It works once, for 7 days: {link}. After that, sign in at {app}/hackathon.' },
  signInLink: { subject: 'Your sign-in link', body: 'Choose a new password with this link. It works once, for 1 hour: {link}. If you did not ask for it, ignore this email.' },
  extraAttempt: { subject: 'Mission {n}: one more attempt', body: 'The programme team has given one more attempt at Mission {n}. The new window closes on {date}: {link}' },
  // HK-66: an erasure the admin starts (an emailed request, or a test person), while the owner has no download.
  erasureNotice: { subject: 'Your Hackathon data will be erased on {date}', body: 'Your Hackathon data will be erased on {date} at {time} IST. If this is a mistake, reply to this email.' },
  erasureWarning: { subject: 'Your Hackathon data will be erased on {date}', body: 'As you asked, your Hackathon data will be erased on {date} at {time} IST. To keep a copy, download it first: {link}. If this is a mistake, reply to this email.' },
  retentionWarning: { subject: 'Your Hackathon data will be erased on {date}', body: 'Your cohort ended 12 months ago, so your Hackathon data will be erased on {date} at {time} IST. To keep a copy, download it first: {link}. If this is a mistake, reply to this email.' },
};
export const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
