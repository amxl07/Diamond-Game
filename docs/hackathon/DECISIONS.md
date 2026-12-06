# Decisions register

Every rule the build follows. Each value lives in one place: `packages/hackathon/src/config/settings.js`, under the setting key shown, and a test keeps the two in step. To change a decision: change the setting, change its row here, and add a line to the change log at the end. Never scatter a value through the code.

On 5 December 2026 every open item was decided by the build team. The reasoning and the research behind each one is in `DECISION-LOG-2026-12-05.md`. Any of them can change later.

Status: **Source** = stated in the client's files · **Confirmed** = the client decided · **Decided** = decided by the build team, can change later · **Default** = proposed by Claude Code in a session, pending a decision · **Waiting** = needs the client's files.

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

## Programme rules decided on 5 December 2026

| ID | Question | Decision | Setting key | Status |
| --- | --- | --- | --- | --- |
| D3-1 | Is a declined Pain Scan request kept? | Yes. One current attempt per slot. A decline is kept with no reason asked, the slot reopens with attempt_no + 1, and the coach sees the declines. | `scanPlan.keepDeclinedAttempts: true` | Decided |
| D3-2 | At Checkpoint 3, whose 4 needs a coach reason? | The agreed score. The owner may self-rate 4 without a reason; the coach's agreed 4 needs one. | `scorecard.cp3FourNeedsReasonOn: 'agreed'` | Decided |
| D3-3 | Is the baseline scorecard coach-reviewed? | No. The baseline is the owner's own snapshot before any coaching: no coach or agreed score, evidence links optional (a warning at 3 or more), read-only once submitted. | `scorecard.baselineOwnerOnly: true` | Decided |
| D3-4 | At Checkpoint 1, may P3 to P6 rise above baseline? | Yes, with a warning. Blocking would punish an honest early gain; the warning asks the owner to check it. | `scorecard.cp1AboveBaseline: 'warn'` | Decided |
| D4-1 | Resubmission window | 7 days after the coach's feedback, the programme's weekly rhythm. | `resubmission.windowDays: 7` | Decided |
| D4-2 | After the one resubmission, a fix remains | The mission stays Needs resubmission and the next one stays locked. The admin may grant one extra attempt per mission, with a written reason: a new 7-day window and one more resubmission. The same grant reopens a window that closed unused. Logged in `hk_audit`; the owner and the coach are told. | `resubmission.adminMayGrantExtra: true` | Decided |
| D4-3 | Owner's note to the coach | Yes: one optional `owner_note_to_coach` per submission. In Mission 4 it also carries "I think this case was misclassified". | `submission.ownerNote: true` | Decided |
| D4-4 | What the owner sees of the coach record | Status, feedback, and which checks were fix or flag. Coach hints stay coach-only. | `coachRecord.ownerSees: ['status','feedback','checkOutcomes']` | Decided |
| D5-1 | Standby week | Missions 3, 4 and 5: each has a real-world test window that a quiet week can starve. M5 joins the setting with Mission 5 itself (`08a`, S10, S11). Missions 6 to 9: decided when their files arrive. One extra 7-day period per mission, asked for with a note; the test does not restart; test_length_days and the minimum of 3 runs are unchanged. | `standby.{missions:['M3','M4'], days:7, perMission:1}` | Decided |
| S9 | Does a standby week extend the resubmission window? | No. Standby is for practice, resubmission is for fixes; two clocks stay simple. A stuck owner gets the admin's extra attempt (D4-2). | `standby.extendsResubmission: false` | Decided |
| D5-2 | Unsupported lock or freeze | Yes: coach-directed reissue. Version 1 stays visible beside version 2 with the reason (L17). | `reissue.enabled: true` | Decided |
| D5-3 | Read-only under review | Yes, until Needs resubmission. Log rows and earlier versions are never overwritten. | built in | Decided |
| D5-4 | Admin access, retention, export, deletion | The admin sees statuses and counts, and opens content only through a logged view that leaves out private fields (HK-12). A coach sees only assigned owners. No one else, no AI, and no owner text leaves the app (V3, V6). The rest of the privacy set: notice HK-40, self-export HK-41, erasure HK-42, retention HK-43. Reviewed against India's DPDP Rules 2025; have a lawyer read the notice before May 2027. | `admin.contentAccess: 'logged-view'` | Decided |
| D5-5 | Sign-in from the Community link | A plain, stable link to `/hackathon` (the sign-in page with the Hackathon's name, opening the Hackathon after sign-in), placed in the Community. People are invited by email with a one-time link (valid 7 days) to set a password, then sign in with email and password; "Email me a sign-in link" on that page covers a forgotten password (Hackathon people only, so Diamond's sign-in is unchanged). No signed link from the Community: revisit only if the client's platform supports it and two sign-ins prove a problem. | `auth.communityLink: 'plain'` | Decided |
| D5-6 | Accessibility: voice notes, scribe, extended time | Text in any language (V12). No voice-note uploads: owners use their device's dictation, so no audio is stored. A helper may type for an owner who is present; nothing special is built. Extended time comes from the standby week and the admin's extra attempt (D4-2). Declarations stay in English until the client approves translations (HK-17). Hackathon screens meet WCAG 2.2 AA: keyboard, visible focus, labels, contrast, 200% zoom. | none | Decided |

## Build questions decided on 5 December 2026

| ID | Question | Decision | Setting key | Status |
| --- | --- | --- | --- | --- |
| HK-1 | What is the weekly check-in? | Four fields: owner-only fires this week, owner overrides this week, days the 20-minute slot was kept (0 to 7), one thing I need from my coach. Two missed check-ins in a row raise a coach alert. | `checkin.enabled: true` | Decided |
| HK-2 | Coach review time | Target 3 working days, shown on the coach queue, never enforced. | `coach.reviewTargetWorkingDays: 3` | Decided |
| HK-3 | Axis Finisher Award eligibility (M9-L) | All nine coach records Confirmed; baseline and three checkpoint scorecards Agreed. An honest "Did not hold" counts. On hold until Mission 9 is specified. | `award.enabled: false` | Decided |
| HK-4 | Day 1 carry-in | Owners upload the JSON file each flagship worksheet exports (D1V1, D1V3, D1V4, D1V5, D2V1) or type the items. P2 warns, never blocks. | `day1.importJson: true` | Decided |
| HK-5 | Notices | Email through Resend's HTTP API (plain `fetch`, no new package), from `notices@mail.<client domain>` with SPF, DKIM and DMARC set. Every notice is first an `hk_outbox` row: logged, retried by the daily job, and held while no key is set. Owners: invite and sign-in links, feedback ready, resubmission closes in 2 days, next mission open, weekly check-in reminder. Coaches: one daily digest (new submissions, two missed check-ins, resubmissions due). Owners can turn reminders off; service notices stay on. No owner content beyond the mission name. Free tier (100 a day) for the pilot; Pro when a day passes 80 sends. ZeptoMail is the fallback behind the same mailer. WhatsApp only if email is missed. | `notify.{channel:'email', provider:'resend', coachDigest:'daily', resubmissionReminderDays:2, checkinReminder:true}` | Decided |
| HK-6 | Missions 5 to 9 | Mission 5: the approved draft of 5 December 2026 in `spec/hackathon/drafts/M5/` (M5-Q1 to M5-Q12 below). Missions 6 to 9: the client's files. | none | Waiting |
| HK-7 | Cohort calendar | 13 weeks: M1 weeks 1–2, M2 week 3, M3 week 4 (Checkpoint 1), M4 weeks 5–6, M5 week 7, M6 week 8 (Checkpoint 2), M7 week 9, M8 weeks 10–11, M9 weeks 12–13 (Checkpoint 3). Editable per cohort; a pace guide only (P1). | `calendar.default` | Decided |
| HK-8 | "Hub" in the Diamond app | Yes: "Community" in Diamond's copy, done in Phase 6 with HK-37. It follows the client's own rule U1. | n/a | Decided |
| HK-9 | M2-A test_result: what a pair that is not a contradiction says | "Not a contradiction" (the worksheet's own phrase is "two topics, not a contradiction"). A pair is a "Contradiction" only when it is on the same subject and both cannot be true. | none | Decided |
| HK-10 | B2_D2V3 (Step 2: Fix the Flow) has eight warning checks in its code (one event per entry, Version A, dates, one seat, a clear end, what is passed on, a checkable condition, the rescue definition), but the spec attaches none to a field | Ported word for word, and not run until the client says which fields they belong to. They only warn, so nothing is blocked meanwhile. | none | Decided |
| HK-11 | Are row numbers and codes reused when a row is withdrawn or split? | Never. A withdrawn or split row keeps its code, and a new row takes the next number (L3), so a replacement fire can be fire 6 and a replacement person P9. Withdrawn rows do not count towards a table's maximum. Failure Groups are numbered in order: a pair joins a group that exists or starts the next one. | none | Decided |
| HK-12 | Does the admin's logged view of an owner's records show private fields? | No. Staff names stay between the owner and the coach (V2, V8). The admin's view is logged and leaves out `name_private`, also where a link shows it. | none | Decided |
| HK-13 | May an owner withdraw a run from the test log? | No. A run stays on the log, breaks as well as passes (L10). A wrongly logged run is edited, and its earlier text stays for the coach. Rows in every other table can be withdrawn with a reason and stay visible to the coach. | none | Decided |
| HK-14 | May an owner correct a Pain Scan entry before confirming it? | Not by editing it. An entry is never overwritten (L3): it is split, or its words are restored, and the new words take the next code. Entries made this way start unconfirmed (DEC-4). | none | Decided |
| HK-15 | What happens to the lock when a locked Anchor or a frozen workflow is changed? | The change is a new, dated version with a reason, in the record's change log (and the Freeze Record's `change_log`). The record stays locked and the lock moves to the new version. The Flow Choice links to the latest locked version when it is next saved; a link already made stays on the version it named. | none | Decided |
| HK-16 | How do the crosswalk's "required when" conditions read at submission? | As their words say: consent not Declined, the pair is a Contradiction, orders 2 and 3, the same weakness, Named, connected to the Anchor, the seat told, a rescue, extra effort or a workaround. Two never block: M3-B `end_date` ("If complete": the app cannot tell a finished order from one still running) and M4-G's Failure Note fields, which P11 checks against the result. Mission 3 with fewer than three orders needs a note to the coach, as Mission 2 does for fewer than three contradictions (D4-3). | none | Decided |
| HK-17 | What does the owner type for a declaration? | The sentence itself: "I name this Anchor in my own words." (L5) and "This is now my official way of working." (L11). Case, spacing and the closing full stop are ignored. A declaration in another language needs the client's approved wording (V12, D5-6). | none | Decided |
| HK-18 | What makes a Pain Scan record "confirmed" for P4? | The scan record exists and at least one of its entries is owner-confirmed. Only confirmed entries can be used in Mission 2 anyway (P5). | none | Decided |
| HK-19 | Which records can change in each mission state? | Locked: none. Submitted and Resubmitted: none (L15). Needs resubmission: only the records behind the checks the coach marked fix or flag (R7), plus the Freeze Record or Failure Note and, on Did not hold, the revised Version B (L11, L13); runs are added only in a standby week. After the final Needs resubmission: none (R4). Open and Confirmed: all, so catch-up scans, entry confirmations and dated decisions on a locked Anchor or frozen workflow go on. A submission keeps the version the coach reviewed; a later change is a new version beside it. | none | Decided |
| HK-20 | Can a coach change a coach record after saving its status? | No: a submission has one record (R3), and the mission has moved on. Afterwards the coach may add review minutes and, on M2-G, tick "lock verified" once the owner has locked the Anchor. A lock or freeze the evidence does not support is reissued (L17). | none | Decided |
| HK-21 | When do the coach's four-question checks let the owner lock the Anchor (L5)? | When all four are Pass on a coach record whose status is saved, so the coach has given feedback, not on a draft. That can be Confirmed or Needs resubmission. | none | Decided |
| HK-22 | Missions 5 to 9 before they are specified | Each opens as a hook when the mission before it is Confirmed (P12, P13). The app refuses a submission for them until the client's Mission files arrive (HK-6). | none | Decided |
| HK-23 | The Checkpoint 1 scorecard in the Mission 3 submission (P14) | The checkpoint_1 scorecard must be Submitted or Agreed. | none | Decided |
| HK-24 | Day 1 carry-in: which files are accepted, and how they are kept | A file whose `worksheet_id` is D1V1, D1V3, D1V4, D1V5 or D2V1 and whose `version` is 1.x (the worksheet kit's spec_version is 1.0). Fields the worksheet does not have are left out. Money is kept in whole paise. The app recalculates the reported NPR (the worksheet's own formula) and the skills total. The file's `flags_open` is kept. Every import or typed save is a new row: the latest is used and earlier ones stay. Typed items are added to the latest save. | none | Decided |
| HK-25 | When does the Mission 4 test start, and what counts after a restart? | The first run logged starts test T1 and pins the current Version B, Five Questions, Handover Checks and Test Rules (L9). A run needs Test Rules with a start date, and a start date needs P10. A confirmed change to a pinned record restarts the test: all its pins end, and the next run starts T2 on the current versions. The result counts only the latest test's runs; earlier runs stay on the log against their test. A freeze needs the workflow still pinned by the test that held. Once a test reads Did not hold it has ended: a revised Version B asks for no confirmation (L13), and a later run is a retest, T2. | none | Decided |
| HK-26 | M3-E `stray`: the Mission flags each event (GRANULARITY_DIFF) | The app keeps the list of stray event codes on M3-E: the events in no pair marked the same weakness, blank until a pair exists. A stray is not a failure. | none | Decided |
| HK-27 | How the scorecard moves | A stage opens once the stage before it is Submitted (SC-S3). The owner's part is read-only once submitted, except a Checkpoint 1 the coach marked in a Needs resubmission (R7). The coach scores a submitted checkpoint; with all six agreed scores set it is Agreed and read-only. Evidence links are the owner's own records of the types listed for the parameter. Checkpoint 1 is written while Mission 3 can be written (P7, L15). A stage limit refuses the save; a missing evidence link, count or next improvement refuses the submission. The coach's "scorecard confirmed" can be Pass only once the card is Agreed (the M3-H hint). | none | Decided |
| HK-28 | Check-in weeks | Programme weeks count from the cohort's start date; a check-in names the first day of a week that has started. A second save for the same week changes it and keeps the earlier answers. A week is missed when it has ended with no check-in, counting from the week the owner enrolled; the coach alert shows while the two latest ended weeks are both missed. | none | Decided |
| HK-29 | Enrolment | The admin creates a cohort (the default calendar from its start date), adds coaches and enrols owners. An account with the same email is used, not duplicated (one account across programmes), and a person has one Hackathon role. Enrolment writes Mission 1's row as Open. Sign-in links come with the API (Phase 5). New accounts have no Diamond role, so Diamond's own checks refuse them; Diamond's admin "people" list does show them. | none | Decided |
| HK-30 | Can a Scan Plan slot change after its Pain Scan exists? | Not its person or its consent: the scan was made with that person's consent (E3). The rest of the slot can change. A Pain Scan saved with no person takes the slot's. | none | Decided |
| HK-31 | Which programme does a signed-in person see? | The web app asks the Hackathon's `me` first. It writes no audit row, and it says whether the person also has a Diamond role. Diamond's `me` is asked only for Diamond people and for someone not signed in, so Diamond's audit log is as it was. One programme: straight in. Both: Diamond first, with "Open the Hackathon" in the account menu (and "Open the Diamond Game" back). | none | Decided |
| HK-32 | What does the admin's export of one owner hold? (D5-4) | Every Hackathon row with the owner's id, as one JSON file the admin downloads, private fields left out (HK-12), logged in `hk_view_log` and `hk_audit`. Owners also export their own data (HK-41). | none | Decided |
| HK-33 | What does the daily job do? | It counts what needs someone today: owners with two missed check-ins, owners stuck after a resubmission, standby weeks that ended yesterday. It keeps the counts in the audit log. It changes no state: windows, standby weeks and missed weeks are worked out from dates whenever they are read. The notices that follow come with HK-5 (Phase 6). | none | Decided |
| HK-34 | When the admin assigns a new coach | The earlier coach is kept in the owner's coach history, and the coach records they wrote stay theirs. From then on only the new coach reaches the owner (V8). | none | Decided |
| HK-35 | Labels for the 27 fields with no client label | The labels in `REVIEW-2026-12-04.md`, in `config/copy.js`. Screens never show a raw field name. | none | Decided |
| HK-36 | Where Hackathon audit and view rows go | Their own tables, `hk_audit` and `hk_view_log`. Diamond's audit log and export never show a Hackathon row. | none | Decided |
| HK-37 | Hackathon-only accounts in Diamond's admin "people" list | Hidden: the list shows people with a Diamond role, with a "Show all accounts" switch. With HK-8, the only Diamond change approved. | none | Decided |
| HK-38 | Rule IDs on screens | Owners see the message only. Coaches and admins also see the rule ID. | none | Decided |
| HK-39 | How changes reach production | Each phase on its own branch from `main`, checked on its Vercel preview, then merged. Previews use a second Supabase project (Preview-only environment variables), never the production database. `main` is production. | none | Decided |
| HK-40 | Privacy notice | Shown at first sign-in and acknowledged once per version; always in the account menu. Says what is kept, who sees it, how long, how to export and how to ask for erasure (text in `DECISION-LOG-2026-12-05.md`). A new version asks again. | `privacy.noticeVersion: 1` | Decided |
| HK-41 | Owner self-export | From the account menu: all of the owner's own Hackathon data as one JSON file, private fields included (they are the owner's). Logged in `hk_audit`. | `privacy.ownerExport: true` | Decided |
| HK-42 | Erasure on request | The owner asks in the app ("Ask to erase my data") or by email. The admin confirms, the app emails a 48-hour notice, then redacts: each of the owner's rows keeps its id, dates and state, and loses all content and history. The account is redacted too if it has no Diamond role. Done within 30 days. Audit rows hold no content and stay one year. Redaction, never a deleted row. | `erasure.{onRequest:true, noticeHours:48, withinDays:30}` | Decided |
| HK-43 | How long data is kept | 12 months after the cohort ends, so alumni can come back and the Diamond step (M9-M) can use it. The daily job lists cohorts that are due; the admin runs the erasure for the cohort, with the 48-hour notice. Audit and view-log rows: one year, then redacted. | `retention.{monthsAfterCohortEnd:12, logDays:365}` | Decided |
| HK-44 | Demo data dates | Relative to today, so the demo never looks stale in front of the client. | none | Decided |
| HK-45 | The privacy notice's `{support}` before `HK_SUPPORT_EMAIL` is set | The notice reads "or email the programme team". Set `HK_SUPPORT_EMAIL` in Vercel and the address takes its place. | none | Default |
| HK-46 | What an erasure keeps, and what follows it | Each row keeps its ids, state and status, codes (row codes, stages, the coach's check outcomes, so the cohort's patterns still count), dates, numbers and yes or no values; every text becomes empty and every list or object empty. The erased owner leaves the Hackathon: their people row is marked erased, so they have no Hackathon role, and the coach's queue, the owner lists and the admin's cases skip them. The log redaction after `retention.logDays` clears the user and owner ids and the details, and keeps what was done and when. | none | Default |

## Mission 5 (approved draft, 5 December 2026)

The draft in `spec/hackathon/drafts/M5/` is approved as written. Its twelve open points are decided:

| ID | Decision | Rules |
| --- | --- | --- |
| M5-Q1 | Build from the approved draft. If the client's own Mission 5 file arrives, it ranks above it and every difference is listed. | all |
| M5-Q2 | B3L3 is part of M5-C Seat Cards: per-decision answers on each card, the audit and review agreement on the pack. | M5-C |
| M5-Q3 | A limit is held once, on the Seat Card (as DEF-1). | M5-B, M5-C |
| M5-Q4 | Limit fields skip the money flag; amounts stay private to the owner and coach (V4). | F13 |
| M5-Q5 | Exactly ten decisions, as B3L1. | M5-A |
| M5-Q6 | Six stages only in Step Ownership (DEC-1). | M5-B |
| M5-Q7 | A card becomes Official by the typed declaration "This is now my official way of working.", with a server timestamp. | L20 |
| M5-Q8 | A standby week for the handover test. | S10, S11 |
| M5-Q9 | Official, Adjusted or Withdrawn completes Mission 5, each with its evidence. | L22, K7 |
| M5-Q10 | Observed decisions are OD1, OD2. | A14 |
| M5-Q11 | The seat holder is picked from the Person Register, with "Add a person" inline. | A10 |
| M5-Q12 | The Diamond line stays hidden until the client gives its wording. | U5 |

## Change log

| Date | Change |
| --- | --- |
| 2026-12-05 | Every open item decided (D3-1 to D5-6, S9, HK-1 to HK-34), HK-35 to HK-44 added, the Mission 5 draft approved. D4-2 changed to allow the admin's extra attempt. |
| 2026-12-06 | Phase 6: HK-45 and HK-46 added as defaults. |
