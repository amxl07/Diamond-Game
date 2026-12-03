# Phase 6: pilot hardening and deploy

**Goal:** a first real cohort can use the Hackathon on the live site safely.

## Before you start, check with me

- Which open decisions the client has answered (update `DECISIONS.md` and `settings.js` first).
- D5-4: who may see private data, retention, export. Do not launch a real cohort without an answer.
- The email provider and sender address for notices (HK-5).

## Build

1. **Notices (HK-5).** Email, sent by the daily job and on events: feedback ready; resubmission window closes in 2 days; next mission open; weekly check-in reminder; coach: new submission and owners with two missed check-ins. A plain-text template per notice, in the programme's voice, no owner content beyond the mission name. Each owner can turn reminders off.
2. **Entry from the Community (D5-5).** A stable link to the app's sign-in for the client to place in the Community. If the client has named their platform and it supports signed links, propose the signed-link option with its effort before building it.
3. **Export (D5-4).** Admin exports one owner's Hackathon data as JSON, and the export is logged.
4. **Pilot measures.** An admin page with: missions confirmed per owner; median days from submit to coach record; resubmission rate per check (the patterns, cohort-wide); standby weeks used; flags per record; baseline-to-Checkpoint-1 score movement; owner-only fires and overrides trend from check-ins.
5. **Deploy.** Same Vercel project and Supabase database. Add the Hackathon cron schedule. No new tables are needed (one JSON table). Run the setup for the first Hackathon admin. Confirm the health check and a sign-in on the live site.

## Done when

A test cohort of three real people completes Mission 1 on the live site: enrol, sign in from the Community link, Scan Plan, three scans, submit, coach confirms, Mission 2 opens, and the emails arrive.

Commit: `hackathon: pilot hardening (Phase 6)`.
