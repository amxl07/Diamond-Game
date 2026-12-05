# Phase 6b: email notices, pilot measures and the preview pilot

**Goal:** the Hackathon sends its emails, the admin can watch the pilot, and a test cohort of three completes Mission 1 on the preview. Needs Phase 6 (`07-phase-6-pilot.md`) merged into `main`.

## Before you start

1. **Branch.** `git checkout main && git pull && git checkout -b hackathon-phase6b`. Push when green; check on the preview; I merge (HK-39).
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

## Part D: the preview pilot

1. **Preview environment** (I set these in Vercel for **Preview** only, never Production; ask me if they are missing):
   - `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` of a second Supabase project;
   - `RESEND_API_KEY`, `HK_MAIL_FROM` and `HK_SUPPORT_EMAIL`.
   Never run anything against the production database.
2. **Set up** the preview database, the storage bucket and the first Hackathon admin as `docs/deploy-vercel.md` says, and confirm the health check.
3. **Run** `scripts/hackathon/walk.mjs` against the preview.
4. **Test cohort of three** (an admin, a coach and an owner, with email addresses I give you):
   - enrol by invite email;
   - sign in from `/hackathon`, acknowledge the notice;
   - Scan Plan, three scans, submit;
   - the coach gets the digest, confirms;
   - Mission 2 opens and the owner gets the email.
   Then try "Email me a sign-in link", "Download my data", and an erasure request through to "Erase now" on the test owner.
5. Scheduled jobs may not run on previews. Call `/api/hk/jobs/daily` by hand with `CRON_SECRET` to test the digest and reminders.

## Done when

- Every test named above passes, and Diamond and the Hackathon are green on both stores.
- On the preview, the test cohort finished Mission 1, the emails arrived, and the export and erasure worked.
- `RULE-MATRIX.md`, `PROGRESS.md` and `docs/deploy-vercel.md` are updated.
- I merge to `main` after that. Before the first real cohort, I set the same email variables for Production.

Commit: `hackathon: email notices, pilot measures and preview pilot (Phase 6b) HK-5 HK-1 D4-2 HK-42 HK-43`.
