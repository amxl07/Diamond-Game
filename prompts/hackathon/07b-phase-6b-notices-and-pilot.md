# Phase 6b: email notices, pilot measures and the pilot on the live site

**Goal:** the Hackathon sends its emails, the admin can watch the pilot, and a test cohort of three completes Mission 1 on the live site. Needs Phase 6 (`07-phase-6-pilot.md`) on `main`.

**Parts A to C are done and on `main` (6 December 2026). Only Part D remains.**

## Before you start

1. **Work on `main`:** `git checkout main && git pull`. Commit and push when green; Vercel deploys it (HK-39).
2. **Read** HK-5 in `docs/hackathon/DECISIONS.md`, and the "Notices" section and the email table in `docs/hackathon/DECISION-LOG-2026-12-05.md`. Use those subjects and bodies word for word.
3. **Approved in advance:** a new table `hk_outbox` in `HK_TABLES`, and calls to Resend's HTTP API with `fetch`. No email package.

## Part A: the mailer and the outbox

1. **`hk_outbox`.** Every notice is first a row: `{ to, userId, kind, subject, body, status, attempts, lastError, createdAt, sentAt, providerId }`. Status is queued, sent, failed or held.
2. **Mailer** (`packages/hackathon/src/notify/`): one interface, `send({ to, subject, text, replyTo })`, with two adapters:
   - `resend`: `POST https://api.resend.com/emails` with `Authorization: Bearer RESEND_API_KEY`.
   - `log`: writes nothing out and marks the row held. Used whenever `RESEND_API_KEY` is not set: tests, local, and any preview without a key.
   The provider comes from `notify.provider`. Keep the adapter shape simple enough that a ZeptoMail adapter is one more file later.
3. **Environment variables:**
   - `RESEND_API_KEY`;
   - `HK_MAIL_FROM` (for example `Be The Rod Hackathon <notices@mail.example.com>`);
   - `HK_SUPPORT_EMAIL` (reply-to, and `{support}` in the notice);
   - `HK_MAIL_DAILY_CAP` (default 100, Resend's free plan).
   Add them to `.env.example` and `docs/deploy-vercel.md`.
4. **Sending.** An event writes the row and tries to send at once. A failure stays failed and the daily job retries it, up to 3 attempts.
   - When today's sends reach the cap, rows wait as queued for tomorrow.
   - When a day passes 80 sends, the admin page shows a warning to upgrade or switch provider.
5. **Content rule.** No owner content in any email beyond the mission's number and name, and in the coach digest the owner's name. Test it: an owner's text with a sentinel string never appears in an outbox row.

## Part B: the notices

1. **Owners:**
   - invite, at enrolment (the existing 7-day link);
   - sign-in link, from "Email me a sign-in link" on `/hackathon` (Phase 6 built the request);
   - feedback ready;
   - next mission open;
   - resubmission closes in `notify.resubmissionReminderDays` days (daily job);
   - weekly check-in reminder on the last day of a programme week with no check-in (daily job, if `notify.checkinReminder`);
   - extra attempt granted (D4-2);
   - erasure warning, `erasure.noticeHours` before (HK-42, HK-43).
2. **Coaches:** invite, and one daily digest from the daily job when there is something: new submissions, owners with two missed check-ins (HK-1), resubmissions due. Also "extra attempt granted".
3. **Turning reminders off.** Owners can turn reminders off in their account (the resubmission and check-in reminders). Service notices always go.
4. **Links** go to `APP_URL` plus the right screen.
5. **The admin page** lists the outbox (newest first, filter by status) with a "Send again" for failed rows.
6. **Tests** named HK-5: one per notice and its trigger; reminders off; the cap; retries; held without a key; no owner content.

## Part C: pilot measures

An admin page for the pilot:

- missions confirmed per owner;
- median days from submission to coach record;
- resubmission rate per check (the patterns, cohort-wide);
- standby weeks used and extra attempts granted;
- flags per record;
- score movement from baseline to Checkpoint 1;
- the trend in owner-only fires and overrides from the check-ins;
- emails sent, failed and held this week.

## Part D: the pilot on the live site

There are no real users yet, so this runs on the live site and its database (HK-39, changed 6 December 2026). Parts A to C are already on `main`. Start with `git checkout main && git pull`.

1. **Production variables.** I set these in Vercel for **Production**, then redeploy. Ask me if they are missing:
   - `RESEND_API_KEY`, `HK_MAIL_FROM` and `HK_SUPPORT_EMAIL`;
   - `APP_URL`, if it is not set yet.
   Then check `https://<site>/api/health`.
2. **The first Hackathon admin.** With `DATABASE_URL` and `APP_URL` of production in `.env`, run `npm run setup -- <my email> "<my name>" --hackathon` and give me the link it prints. I open it, choose a password and read the notice.
3. **A test cohort** named "Test cohort", with a coach and an owner named "Test coach" and "Test owner". Use the email addresses I give you; plus-addresses of one Gmail inbox are fine (`name+coach@gmail.com`).
   - Enrol them; the invites must arrive.
   - The owner signs in from `/hackathon` and acknowledges the notice.
   - Scan Plan, three scans, submit.
   - Run the daily job by hand: `curl -H "Authorization: Bearer $CRON_SECRET" https://<site>/api/hk/jobs/daily`. The coach's digest arrives. The coach confirms.
   - Mission 2 opens and the owner's email arrives.
   - Then try "Email me a sign-in link", "Download my data", and an erasure request through to "Erase now" on the test owner.
4. **Check by hand** on the live site, with the keyboard: the erase confirmation, the extra-attempt dialog and the Erasure page. Also check 320 px width and 200% zoom (D5-6).
5. **Note in `PROGRESS.md`** what passed, every email that arrived, and anything that failed.
6. **Before the first real cohort enrols:** erase every "Test" owner and coach (HK-42) so they leave every list. Then switch HK-39 back to branches and previews.

## Done when

- Every test named above passes, and Diamond and the Hackathon are green on both stores.
- On the live site, the test cohort finished Mission 1, the emails arrived, and the export and erasure worked.
- `RULE-MATRIX.md`, `PROGRESS.md` and `docs/deploy-vercel.md` are updated.

Commit for Part D: `hackathon: pilot on the live site (Phase 6b, Part D)`.
