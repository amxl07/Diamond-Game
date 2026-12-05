# Phase 6: review fixes and the 5 December decisions in code

**Goal:** the review's fixes are in, and every decision of 5 December 2026 that needs code is built and tested: the admin's extra attempt, the privacy set, the `/hackathon` entry and the accessibility pass. Emails come in Phase 6b (`07b`); until then, anything that will send an email writes what it would send to the audit log.

## Before you start

1. **Branch.** `git checkout main && git pull && git checkout -b hackathon-phase6`. If the 5 December kit is unzipped but not committed (`git status` shows `DECISION-LOG-2026-12-05.md`, `07b-…`, `spec/hackathon/drafts/M5/` and others), commit it first on this branch as `hackathon: add the 5 December decisions and kit`, and run the tests: they must be green before you change anything. Push the branch when tests are green; Vercel makes a preview. Never push to `main`: it is production. I merge after I check the preview (HK-39).
2. **Read:**
   - `docs/hackathon/REVIEW-2026-12-04.md`: the review this phase starts from.
   - `docs/hackathon/DECISION-LOG-2026-12-05.md`: the reasons, the privacy notice text and the email texts.
   - `docs/hackathon/DECISIONS.md`: every decision, now with status Decided. `config/settings.js` already matches it and its test is green. Do not change a decision; if one looks wrong, say so in your report.
3. **Approved in advance for this phase** (the "ask me first" list in `00-start-here.md`):
   - The two Diamond changes, HK-37 and HK-8, and nothing else in Diamond.
   - New tables `hk_audit`, `hk_view_log`, `hk_privacy` and `hk_erasure` in `HK_TABLES` (all in `diamond.rows`).
   - An optional lifetime argument on the shared sign-in link maker, with Diamond's 7-day links unchanged.

## Part A: fixes from the review

1. **Own audit and view tables (HK-36).** Hackathon rows go to `hk_audit` and `hk_view_log`, not to Diamond's `audit` and `viewLog`.
   - Move every Hackathon write: refusals in `backend.js`, `audit()` and `viewLog()` in `engine/access.js`, the daily job, exports and admin views. Point the Hackathon admin's audit and view screens at the new tables.
   - Test: a Hackathon refusal, an admin view and the daily job add no row to `audit` or `viewLog`, and Diamond's `auditLog` shows no Hackathon row.
2. **Labels (HK-35).** The 27 proposed labels from the review, in `config/copy.js`. Test: no Hackathon screen model carries a field without a label.
3. **No rule IDs for owners (HK-38).** Owners see the message only; coaches and admins also see the ID. Keep the IDs in refusal messages and tests; strip them only in the owner's screens.
4. **`PROGRESS.md`:** the Phases 0 to 5 work went to `main`, not to a `hackathon` branch.
5. **Demo dates (HK-44):** the demo cohort's dates are relative to today.
6. **First Hackathon admin on a real database.** Today there is no way into the Hackathon on the live site.
   - `npm run setup` makes only a Diamond admin, and only a Hackathon admin can add Hackathon people.
   - Add a `--hackathon` flag: `npm run setup -- you@example.com "Your Name" --hackathon`. It uses the account with that email if there is one, keeping its Diamond role, or creates one with no Diamond role. It adds the person to `hk_people` as Hackathon admin, unless they are already there, and prints the sign-in link. Running it again is safe and prints a new link.
   - Put the logic in a function tested with the memory store.
   - Add the step to `docs/deploy-vercel.md`.

## Part B: the two Diamond changes

1. **HK-37.** Diamond's admin "people" list shows people with a Diamond role, with a "Show all accounts" switch that shows everyone.
2. **HK-8.** "Community" instead of "Hub" in Diamond's on-screen copy: the sign-in and set-password pages, the admin title, role names, help texts. Rephrase a sentence only where a plain swap reads wrongly. Code comments and the client's reference lists stay as they are.
3. Update only the Diamond tests that assert the old copy. All other Diamond tests pass unchanged.

## Part C: decisions in code

1. **Extra attempt (D4-2).** Admin function `grantExtraAttempt({ ownerId, missionId, reason })`.
   - Allowed when the mission is Needs resubmission after the final review (R4), or its resubmission window closed unused (R2). Once per mission. The reason is required.
   - It opens a new window of `resubmission.windowDays` from today and allows one more resubmission. The mission's history records the grant.
   - Logged in `hk_audit`. The coach sees "extra attempt granted" with the reason on the owner and in the queue. The owner's next step changes to the new due date.
   - Tests named D4-2, plus R2 and R4 still refusing without a grant, and a second grant refused.
2. **Privacy notice (HK-40).** The text in the decision log, version `privacy.noticeVersion`.
   - Every Hackathon person (owner, coach, admin) acknowledges it once per version before anything else in the Hackathon. Store `{ userId, version, at }` in `hk_privacy`.
   - Always reachable from the account menu.
   - Tests: a call before acknowledging is refused with HK-40, and a new version asks again.
3. **Self-export (HK-41).** Owner function `exportMyData`: all of the owner's own Hackathon rows as one JSON file, private fields included. "Download my data" in the account menu. Logged in `hk_audit`.
4. **Erasure (HK-42).** Erasure redacts; it never removes a row.
   - Owner function `requestErasure({ note })` ("Ask to erase my data", with a confirmation). The admin sees requests with their due date (`erasure.withinDays`).
   - Admin `scheduleErasure({ requestId })` sets the time to `erasure.noticeHours` from now and records the warning notice (sent in Phase 6b). Admin `cancelErasure` before that time, with a reason.
   - The daily job, or the admin's "Erase now" once the time has passed, runs it. Every row of every Hackathon table that belongs to the owner keeps only its structure: id, ownerId, cohortId, missionId, recordId, state, codes, dates and counts. Its content and history are emptied, and it gets `erasedAt`.
   - That includes the coach's records and notes about the owner, check-ins, scorecards, standby notes, Day 1 rows and the owner's `hk_people` and `hk_owners` rows.
   - The user account is redacted (name "Erased account", email `erased+<id>@invalid`, password cleared, sign-in off) only if the person has no Diamond role.
   - `hk_audit` gets one row with the counts. Audit and view-log rows are not redacted now; HK-43 handles them.
   - Tests named HK-42:
     - put a sentinel string in every text field of a full Mission 1 to 4 journey, erase, and find the sentinel nowhere in the store dump;
     - the cohort's counts and the coach's queue still work;
     - another owner and every Diamond row are untouched;
     - a person with a Diamond role keeps their account.
5. **Retention (HK-43).**
   - The daily job lists cohorts whose end (start + 13 weeks) is more than `retention.monthsAfterCohortEnd` months ago, on the admin page as "Due for erasure". The admin's "Erase cohort" schedules every owner's erasure with the 48-hour notice.
   - The daily job also redacts `hk_audit` and `hk_view_log` rows older than `retention.logDays` (their user ids and details).
   - Nothing irreversible runs without a person scheduling it, except the log redaction.
6. **The `/hackathon` entry (D5-5).**
   - `/hackathon` shows the sign-in page with the Hackathon's name and opens the Hackathon after sign-in, also for people with a Diamond role. Diamond's own sign-in page does not change.
   - On `/hackathon` only: "Email me a sign-in link". It always answers "If this email is enrolled in the Hackathon, a link is on its way." Only a Hackathon person gets a link: a set-password link that works once, for 1 hour. Limit one request per email per 15 minutes. Until Phase 6b, the link goes to the audit log instead of an email.
   - The admin's invite becomes the existing 7-day link, sent by email in Phase 6b.
7. **Accessibility (D5-6).** WCAG 2.2 AA on the Hackathon screens:
   - every field labelled;
   - keyboard reaches and works everything, in a sensible order, with visible focus;
   - errors are tied to their fields and announced;
   - contrast at least 4.5:1 for text;
   - the layout holds at 200% zoom and 320 px wide;
   - motion respects reduced-motion.
   Check with the keyboard and the browser's accessibility tree, fix what fails, and list what you checked in `PROGRESS.md`. No new dependency.

## Done when

- Every test named above passes. Diamond and the Hackathon are green on both stores (`npm test`, `npm run hk:test`, `npm run test:pg`).
- The settings test is still green, and `DECISIONS.md` is unchanged except for any new `HK-n` you had to add (status Default).
- `RULE-MATRIX.md` and `PROGRESS.md` are updated.
- The branch is pushed and its preview builds.

Commit: `hackathon: review fixes, first Hackathon admin and the 5 December decisions (Phase 6) HK-35 HK-36 HK-37 HK-38 HK-8 D4-2 HK-40 HK-41 HK-42 HK-43 D5-5 D5-6`.
