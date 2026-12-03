# Decisions register

Every question the client has not answered yet, with the default this build uses. Each default lives in one place: `packages/hackathon/src/config/settings.js`, under the setting key shown. When the client answers, change the setting, set its status to `Confirmed`, and record the date here. Never scatter a default through the code.

Status: **Default** = our proposal, pending the client · **Confirmed** = the client decided · **Source** = stated in the client's files.

## Already decided by the client (apply as written)

| ID | Decision | Where it bites |
| --- | --- | --- |
| DEC-1 | Six stages only: enquiry, quotation, approval, delivery, invoicing, payment. The worksheets' "Other step" is not carried into the app. | M3-C, M3-D, M4-B, M4-C, M4-E |
| DEC-2 | Test result: Held only with zero owner rescues, zero extra effort, zero workarounds and zero reappearances across at least 3 real runs. A run not held as designed is not a break on its own. Rescues escalated by the stated condition are not rescues. Fewer than 3 runs: "Too few runs to say". | M4-F, M4-G |
| DEC-3 | Typed declarations for the Anchor lock and the freeze. No signature fields. | M2-F, M4-G |
| DEC-4 | Pain Scan entries are confirmed one by one (owner_confirmed per entry). | M1-D2, M2-A |
| DEC-5 | Stakes is multi-select: Time, Money, Reputation, Peace of mind. | M2-A |
| DEC-6 | Mission 1 facts may be typed twice; Mission 3 facts are linked, not retyped. | All |
| DEF-1 | One Test Rules record (M4-D). | M4-D |
| DEF-2 | M3-C up to six rows per order, one per stage; M3-D five or more events overall. | M3-C, M3-D |
| DEF-3 | Date picker; "not proven" only where the Mission allows it (M3-C real_date, M6-D). | Dates |
| DEF-4 | Optional `linked_fire_no` on Execution Events. | M3-D |
| Handover | Test window default 7 days, extendable to 10. Minimum 3 real runs. No downloadable PDF worksheets in the app. Scope: Missions 1 to 4. | M4 |

## Open: defaults this build uses

| ID | Question | Default | Setting key | Status |
| --- | --- | --- | --- | --- |
| D3-1 | Is a declined Pain Scan request kept? | One current attempt per slot. A decline is saved with no reason; the slot reopens with attempt_no + 1. | `scanPlan.keepDeclinedAttempts: true` | Default |
| D3-2 | At Checkpoint 3, whose 4 needs a coach reason? | The agreed score. The owner may still self-rate 4. | `scorecard.cp3FourNeedsReasonOn: 'agreed'` | Default |
| D3-3 | Is the baseline scorecard coach-reviewed? | Owner only; no coach or agreed score; evidence links optional (warning at 3+); read-only once submitted. | `scorecard.baselineOwnerOnly: true` | Default |
| D3-4 | At Checkpoint 1, may P3 to P6 rise above baseline? | Yes, with a warning. | `scorecard.cp1AboveBaseline: 'warn'` | Default |
| D4-1 | Resubmission window | 7 days after the coach's feedback. | `resubmission.windowDays: 7` | Default |
| D4-2 | After the one resubmission, a fix remains | Stays Needs resubmission; next mission locked; Admin sees the case. Proposed extra: Admin may grant one more attempt with a logged reason (off by default). | `resubmission.adminMayGrantExtra: false` | Default |
| D4-3 | Owner's note to the coach | One optional `owner_note_to_coach` per submission; also carries "I think this case was misclassified" in Mission 4. | `submission.ownerNote: true` | Default |
| D4-4 | What the owner sees of the coach record | Status, feedback, and which checks were fix or flag. Coach hints are coach-only. | `coachRecord.ownerSees: ['status','feedback','checkOutcomes']` | Default |
| D5-1 | Standby week | Missions 3 and 4; one extra 7-day period per mission; owner asks with a note; the test does not restart; test_length_days unchanged; minimum 3 runs unchanged. | `standby.{missions:['M3','M4'], days:7, perMission:1}` | Default |
| S9 | Does a standby week extend the resubmission window? | No. | `standby.extendsResubmission: false` | Default |
| D5-2 | Unsupported lock or freeze | Coach-directed reissue: version 1 stays visible beside version 2 with the reason (L17). | `reissue.enabled: true` | Default |
| D5-3 | Read-only under review | Yes, until Needs resubmission; log rows and earlier versions never overwritten. | built in | Default |
| D5-4 | Admin access, retention, export, deletion | Admin sees statuses and counts; content only through a logged view. No deletion. Export of one owner's data as JSON. Needs a client decision and legal advice: India's DPDP Rules bring notice, consent, retention, erasure and data-principal rights into force on 12 May 2027. | `admin.contentAccess: 'logged-view'` | Default, needs client |
| D5-5 | Sign-in from the Community link | The app's own sign-in, with sign-in links made by Admin. A signed link from the Community later. | `auth.communityLink: 'plain'` | Default, needs client |
| D5-6 | Accessibility: voice notes, scribe, extended time | Text in any language accepted; extended time through a standby week; voice notes and scribe not designed. | none | Default, needs client |

## Open: new questions raised by this plan

| ID | Question | Default | Setting key | Status |
| --- | --- | --- | --- | --- |
| HK-1 | What is the weekly check-in? | Four fields: owner-only fires this week, owner overrides this week, days the 20-minute slot was kept (0 to 7), one thing I need from my coach. Two missed check-ins in a row raise a coach alert. | `checkin.enabled: true` | Default |
| HK-2 | Coach review time | Target 3 working days, shown on the coach queue, never enforced. | `coach.reviewTargetWorkingDays: 3` | Default |
| HK-3 | Axis Finisher Award eligibility (M9-L) | All nine coach records Confirmed; baseline and three checkpoint scorecards Agreed. An honest "Did not hold" counts. On hold until Mission 9 is specified. | `award.enabled: false` | Default |
| HK-4 | Day 1 carry-in | Owners upload the JSON file each flagship worksheet exports (D1V1, D1V3, D1V4, D1V5, D2V1) or type the items. P2 warns, never blocks. | `day1.importJson: true` | Default |
| HK-5 | Notices | Email in Phase 6: feedback ready, resubmission due in 2 days, next mission open, check-in reminder. WhatsApp later (utility messages, about Rs 0.115 each before GST). | `notify.channel: 'email'` | Default |
| HK-6 | Missions 5 to 9 | Need the client's Mission 5 to 9 files and the Codex R1. | none | Waiting |
| HK-7 | Cohort calendar | 13 weeks: M1 weeks 1–2, M2 week 3, M3 week 4 (Checkpoint 1), M4 weeks 5–6, M5 week 7, M6 week 8 (Checkpoint 2), M7 week 9, M8 weeks 10–11, M9 weeks 12–13 (Checkpoint 3). Editable per cohort; a pace guide only (P1). | `calendar.default` | Default |
| HK-8 | "Hub" in the Diamond app | Rename to "Community" in Diamond copy (U1) the next time Diamond is touched. | n/a | Proposed |
| HK-9 | M2-A test_result: what a pair that is not a contradiction says | "Not a contradiction" (the worksheet's own phrase is "two topics, not a contradiction"). A pair is a "Contradiction" only when it is on the same subject and both cannot be true. | none | Default |
| HK-10 | B2_D2V3 (Step 2: Fix the Flow) has eight warning checks in its code (one event per entry, Version A, dates, one seat, a clear end, what is passed on, a checkable condition, the rescue definition), but the spec attaches none to a field | Ported word for word, and not run until the client says which fields they belong to. They only warn, so nothing is blocked meanwhile. | none | Default |
| HK-11 | Are row numbers and codes reused when a row is withdrawn or split? | Never. A withdrawn or split row keeps its code, and a new row takes the next number (L3), so a replacement fire can be fire 6 and a replacement person P9. Withdrawn rows do not count towards a table's maximum. Failure Groups are numbered in order: a pair joins a group that exists or starts the next one. | none | Default |
| HK-12 | Does the admin's logged view of an owner's records show private fields? | No. Staff names stay between the owner and the coach (V2, V8). The admin's view is logged and leaves out `name_private`, also where a link shows it. | none | Default |
| HK-13 | May an owner withdraw a run from the test log? | No. A run stays on the log, breaks as well as passes (L10). A wrongly logged run is edited, and its earlier text stays for the coach. Rows in every other table can be withdrawn with a reason and stay visible to the coach. | none | Default |
| HK-14 | May an owner correct a Pain Scan entry before confirming it? | Not by editing it. An entry is never overwritten (L3): it is split, or its words are restored, and the new words take the next code. Entries made this way start unconfirmed (DEC-4). | none | Default |
| HK-15 | What happens to the lock when a locked Anchor or a frozen workflow is changed? | The change is a new, dated version with a reason, in the record's change log (and the Freeze Record's `change_log`). The record stays locked and the lock moves to the new version. The Flow Choice links to the latest locked version when it is next saved; a link already made stays on the version it named. | none | Default |
