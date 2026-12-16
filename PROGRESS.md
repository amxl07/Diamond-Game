# Progress

Last updated 6 December 2026.

## Done

- **Rules engine and functions** (`packages/core`). All 30 tests pass (the same tests also pass on Postgres with `npm run test:pg`): the Mission 01 acceptance tests 1 to 11, plus NPR, the ladder, gates, integrity, habits and the web-app functions and password sign-in.
- **API** (`apps/api`).
  - Runs locally with sample data.
  - Deploys to Vercel as one function, with Supabase Postgres for data, Supabase Storage for files and email and password sign-in (`docs/deploy-vercel.md`).
- **Web app** (`apps/web`).
  - Every route for every role opens without errors in headless Chrome, at 390 px and 1280 px, against both the API server and the demo build.
  - Scripted flows pass for:
    - logging and locking an interview;
    - the contradiction suggestion;
    - the bandwidth check;
    - CA upload with a wrong code and then the right one;
    - the CA figure posting a baseline;
    - a review certified Strong;
    - a blind call and a time-locked gate;
    - a partner confirming a witnessed run;
    - attaching evidence to an order.
- **Demo build:** one self-contained HTML file.
- **Docs:** rules, data model, acceptance tests, deployment, build plan, change log.

## Open

1. Replace the placeholders: the six structural absences (P1 manual), the retrieval bank and the bandwidth question wording.
2. Deploy to Vercel and Supabase (`docs/deploy-vercel.md`), then upload and open a file to prove the Storage bucket and key.
3. Re-run the acceptance tests by hand on the deployed project.
4. Later: public holidays in working-day counts; notifications (email or WhatsApp) for the coach alerts; a printable seal certificate.

## Hackathon (Be The Rod, Silver)

Phases 0 to 5 were committed straight to `main`, not to a `hackathon` branch (the review of 4 December found it). From Phase 6 each phase has its own branch, checked on its Vercel preview and then merged (HK-39); Phase 6 is `hackathon-phase6`. The build kit is in `docs/hackathon/`, `prompts/hackathon/` and `spec/hackathon/source/`.

### Phase 0: spec import (3 December 2026)

- `@diamond/hackathon` workspace (`packages/hackathon`). The root `npm test` runs Diamond's tests and the Hackathon's; `npm run hk:test` runs only the Hackathon's.
- `MemoryStore` and `PgStore` take an optional table list, defaulting to Diamond's `TABLES`. The Hackathon adds `HK_TABLES`. Diamond's 30 tests pass on both stores.
- `npm run hk:import` turns the client's five JSON files into `packages/hackathon/src/config/generated/`: 30 records with 290 fields (2 dropped by DEC-3, 7 Diamond-only fields hidden), 25 worksheets, 10 calculations, 3 shared and 45 custom flags, and the 82 app rules. It also writes the coach records, the Scan Plan, the scorecard and a hash of each source file. Every crosswalk worksheet target resolves. Running it twice changes nothing.
- `npm run hk:matrix` writes `docs/hackathon/RULE-MATRIX.md`: 112 rule IDs (82 app rules, K1 to K11, E1 to E9, scorecard S1 to S10). 49 of them block, and none has a test yet.
- `packages/hackathon/src/config/settings.js` holds every open decision from `DECISIONS.md`. A test keeps the two in step.

### Phase 1: worksheet engine (4 December 2026)

Pure functions in `packages/hackathon/src/engine/`, with no store yet. 98 Hackathon tests pass.

- `fields.js` checks each field kind and returns the value the app stores. It covers text in any language (V12), choices, multi-select (DEC-5), tick boxes, numbers in range, real dates (A6), links and row tables. It also holds the Yes/No word table (G15). The table maps by the words, so "No" passes for the Anchor mistakes.
- `blocking.js` reports what stops a worksheet (P14): required fields, row minimums and maximums, required columns, number ranges, and each worksheet's own completeness rule. It also returns the worksheet's non-blocking notes.
- `flags.js` runs the shared flags (verdict words, money figures, private names) and each worksheet's custom flags, only on fields marked for scanning (F2, F3, F7, F8). Flags never block (F1).
- `flags-custom/` holds the ten worksheets' JavaScript, ported to pure functions with the client's messages word for word. A test checks every message against the spec.
- `calcs.js` holds the five worksheet calculations: Anchor lock date, rescue count, bottleneck count, test result and freeze date. The test result follows DEC-2: escalated rescues don't count, and a run not held as designed is not a break on its own. It also derives the contradiction test result, distinct people per issue and chain completeness.
- The importer marks M3-C `real_date` as the one field that accepts "not proven" (DEF-3).
- New defaults: HK-9 (the value for a pair that is not a contradiction) and HK-10 (the Fix the Flow worksheet's unattached warning checks).

### Phase 2: records, links and versions (4 December 2026)

Owners save Mission 1 to 4 records through the one door. 130 Hackathon tests pass on both stores; `npm run test:pg` now runs Diamond's and the Hackathon's tests on Postgres.

- `createHackathonBackend({ store, clock })` in `src/backend.js`: `call(fn, userId, args)`, the same refusal codes as Diamond, refusals audited with `programme: "hackathon"`. A person's Hackathon role comes from `hk_people`; someone with none reaches nothing (V11). `me` returns the role, owner id and cohort.
- `engine/access.js`: an owner reads and writes only their own records (V1). A coach reads only assigned owners, private fields included, and writes none (V8). An admin sees statuses; opening content writes a `viewLog` row and leaves out private fields (V2, HK-12).
- `config/programme.js` (hand-written): missions, stages, and for each record its instances (scan slot, scan or order 1 to 3), row codes, link targets, row limits from the worksheets (DEF-2 for M3-C and M3-D) and which fields only the app writes.
- `engine/records.js`: every record carries owner, cohort, mission, created and updated (A1). Field kinds are checked on save. Flags are saved with the record, matched against the register's private names, and never block (F1, F8). Rows get permanent ids. An edit keeps the earlier values in `history`, and nothing is removed (L10). A row is withdrawn with a reason and stays visible to the coach; test log runs can't be withdrawn (HK-13).
- `engine/codes.js`: P{n}, S{scan}-{nn}, C{n}, SI{n}, CH{n}, O{order}-E{n}, R{n}, G{n}, plus fires and rungs by number. A code is never reused (L3, HK-11). Entries are never overwritten: `splitEntry` and `restoreEntry` keep the original and assign the next code (HK-14). `confirmEntry` confirms one entry at a time (DEC-4).
- Links store the target's code or id, and must exist, belong to the same owner and not be withdrawn (A4). A contradiction cites only owner-confirmed entries (P5). A chain row cites only a contradiction whose result is "Contradiction" (L4). `getRecord` shows linked values by reading the target.
- Test log runs get a system `entry_timestamp`. A run saved on a later day than its `log_date` is marked `backDated` (A3).
- `engine/versions.js`: the Anchor draft and Version B save a new version on each edit (A2). Version B line 1 is copied from the Bottleneck Note, and editing it raises a coach flag (L8). `pin()` takes the current versions for a test, and a later edit needs `confirmRestart`, makes a new version and returns `restartsTest`. The rescue definition may only be added to (L9). After `lock()` or `freeze()` the records are read-only. `recordChange` saves a new, dated version with a reason and a change log entry (L6, L12, HK-15). `directReissue` (coach) keeps version 1 beside version 2 with the reason (L17).
- Lock, freeze and pin are engine steps, with no owner function yet. Their guards (L5, L11, P10) come in Phases 3 and 4. Saving `lock_status: Locked` is refused with L5.

### Phase 3: missions, submissions and coach records (4 December 2026)

A mission now moves from Locked to Confirmed through the one door, and a coach confirms each one before the next opens. 173 Hackathon tests pass on both stores. The full journey runs from enrolment to Mission 4 Confirmed and Mission 5 open.

- `engine/missions.js` is the only writer of `hk_missions.state`. It has the six states and their transitions exactly as `mission_states` lists them.
  - Enrolment opens Mission 1 (P1), and Missions 2 to 9 start Locked. A mission's row is written at its first change; until then it reads as its starting state.
  - The coach's Confirmed opens the next mission (P3, P7, P9, P12, P13). Dates open and close nothing.
  - Every owner write passes a guard:
    - a Locked mission's records can't be written;
    - submitted work is read-only under review (L15);
    - after Needs resubmission, only the records behind the checks the coach marked can change (R7), plus the freeze or Failure Note that follows the result (L11, L13);
    - after the final Needs resubmission, nothing can change (R4, HK-19).
- **Submit and resubmit.** `submitMission` and `resubmitMission` run `engine/complete.js` and refuse with every gap listed, each with its rule ID. The checks are:
  - each record's required fields, conditional fields (HK-16) and row minimums, and the worksheets' consistency rules in their own words (P14);
  - at least two confirmed scans (P4, HK-18);
  - three contradictions, or a note to the coach (D4-3);
  - every Structural Issue on a complete chain (L4);
  - the Anchor locked (P8, not lock verified, X1);
  - five events across the orders (DEF-2);
  - the Checkpoint 1 scorecard (HK-23);
  - a Named bottleneck with two incidents (P10);
  - a freeze, a Failure Note with a revised Version B, or too few runs with a standby week or a note (P11).
- **The submitted version.** A submission keeps the version of every record it took, so the coach reviews exactly what was sent. A later change is a new version beside it. Open flags are kept with each version (F5).
- **Resubmission.** One per mission (R1), within 7 days of the feedback (R2), as submission 2 with its own coach record and `resubmissionCount` 1 (R3, K5). After a second Needs resubmission the next mission stays locked, and `resubmissionCases` lists the owner for the admin, as does a closed window (R4, D4-2).
- **Anchor lock.** `lockAnchor` needs the coach's four-question checks all Pass on a decided coach record (L5, HK-21), the owner's readiness checks, a complete chain (L4) and the typed sentence (HK-17). It returns L7's notice.
- **Freeze.** `freezeWorkflow` needs Held, a complete chain and the typed sentence (L11).
- **Coach records (`engine/coach.js`).**
  - A record is started and saved as a draft. A status needs every check answered (K1); Confirmed needs no fix, and a flag is allowed (K2); Needs resubmission needs a fix or flag and feedback (K3, R5).
  - Only the assigned coach writes the record (K4, L16). A saved status is final; afterwards only the minutes and M2-G's lock verified can be added (HK-20).
  - Coach feedback is flagged for names, money and verdicts, and never refused (K8).
- **What coaches and owners see.**
  - `queue`: oldest first, with working days waiting against the 3-day target (HK-2).
  - `reviewView`: each check's criterion, evidence from the submitted versions, hint, open flags and the F9 prompts. The prompts cover a memory-only trace, back-dated runs, a rescue and an escalation both ticked, and a clean log, in the worksheets' words. Self-checks are marked as no penalty (F11), and a standby week shows as never a penalty (S6).
  - The owner's `home` has the mission states, the next step, what's missing, the marked records and the coach's decision as D4-4 allows: status, feedback and marked checks, no hints.
  - `patterns` gives counts of fix and flag per check, and of open flags by kind, with no names (K9, V9).
- **Standby (`engine/standby.js`).** Missions 3 and 4 only, while being worked on (S1). The owner asks with a note (S2), once, for 7 days (S3). In Mission 4 it moves the practice window's end and leaves the pins and `test_length_days` alone (S4, S7). It never lowers the 3-run minimum (S5) and lets a too-few-runs Mission 4 be submitted (S8). It doesn't extend the resubmission window (S9), and it is the only way a resubmission adds runs (R7).
- **L1 and P6.** A Pain Scan record needs its Scan Plan slot Agreed with consent recorded, and consent confirmed, also for catch-up scans.
- **Derived values (`engine/derived.js`).** Confirmed scans, the bottleneck's incidents and the test result, worked out from the records when needed.
- The test world opens Missions 1 to 4 for the record tests; `world({ fresh: true })` starts from enrolment. `test/journey.js` drives whole missions through the one door.
- New defaults: HK-16 to HK-23.

### Phase 4: Mission 1 to 4 logic, Day 1 and the scorecard (4 December 2026)

Each Mission 1 to 4 record now has its own behaviour. Day 1 inputs come in from the flagship worksheets, the scorecard covers the baseline and all three checkpoints, and a demo cohort builds through the one door. Diamond's 30 tests and the Hackathon's 216 tests pass on both stores. Scenarios A to H from `ACCEPTANCE.md` run end to end.

- **Scan Plan (M1-E).**
  - A slot names a person from the Person Register (E1). Consent is recorded only when the person agreed (E2).
  - A Pain Scan S{n} needs slot n Agreed with consent recorded, and is with the slot's person, copied when left empty (E3, L1). Once the scan exists, the slot's person and consent stay as they are (HK-30).
  - A decline keeps no reason. The attempt is kept, and the slot reopens as attempt 2 with E9's words (E4, D3-1).
  - Warnings for the same person twice, the same link in the chain and no recording planned are saved as flags. They are refreshed on the other slots when one slot or the register changes (E6, E7, E8).
- **Derived values are written onto the records**, and written again when the records they come from change (a list of dependents in `records.js`):
  - M2-A: each contradiction's test result, person and seat;
  - M2-B: distinct people per issue;
  - M2-C: entry codes, scan ids and `chain_complete` per link (L4);
  - M3-E: strays (HK-26);
  - M3-F: incidents, distinct orders, dates, `minimum_met` and the owner rescue count across the orders;
  - M4-F: the four counts and the result (DEC-2).
  - A record its mission state or a lock keeps as it is stays as it was.
- **The Mission 4 test (HK-25).**
  - A test start date and every run need a Named bottleneck with two incidents (P10). A run needs the Test Rules with a start date.
  - The first run starts T1 and pins Version B, Five Questions, Handover Checks and Test Rules (L9). Every run carries its test.
  - A confirmed change restarts the test: all its pins end, and the next run starts T2. Only the latest test's runs count.
  - A freeze needs the workflow still pinned by the test that held (L11).
  - After Did not hold, a revised Version B asks for no confirmation (L13). This closes Phase 3's open point.
- **Day 1 carry-in (`engine/day1.js`, HK-4, HK-24).**
  - `importDay1` takes the JSON file a flagship worksheet exports (D1V1, D1V3, D1V4, D1V5, D2V1). It checks `worksheet_id` and `version` (1.x), maps the fields and keeps `flags_open`.
  - `saveDay1` takes typed items and flags them.
  - Money is whole paise. Reported NPR and the skills total are recalculated. Every save is a new row.
  - P2: Mission 1 and the owner's home show which of the four Day 1 items exist, and never block.
- **Scorecard (`engine/scorecard.js`, HK-27).**
  - Basics: four stages in order (SC-S3), six rows with whole scores 0 to 5 (SC-S1, SC-S2), earlier scores shown read-only (SC-S4), coach-only fields (SC-S5) and totals blank until all six are set (SC-S6).
  - Counts: baseline counts come from D1V3; later stages enter this week's counts beside Day 1's (SC-S8).
  - Stage limits, for the owner's and the agreed score (L14): Checkpoint 1 blocks P2 above 2 and warns on P3 to P6 above baseline (D3-4). Checkpoint 2 blocks P4 above 2 and P5 and P6 above baseline. Checkpoint 3 blocks any 5 and an agreed 4 without a coach reason (D3-2). Checkpoints 2 and 3 are refused until Missions 6 and 9 exist.
  - Evidence: a self score of 3 or more needs an evidence link to an allowed record at checkpoints, and only warns at baseline (D3-3).
  - The coach scores with `scoreScorecard`, and the card is Agreed when all six agreed scores are set. "Scorecard confirmed" passes only on an Agreed card (SC-S10).
- **Weekly check-in (`engine/checkin.js`, HK-1, HK-28).** `saveCheckin` takes one per programme week, and a correction keeps the history. Two missed weeks in a row set `checkinAlert` on the coach's owner list.
- **Admin (HK-29).** `createCohort` sets the default calendar, `addCoach` adds a coach, and `enrolOwner` writes Mission 1's row as Open. An account with the same email is reused.
- **Demo cohort (`src/seed/demo-cohort.js`).** One admin, two coaches and six invented owners, each at a different point: Day 1 imported; a Scan Plan with a decline; Mission 1 waiting; Mission 2 waiting with the lock refused; Mission 3 at Checkpoint 1; Mission 4 mid-test with a standby week and a back-dated run. It builds in under a second. The record values and mission steps there are also the tests' journey (`test/journey.js` re-exports them).
- New defaults: HK-24 to HK-30.

### Phase 5: API and web app (4 December 2026)

Owners, coaches and admins use the Hackathon in the same web app as Diamond, on phones and laptops. Diamond's 30 tests and the Hackathon's 223 pass on both stores. The browser walk and the five scripted flows pass against the local server and the demo data.

- **API.**
  - `POST /api/hk/call/:fn` uses the same sign-in, the same transaction and the same status codes as Diamond, with the Hackathon backend over `PgStore` and `[...TABLES, ...HK_TABLES]`.
  - `GET /api/hk/jobs/daily` uses the same secret and has its own Vercel schedule at 01:30 IST. It counts check-in alerts, stuck resubmissions and ended standby weeks into the audit log, and changes no state (HK-33).
  - The dev server seeds the demo cohort beside Diamond's sample data, and the test-account picker lists Hackathon owners, coaches and admin.
  - The demo build carries the Hackathon too.
- **Shared code, behaviour unchanged.** Diamond's password and sign-in-link code moved to `packages/core/src/lib/passwords.js`; Diamond's tests are green. Hackathon people sign in with Diamond's own password functions (one account across programmes).
- **Who sees what (HK-31).**
  - The web app asks the Hackathon's `me` first. It writes no audit row and says whether the person also has a Diamond role.
  - Diamond's `me` is asked only for Diamond people and for someone not signed in, so Diamond's audit log is as it was.
  - A person in one programme goes straight in. A person in both gets a switch in the account menu.
  - The Hackathon screens are a separate chunk (about 21 KB gzipped), loaded only for Hackathon people.
- **The look.** It is Diamond's design system with the Hackathon accent scoped to `.hk`: navy text, indigo actions, coral flags. Flag text uses a deeper coral, so it stays readable.
  - **The Rod:** nine stations in three month groups, with Checkpoints 1 to 3 as rings, words beside every station. It is on the owner home and the coach's owner file.
- **Owner screens.**
  - Home: the current mission, its state and the one next step; what is missing, linked to each record; the coach's decision and marked checks (D4-4); Day 1 items (P2); this week's check-in; the Rod.
  - Mission: the records as cards (complete, to do, flags), submit or resubmit with a note (the refusal lists every gap), and the standby week for Missions 3 and 4.
  - Record editor, generated from the definition the server sends with each record:
    - every field kind, with row tables as cards, links picked from the owner's own live rows, and calculated fields read-only;
    - flags under each field as the owner types (the same flag engine, loaded on demand) and on save;
    - each field saves on blur, with a local draft kept until the server confirms;
    - confirm, split and restore for Pain Scan entries; withdraw with a reason;
    - the L9 restart asked in a dialog; versions; the typed lock and freeze; a dated decision after a lock;
    - F9's owner-side prompts on the Test Log ("which was it?" and the clean-log question).
  - Day 1 (upload the worksheet's JSON file or type the items) and the scorecards, with earlier scores beside and evidence picked from the owner's records.
- **Coach screens.**
  - Queue: oldest first, working days against the 3-day target.
  - Review: two panes, the submitted records with open flags and system prompts on one side, the checks with criteria and hints on the other. Confirm is enabled only when K1 and K2 allow, and a resubmission needs a mark and feedback (K3).
  - Owners against the cohort calendar (standby, resubmission clock, check-in alert) and the owner file with the Rod.
  - Scorecard agreement and patterns.
- **Admin screens.** Cohorts with their calendar; enrol owners, add coaches, assign a coach (HK-34) and make sign-in links; owners stuck after a resubmission; settings with each decision ID; one owner's export (HK-32); the audit and view logs.
- **The walk (`scripts/hackathon/walk.mjs`).** It visits every Hackathon route for three owners, both coaches and the admin, and Diamond's routes for every role, at 390 px and 1280 px: 212 full page loads with no page errors and no console errors. The only exceptions are the sign-in page's expected 401s.
  - The five flows pass in the browser: a Mission 1 from enrolment to Confirmed, a resubmission, a refused Anchor lock that succeeds after the coach's checks, a Mission 4 test restart after a Version B edit, and a standby week (after the coach agrees the Checkpoint 1 scores).
  - Part of the first flow goes through the API, because it is long to type: the Person Register, four fires and scans 2 and 3. The admin's enrolment, the picker sign-in, the boundary, slot 1, the submission and the coach's confirmation are clicked through.
  - Screenshots of the owner home and the coach review at both widths are in `docs/hackathon/screens/`.
  - The walk found two problems, both fixed. The review's label and value grid wrapped values one word per line, so labels now sit above values. A Confirm clicked straight after the last check could race that check's draft save, so draft saves now queue and the decision waits for them.
- New defaults: HK-31 to HK-34.

### Phase 6: review fixes and the 5 December decisions (6 December 2026)

Branch `hackathon-phase6`. The 5 December kit is committed first on the branch. Diamond's 30 tests and the Hackathon's 236 pass on both stores.

- **The review's fixes.**
  - **Own audit and view logs (HK-36).** Hackathon refusals, audit rows and admin views go to `hk_audit` and `hk_view_log`; Diamond's `audit` and `viewLog` get nothing. A Hackathon link's password is chosen through the Hackathon's own `setPassword` (`POST /api/hk/auth/set-password`), so that row is the Hackathon's too.
  - **Labels (HK-35).** The 27 labels from the review are in `config/copy.js`. The raw-name fallback is gone, and a test fails if any field reaches a screen without a label.
  - **Rule IDs (HK-38).** The owner's screens show a refusal's words only, and the "Still to do" list has no IDs. Coaches and admins still see them, and the messages and tests keep them. The one place that read an ID (the L9 restart dialog) now reads it from the refusal.
  - **Demo dates (HK-44).** The demo cohort is built on its own clock, then every date moves by whole weeks so today falls in its last week. Cohort weeks still start on a Monday.
  - **The first Hackathon admin.** `npm run setup -- you@example.com "Your Name" --hackathon` (the logic is `setupHackathonAdmin`, tested on the memory store), documented in `docs/deploy-vercel.md`.
- **The two Diamond changes.**
  - **HK-37.** Diamond's admin People page lists staff with a Diamond role. A "Show all accounts" switch shows every account, with "No Diamond role" beside Hackathon-only people.
  - **HK-8.** "Community" for "Hub" on the sign-in and set-password pages, the admin title, the role name and four messages (an NPR chain, a CA statement, an expired link). Code comments keep "Hub". No Diamond test asserted the old words.
  - Also shared, with Diamond's behaviour unchanged: `makeLink` takes an optional `{ hours }`; without it Diamond's 7-day link is as it was.
- **Extra attempt (D4-2).** `grantExtraAttempt({ ownerId, missionId, reason })` for the admin. It works after the final review (R4) or once the window closed unused (R2), once per mission, and needs a reason. It gives a new 7-day window and one more resubmission. The grant is in the mission's history and in `hk_audit`. The owner's next step shows the new date. The coach sees "Extra attempt granted" and the reason in the queue, the owner list and the owner file. The admin's Overview has "Grant an extra attempt" beside each stuck owner.
- **Privacy (D5-4).**
  - **Notice (HK-40).** The one door refuses everything but `me`, `privacyNotice` and `acknowledgePrivacy` until the current version is acknowledged (`hk_privacy`). The web app shows the notice first; it stays under "Privacy notice" in the account menu.
  - **Self-export (HK-41).** `exportMyData` returns every row of the owner's, private fields included. Coach records come as the owner sees them (D4-4). "Download my data" is in the account menu, and the download is logged.
  - **Erasure (HK-42).** The owner asks ("Ask to erase my data", with a confirmation). The admin's Erasure page lists requests with their due date and can schedule one (48 hours' notice, the warning email held), cancel it with a reason before the time, or erase now once the time has passed. The daily job runs the erasures whose time has come. Every row of the owner's keeps only its structure (HK-46) and gets `erasedAt`. The account is redacted only without a Diamond role. One `hk_audit` row holds the counts.
  - **Retention (HK-43).** The daily job counts cohorts 12 months past their end (start + 13 weeks); the Erasure page lists them under "Due for erasure", and "Erase cohort" schedules each owner's erasure with the notice. The job also redacts `hk_audit` and `hk_view_log` rows over a year old. That is the one redaction no person schedules.
- **The `/hackathon` entry (D5-5).** `vercel.json` rewrites `/hackathon` to the app. The page signs in with the Hackathon's name and opens the Hackathon, also for people in Diamond; "Open the Diamond Game" leaves the page. "Email me a sign-in link" answers the same for every email. Only a Hackathon person gets a link (1 hour, once, at most one per email per 15 minutes; a limited request is answered the same and sends nothing). The admin's "Make a sign-in link" is the 7-day invite, now on the `/hackathon` page.
- **Emails until Phase 6b.** The invite, the sign-in link, the extra attempt (owner and coach) and the erasure warnings are written to `hk_audit` as "Email held: <subject>", with the recipient and the body from the decision log. A sign-in link's body carries the link, so the admin can pass it on by hand.
- **Accessibility (D5-6), what was checked.**
  - Labels: every record field has one (test HK-35). The new forms (sign-in link, erasure, extra attempt, cancel) use labelled fields. Help texts on Hackathon forms are tied to their inputs (`HkField`, and `aria-describedby` in the record editor).
  - Errors: the record editor's save errors have `role="alert"`, `aria-invalid` and `aria-describedby` on the field. Sign-in and sign-in-link errors are tied to their inputs and announced. Owner refusals are toasts with `role="alert"`.
  - Keyboard: the privacy notice and the sign-in-link form were driven by keyboard in Chrome (Tab to "I've read this", Enter acknowledges; the email typed and sent with Enter). The owner's home, mission and account page, the coach's queue and the admin's audit log were opened in Chrome; the erase confirmation, the extra-attempt dialog and the admin's Erasure page were not, before the dev server stopped. Check them on the preview, with the keyboard. The Hackathon's focus ring is a solid 3 px ring in the accent.
  - Contrast, worked out for the Hackathon tokens in light and dark: text 4.98:1 or more (ink-3 on the page background is the lowest), buttons 5.39:1 or more, and the focus ring 4.98:1 or more against every surface.
  - Motion: under `prefers-reduced-motion: reduce`, nothing in `.hk` transitions or animates (the toasts and dialogs already moved only with no-preference).
  - The page title is "Be The Rod Hackathon" on Hackathon screens.
  - **Not checked in a browser yet: 320 px width and 200% zoom.** The dev server was stopped when the machine ran low on memory. The new screens use the same stacked tables, form grids and lists that the Phase 5 walk passed at 390 px. Check them on the preview.
  - Known gap: the shared `Dialog` (Diamond's) sets `aria-modal` and returns focus on close, but does not trap Tab inside the dialog.
- Tests: `extra-attempt.test.js` (D4-2, R2, R4), `privacy.test.js` (HK-40 to HK-43, with a sentinel in every text of a full Mission 1 to 4 journey), `phase6.test.js` (HK-35, HK-36, HK-38, HK-44, D5-5 and the setup). The existing tests now read the new log tables and acknowledge the notice.
- `npm run test:pg` was run as three chunks of the same files with `--test-concurrency=2`, because memory was short: 148, 51 and 67 tests, 266 in all, about 8 minutes.
- New defaults: HK-45 and HK-46.
- **The preview** (`diamond-game-git-hackathon-phase6-…vercel.app`) builds and is Ready. Its API has no database yet: every Vercel variable is set for Production only. So the preview never reaches production data, and its screens past sign-in wait for Preview variables pointing at a second Supabase project (HK-39, needed for Phase 6b anyway).

### Phase 6b: email notices and pilot measures (6 December 2026)

Branch `hackathon-phase6b`. Parts A to C are built; Part D (the preview pilot) waits for the Preview variables. Diamond's 30 tests and the Hackathon's 247 pass on both stores (`npm test`; `npm run test:pg` as one `--test-concurrency=2` run, 277 tests, about 80 seconds).

- **The outbox and the mailer (HK-5).** `packages/hackathon/src/notify/`:
  - `outbox.js`: every email is first an `hk_outbox` row (`to, userId, ownerId, aboutOwners, kind, key, subject, body, status, attempts, lastError, createdAt, sentAt, sentOn, providerId`), then sent at once. Status is queued, sent, failed or held. Past the daily cap the rest wait as queued; a failure stays failed and the daily job tries again, 3 attempts in all. A sent sign-in link loses its token in the stored copy. `mailFromEnv(env)` reads `RESEND_API_KEY`, `HK_MAIL_FROM`, `HK_SUPPORT_EMAIL`, `HK_MAIL_DAILY_CAP` and `APP_URL` (or Vercel's production or branch address).
  - `resend.js`: `POST https://api.resend.com/emails` with `fetch`, a 10-second timeout and Resend's refusal as the error. `log.js`: used whenever there is no key; nothing leaves the app and the row is held. A ZeptoMail adapter is one more file of the same shape, named in `ADAPTERS`.
  - `notices.js`: which notice goes when, and the daily job's reminders and digests. Each reminder and digest has a key, so the job can run twice in a day and send nothing twice.
  - Texts word for word from the decision log, with the sign-off, the footer and, on reminders, "You can turn reminders off in your account." Dates read "11 December 2026".
- **The notices.**
  - Owners: invite at enrolment (the 7-day link), "Email me a sign-in link", feedback ready, next mission open (HK-47: one email when the coach saves a status), resubmission closes in 2 days and the weekly check-in (daily job, HK-48), extra attempt (D4-2), erasure and retention warnings (HK-42, HK-43).
  - Coaches: invite, extra attempt (its link opens the owner's file, and it names no one), and one daily digest when there is something: new submissions, owners with two missed check-ins (HK-1), resubmissions due.
  - The admin's "Make a sign-in link" is now "Send the invite": it emails a new 7-day link and still shows it, to pass on by hand while emails are held. Enrolling and adding a coach say whether the invite went.
  - Owners turn reminders off under "Emails" on their account page (`setReminders`, stored on `hk_owners.remindersOff`). Service notices always go.
  - Content: no owner text in any email. The digest names owners, and erasure redacts every outbox row about the owner, digests included (`aboutOwners`). An owner's own export holds the emails sent to them.
- **The admin's Emails page**: the outbox newest first, filtered by status, the body of each email, "Send again" on a failed one, and a warning when a day in the last week passed 80% of the cap (HK-48). With no key it says every email is held.
- **The admin's Pilot page** (`pilotMeasures`, `engine/pilot.js`): missions confirmed per owner; the median days from a submission to its coach record; per mission the share of reviews asking for a resubmission, and per check the share marked fix or flag; standby weeks and extra attempts; flags per record at submission; score movement from the baseline to Checkpoint 1; owner-only fires and overrides per check-in, week by week; emails sent, failed, held and waiting in the last 7 days. Counts and business names only.
- Tests: `notices.test.js` (HK-5: each notice and its trigger, reminders off, the cap, retries, held without a key, the environment, the Resend request, no owner content and erasure of the outbox), `pilot.test.js`. The Phase 6 tests that read "Email held" rows in `hk_audit` now read `hk_outbox`. Scenario G's network check allows exactly one module, `notify/resend.js`, and one sending function, `sendAgain`.
- Checked in Chrome on the dev server: the Emails page, the Pilot page and the owner's reminders switch ("Turned reminders off"). The daily job on today's demo data sent 6 check-in reminders and 2 digests (held).
- New defaults: HK-47 and HK-48.
- **The preview pilot (Part D) is not done.** Every Vercel variable is set for Production only, so the preview has no database, session secret or email key. It needs, for **Preview** only: `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` of a second Supabase project, `SESSION_SECRET`, `CRON_SECRET`, `RESEND_API_KEY`, `HK_MAIL_FROM`, `HK_SUPPORT_EMAIL` (and `APP_URL` if the branch address is not wanted), plus the three test addresses.

### Brand and workflow (6 December 2026)

- **The client's brand across Diamond and the Hackathon.** The Freedom Sequence logo (the client's two PNGs, backgrounds removed, `apps/web/src/assets/brand`, `components/Logo.jsx`) replaces the diamond and Rod marks: in the side nav and phone app bar with the product's name, and on the navy sign-in panel. Colour tokens are the brand's: Deep Navy ink, Royal Indigo actions, Ivory page, Warm Coral for the sign-in panel's icons and the Hackathon's flags; dark mode uses navy surfaces. App icons and theme colours are in `index.html` and `public/`. Every text pair is 4.5:1 or more in light and dark. The `.hk` accent block now only adds the flag colours. Checked in Chrome at 390 px and 1280 px, light and dark: sign-in (both pages), member home, owner home.
- **HK-39 changed.** While there are no real users, phases go straight to `main` and are tested on the live site and its database. HK-45 to HK-48 are decided as proposed.

### Phase 6a: Bonus 3 worksheets in the engine (6 December 2026)

On `main`. The five Bonus 3 worksheets run in the worksheet engine like Bonus 1 and 2. No Mission 5 records and no screens: they come with `08a-mission-5.md`.

- **Import.** `import-spec.mjs` also reads `spec/hackathon/derived/bonus3_worksheet_spec.derived.json`. Its worksheets join `WORKSHEETS` by `spec_id` with `derived: true`, and its hash is in `SPEC_HASH`. The import refuses two worksheets with one `spec_id`, so `B3_D2V4` (exported as D2V4) stays apart from the flagship `D2V4`. 30 worksheets (5 derived), 13 calculations, 60 custom flags.
- **Custom logic** in `engine/flags-custom/B3L1.js`, `B3L2.js`, `B3L3.js`, `B3_D2V4.js` and `B3L5.js`, ported from each worksheet's code with its messages word for word:
  - Flags. Where two worksheets run the same code (the seat, limit and outcome-owner flags; B3L5's date flag is B2L5's), the module reuses it.
  - Blocking checks: B3L1 exactly three chosen, a seat and the stranger test for each, a reason for a high-stakes choice; B3L2 each step once and a measurable form for each limit; B3L3 who answers today when the answer is Yes; B3_D2V4 a measurable form, empty chair Yes and name crossed out Yes; B3L5 the override log matches the answer, Official needs "Seat decided without me" and the declaration, Adjusted needs what changed. The worksheets show their first problem; the app lists each.
  - Row hints (HK-49, a default): what the code shows beside a row or a field from several answers at once. `hints(values, def)` returns them in the flags' shape and `scan` adds them, so they warn, never block, and reach the coach with the flags. B3L5's result-message warnings are hints on the seat result.
  - B3L5's "No" to stepping in makes the override log optional (`optional`, read by `blocking.js`).
  - B3L5 prefill: the override definition and 7 days, only where empty (`prefill`). The definition's own flag still catches a weakened one.
- **Calculations** in `engine/calcs.js`: B3L1 `holdrole` (Amplifier, Blocker, Anchor, Neutral; the advice is `ADVICE` in `B3L1.js`), B3L5 `result` (the counts, the reasons, the most common reason with ties joined by "and", the seat result; overrides count only on Yes) and `official_timestamp` (the caller's IST date, never typed). The "press Calculate again" checks are dropped.
- **Row IDs** are the derived spec's: B3L1 decisions D{n}, B3L5 overrides O{n} and observed decisions D{n}, in row order. Mission 5's record codes (OD1, M5-Q10) come with 08a.
- Tests: `bonus3.test.js` (27), and the P14, flag and calculation loops now run the five Bonus 3 worksheets too. Diamond's 30 and the Hackathon's 294 pass on both stores.
- **The derived spec, what looked wrong or needs the client:**
  - B3L3's `mission_scope` still says "not in the Master Worksheet List; the client to say which record". M5-Q2 has since put it in M5-C Seat Cards.
  - B3L2 offers "Other step", which DEC-1 removed from the Mission 3 records. The engine keeps the worksheet's list; M5-B drops it in 08a (M5-Q6).
  - B3L5's `override_log` declares a minimum of one row and `required: true`, but the worksheet's code needs rows only when the owner answered Yes. The spec's blocking rules cannot say "only when", so the engine reads it from the code.
  - B3L5 asks for dates as free text (`announced_date`, `test_start_date`, `override_date`, `obs_date`, with the date flag), and stamps `official_timestamp` as "4 December 2026". The Mission 5 records use date pickers (DEF-3) and `YYYY-MM-DD`.
  - B3L5's prefill (the override definition, 7 days) is only in the worksheet's code; no field in the spec says so. The same is true of B2L5's in the client's Deliverable 1.
  - B3L1's "Choose exactly three" message has two identical branches in the client's code. Harmless.
  - Not a fault of the derived file: B2L5's own row hint ("You answered Yes to both. Which was it?") is still not ported in the worksheet engine; the Mission 4 records show it another way.

### Phase 7: Mission 5, Chair (7 December 2026)

The rule IDs in this entry are the draft's. Since Phase 8 the app uses the client's (HK-58); the table is at the end of `docs/hackathon/MISSION-5-READINESS.md`.

On `main`, from the approved draft in `spec/hackathon/drafts/M5/` (no client Mission 5 file has arrived, M5-Q1). Mission 5 opens on M4-H Confirmed, runs its handover test and opens Mission 6 on M5-I Confirmed.

- **Import.** `import-spec.mjs` reads the three draft files beside the client's: their records, the coach record M5-I (`'M5-I': 'D4'`) and 26 rules, with `label_proposed` and `table_proposed`, their hashes in `SPEC_HASH`, and `approvedDraft: '2026-12-05'` on every draft record and rule so the client's own file can be told apart and replace them. 39 records, 414 fields, 108 rules, 5 coach records, no missing targets.
- **Programme** (`config/programme.js`). M5 in scope; codes D1 to D10, SC1 to SC3, O1, OD1 (A14); M5-C versioned (A2); links (A9, A10, L18, P18): a Seat Card and the handover only to a chosen decision, the seat holder from the Person Register, M5-B to the Mission 4 workflow version, M5-E to the card and holder; M5-A exactly 10 rows, M5-B six at most; F13: the Seat Card limit skips the money flag. `standby.missions` gains M5 (D5-1, S10).
- **The handover test** (`engine/missions.js`, beside Mission 4's): the P17 start gate (a complete card, one willing person, the seat told out loud) on the start date and the first log row; the first row pins M5-C and M5-E as test H{n} (L19), never T{n}, so the two tests' pins never meet; an edit to a pinned record asks to restart, the override definition may only grow; 7 to 10 days, 7 prefilled (A13); both logs stamped by the server and marked back-dated (A8), never withdrawn (L23, HK-50); a standby week moves the end by 7 days and keeps the pins (S10).
- **The result and the card.** The seat result is calculated from the latest test's rows with B3L5's own calculation (A11); the People Role Map from power and willingness (A12); the Day 1 override count from D1V3 when imported. `makeCardOfficial` (L20) needs "Seat decided without me" and the typed declaration, stamps the server's time and locks M5-C and M5-H (L21: later changes are dated decisions in the Seat Cards' change log). Adjusted needs what changed and a card version later than the tested one; Withdrawn needs its reason (L22). The coach's reissue now covers an Official card (L25). The card's status (Draft, In test, Official, Adjusted, Withdrawn) is worked out when the card is read.
- **Submission** (`engine/complete.js`). Every gap with its rule: P16 for a record not started, P14 for the worksheets' completeness, L18 (exactly three, one card per chosen decision), P18 (an owning seat for each workflow step, HK-51), L24 (the answer to stepping in agrees with the log), L22, and S11 (too few decisions after a standby week or with a note).
- **Flags and the coach.** F12: the Bonus 3 flags and hints run on the Mission 5 records, B3L3's hint on each card and B3L5's result warnings on M5-H. F14: coach-only prompts (a clean override log, step-ins beyond the log, back-dated rows, a condition not met, the seat told after the start) and the People Role Map advice. The review recomputes the seat result and shows each observed decision beside the overrides of that day (K10).
- **Screens.** Mission 5's tab and the Rod's station; a handover test box (the card it took, both logs, the days left, the result) on the mission and the coach's owner file; "Make my card Official"; recording a change to a card's row after Official; "Add a person" on M5-D, which saves to the Person Register (M5-Q11; HK-52 lets it grow past eight once Mission 1 is Confirmed); the review's day-by-day table; links read as words ("Version B, version 2"), not ids. No Diamond line (M5-Q12).
- **Demo cohort.** Two more illustrative owners: Thomas Printers mid-way through a 10-day handover test, Nambiar Cold Storage at Mission 5 Confirmed with an Adjusted card.
- **Fixed on the way.** After a lock or freeze, `recordChange` set the lock's new version and the change log after saving the record, so only the reply showed them; they are now saved. The walk's L5 step expected a rule ID the owner no longer sees (HK-38), and its first flow did not acknowledge the privacy notice (HK-40).
- **Defaults added:** HK-50 to HK-53. HK-47's example moves on: Mission 4's confirmation now emails "Mission 5 is open".
- Tests: `mission5.test.js` (21, by rule ID, with a whole M4-H to M5-I journey through the one door). Diamond's 30 and the Hackathon's 316 pass on both stores. Rule matrix: 56 blocking rules, all with a test. The walk: 394 page visits at 390 and 1280 px with no errors, and 26 flow steps, including Mission 5 from mid-test to Confirmed in the browser.

### Dashboard review fixes (6 and 7 December 2026)

From a review of both programmes' screens, code and flows.

- **Saves one at a time.** Two saves of one record at the same moment (two quick ticks, two tabs) made two copies of a new record, or lost a field: a write reads the record, changes it and writes it back. Now each backend runs one call at a time in-process (dev server, demo, tests), and on Postgres a transaction lock holds an owner's writes (`own()`, Hackathon) or a person's calls (Diamond's one door) one after another: `store.lock(key)`, `pg_advisory_xact_lock`. The record screen sends its saves in order too.
- **Read-only where nothing can be written.** `getRecord` returns `readOnly`, the owner's reason a save would be refused (Locked, under review, not marked for the resubmission); the record shows it read-only with that reason. A Locked mission's cards have no links; under review they read "View".
- **Confirm before what can't be undone:** Erase now, Erase cohort, the coach's Confirm and Ask for a resubmission, and changing an owner's coach (`Confirm` in `components/ui.jsx`).
- **Sign-in.** "Keep me signed in on this device": a 30-day token in localStorage, otherwise 12 hours in the tab. A sign-in that ends shows the sign-in page on the same address; signing out forgets unsaved Hackathon drafts. Tokens are still not stored, so a password change does not end other sessions (`sessions.js`).
- **Words.** A missing field reads as a task ("tick “I have recorded their consent”"). The spec's field names in help text and the coach's hints read as their labels, and the hints say where to look ("Look at…") rather than what the app should show. Internal errors no longer reach the screen.
- **Smaller.** Diamond's weekly forms close only after a save goes through; busy states on withdraw, split, restore, record a change and invites; the admin overview opens with six counts; one primary button in Diamond's Up next; the queue reads "22 (target 3)". CSS: every note box had about 38 px of empty space (the icon spans 20 grid rows with a row gap), and on a short phone page the top bar stretched to fill the screen.
- **Not done:** Diamond's own "email me a sign-in link" needs a sender: Diamond has no mailer, and the Hackathon's emails say "Be The Rod Hackathon" and link to `/hackathon`.
- **Next:** the elevation plan in `docs/elevation-plan.md` (four phases over about 16 weeks), with its sourced research in `docs/research/`.

### Steady approved (7 December 2026)

The client chose design direction A, **Steady**, from three mockups. The specification is `docs/design/STEADY.md`, the approved screens are in `docs/design/steady/`, and Hanken Grotesk is in `apps/web/src/assets/fonts`. It is built in three sessions, `prompts/design/01` to `03`.

- **Steady 1, the foundation (7 December 2026).** Every screen in both programmes wears Steady: the tokens of `STEADY.md` in light and dark (coral, coral ink and coral soft; the `--gold-*` tokens point at coral, so earned is coral everywhere; the Hackathon's flags are amber), Hanken Grotesk beside Inter, the navy frame (sidebar with the white logo, coral active icon and dot, coral avatar; navy phone header with "Be The Rod" as the Hackathon's short name; white tab bar with the coral-soft pill), and the shared components restyled (buttons with a coral variant for navy panels and quiet as text only, cards without shadows, chips, pills, notes, fields, tables, dialogs, toasts, skeletons; every tap target 44 px; a 3 px indigo focus ring, lighter on navy). The dialog now traps Tab. Steady's building blocks are in `components/steady.jsx` (`NextStep`, `Ring`, `SegBar`, `CheckRow`, `Rod`, `RodDots`, `StatPair`, `DoNow`), unused until session 2; checked in a throwaway preview at 1280, 390 and 320 px in both themes. Fixes found on the way: `.kv` labels capped at 40% (long labels pushed values off a 390 px screen on four pages), and buttons, badges and toasts on green or red read in dark mode. The walk now fails a page wider than the screen and Tab leaving a dialog, takes its screenshots of the sign-in page, every role's home, the coach review and an owner's form, and takes `SCHEME=dark`; it passed in both themes. The home screens keep today's content until session 2.
- **Steady 2, the two home screens (7 December 2026).** Diamond's member home and the Hackathon's owner home are built as approved, from `components/steady.jsx` and the data each already loaded (no new function or stored field). **Diamond:** the greeting; a next-step panel holding the first "Up next" item (its first sentence as the heading, the rest under it), or else the next seal ("Seats Certified opens on 7 December" while its date is ahead, "Next seal: …" once it is open) with the step's line, "Open {step}" (the step's first screen) and "What the seal needs" (the gate's screen, where the checklist is); the ring shows the week's habit points and, with one left, the day it comes from. The other "Up next" items keep their buttons in a card above This week. This week is a segmented bar and check rows; the plan is quoted, the day chips go indigo soft with a tick, and Friday's open questions sit behind one "Answer the two questions" button. On the right a stat pair (points and rank, seals and the next one) and "Your year on the rod" with the Anchor line; the month strip and `SealPath.jsx` are gone. Business NPR, council actions and the goal follow below This week. The coach's member file shows the same body with "Needs attention" in place of the panel. **Hackathon:** the header holds the business and the current mission's month ("Month 2: building what holds"); the mission card is a white card over the navy header on a phone and a navy panel from 960 px: open, "N things left before you submit" with one row per record linking to it (titles from `getMission`), "Continue Mission N" and the standby date; submitted, "Your coach reviews within 3 working days" (from settings) and an outlined "Open Mission N"; needs resubmission, the coach's words, the checks to work on, the records to change and "Resubmit by {date}". The check-in form moved to `#/hk/checkin` (same fields and save); the home shows a "do this now" with the gap in words, or "Checked in this week", and the reminder email links to the new screen. The Rod is nine numbered dots and "Next: …" on a phone, and the vertical rod with the three months and checkpoints from 960 px. "Open" pills are indigo soft. The walk visits `#/hk/checkin`, checks in from the home in its first flow and counts the Rod's dots; it passed in light and dark, and its home screenshots are retaken. Checked by hand at 1280, 390 and 320 px and at 200% zoom, light and dark: nothing needs you, something needs you, four of five points, the week complete, and open, submitted, needs resubmission, check-in missing or done, Mission 1 with its Day 1 items and Mission 6 not in the app yet.
- **Steady 3, everyone else (7 December 2026).** Every role's home now has one next-step panel and cards below it, from data each screen already loaded (no new function or stored field). **Diamond coach:** a greeting; the panel names the review at the front of the queue ("Ravi Varma’s Decision cards, waiting 58 days", rounds 1 and 2 first) with "Review it" (or "Continue the review") and the member file, else a gate that is READY ("Decide the gate"), else "Nothing is waiting for your review" with the members list. Alerts are rows like the member's Up next, with written-out dates ("overdue since 7 September": `sayDates` in `lib/format.js`, on the server's own sentences). The queue, gates and spot-checks are cards; spot-checks say "Confirm" (outlined) and "Concern" (quiet), and sit last so a phone reaches the stat pair (reviews waiting, this week's load, over capacity in red) and where the members are first. The panel uses the member's name, as every coach screen does: the queue does not carry the business. **Hackathon coach:** the panel names the oldest submission ("Mission 2 from Menon Steel Traders", "Waiting 17 working days (target 3)") with a red "2 past the target" when any are, "Review it" and the owner file; the queue table follows with outlined buttons. The review has "Go to the checks" at the top on a phone (it moves focus there too), and the checks card counts "3 of 10 answered". **Admins:** Diamond's panel holds a Falsified finding to decide, then unmatched CA statements, then overdue ones, else "Nothing is waiting"; its counts are the Hackathon's row of figure cards. The Hackathon's holds open erasure requests (with the first due date), then owners stuck after a resubmission, then failed emails. **Cluster partner:** the panel holds the run or loop review that has waited longest ("Confirm Arjun Pillai’s fix run", "Open and confirm"); interviews they joined stay read-only in the list, as before. **The pass over every other screen** (the walk's routes, both programmes): green and coral action buttons are indigo (witness, confirm a mission, issue a certificate); "Add …" on step screens and "End the chain" are outlined, so each screen has one main button; bars that count (where the members are, deviations, failed checks) are neutral ink, not coral; two leftover `Public Sans` spans and an 8 px radius are gone; card titles (`.item .title`) are in Hanken Grotesk; empty states say what will appear there; a member's item form, an owner's record and an owner's scorecard say how far they are ("4 of 7 answered", "2 of 6 scored"); codes are out of owner headings (the record's code under its title, "P2" before a pillar, worksheet numbers, the coach record code on the feedback card); an error toast stays until it is closed or the person changes page. The coach's owner file shows the same Rod the owner sees (the old one in `parts.jsx` and its CSS are gone). Fixes found on the way: the points board's "you" row was laid out as the sidebar's account footer (both used `.me`); a list that is its own card had no side padding; the coach's bars collapsed because `.meter.count` caught the tab badge's `.count`. Both walks passed with flows, light and dark, and the home screenshots are retaken. The new homes checked by hand at 1280 and 390 px in both themes, and at 640 px (a 1280 px window at 200%) and 320 px.
- **Left from Steady:** the Diamond coach's panel can name the business only if `coachHome` returns it (a function change, not made here). The sign-in and set-password pages are as session 1 left them: Hanken headings, the indigo button and the focus ring, with the navy panel unchanged.

### Phase 6b, Part D: the pilot on the live site (8 December 2026)

On `https://tfs.dembok.com` and its database (HK-39). A test cohort finished Mission 1, every email arrived in the inbox, none in spam, and self-export and the erasure request worked. The erasure itself runs on 10 December (the 48-hour notice).

- **Production settings.** `/api/health` answers `{"ok":true}`. `RESEND_API_KEY`, `HK_MAIL_FROM`, `HK_SUPPORT_EMAIL` and `APP_URL` are set for Production. The sender was first set to an unverified domain (`tsf.dembok.com`, a typo for `tfs`): Resend refused every email with "403: The tsf.dembok.com domain is not verified" until it was corrected and redeployed. The one email that failed meanwhile was sent again from the Emails page. `tfs.dembok.com` and `mail.dembok.com` both have Resend's DKIM and SPF records. The support address `manoj@dembok.com` shows in the emails' footer and the privacy notice.
- **The first Hackathon admin.** `npm run setup -- amalmanoj.official@gmail.com "Amal Manoj" --hackathon` against production (`APP_URL=https://tfs.dembok.com`): the account kept its Diamond admin role; the link opened `/hackathon`, a password was chosen and the notice read. Manoj Thomas was already a Hackathon admin from earlier testing.
- **The test cohort** "Test cohort, pilot 8 Dec" (the earlier "Test Cohort" with owner Benz belongs to another test). Test coach `dembok01+coach@gmail.com`: `dembok01@gmail.com` is already the Diamond coach "Vijay", and enrolling it would have reused that account and its password (HK-29). Test owner `sleeck58@gmail.com`, "Test business (illustrative)".
- **The flow, in order:**
  - The invites to the coach and the owner arrived; each link opened `/hackathon` and set a password.
  - The owner signed out and signed in again from `/hackathon` with email and password, then acknowledged the notice by keyboard (Tab to "I've read this", Enter); so did the coach.
  - In the browser: the Engagement Boundary (each field "Saved" on Tab) and Scan Plan slot 1. Through the API from the owner's own signed-in tab: the register of 8, five fires, slots 2 and 3, three scans with entries. "Submit Mission 1" in the browser; the records turned read-only (L15).
  - The daily job, run from Vercel's Run button on `hk-daily-job`: its audit row reads "1 coach digests", and nothing else was due (no other owner had a submission, a reminder or an alert that day).
  - The coach marked the five M1-F checks Pass ("Confirm" stays disabled until all five are answered, K1) and confirmed by keyboard. Mission 2 opened (P3) and its email arrived.
  - "Download my data": `my-hackathon-data-2026-12-08.json`, 48 KB, private fields included (HK-41), with the two emails sent to the owner.
  - To reach the extra-attempt dialog: Mission 2 through the API, submitted; the coach asked for a resubmission twice (the second dialog says it is the final one, R4); the owner showed under "Owners to talk to"; the admin granted the extra attempt by keyboard (D4-2).
  - "Ask to erase my data" (the owner's dialog, by keyboard), then "Email me a sign-in link" from `/hackathon` (answered the same as for anyone, and the link arrived). The admin scheduled the erasure: it erases on **10 December at 14:25 IST**, and the warning email went.
- **Every email, each Sent with a Resend id and seen in the inbox:**

  | IST | To | Subject |
  | --- | --- | --- |
  | 10:16 | coach, owner | Your place in the Be The Rod Hackathon |
  | 10:35 | admin | Your sign-in link (failed on the unverified sender, then sent again) |
  | 13:56 | coach | Today in the Hackathon: 1 to review ("New submissions: Test owner, Mission 1") |
  | 14:04 | owner | Mission 2 is open |
  | 14:12, 14:14 | owner | Your coach has reviewed Mission 2 |
  | 14:16 | owner, coach | Mission 2: one more attempt (the new window closes on 15 December 2026) |
  | 14:24 | owner | Your sign-in link |
  | 14:25 | owner | Your Hackathon data will be erased on 10 December 2026 |

  No email holds anything the owner or the coach wrote; the coach's feedback text is in none of them. From 10:41, when commit `4174af4` went live, they sign off "TFS Team" (changed on request).
- **Keyboard, on the live site.** The privacy notice; the coach's Confirm and Ask for a resubmission dialogs; the extra-attempt dialog (focus opens in Reason, Tab goes round Reason, Grant and Close, an empty reason is refused and keeps focus, Escape closes and returns focus to the button); the owner's erase dialog; the Erasure page with its Schedule and Cancel (its form opens with focus in the reason; Escape left the erasure scheduled). Every dialog is a labelled modal with a visible focus ring.
- **320 px and 200% zoom**, on the same build locally (the Chrome window could not be resized, and "Erase now" and the extra-attempt dialog are not reachable on the live site today): the Erasure page, the "Erase now" confirmation, the extra-attempt dialog and the owner's erase dialog at 320 px and at 640 px with 2x pixels (1280 px at 200%). Nothing is wider than the screen, each dialog becomes a full-width sheet, Tab stays inside, no console errors.
- **Found:**
  - At 320 px the "Erase now" confirmation's heading and text are right-aligned: the dialog is drawn inside the table cell, which the narrow layout right-aligns. One line fixes it (`text-align: start` on `.dialog > div`), but the dialog is shared with Diamond, so it waits for a yes.
  - After "Schedule the erasure" the button is gone and keyboard focus falls to the top of the page.
  - The "Cancel the erasure" form does not say whose erasure it cancels, while two may be listed.
  - Nothing in the app erases or removes a coach: HK-42 covers owners, so "Test coach" stays in the coach lists after the test owner is erased.
  - The private-name flag (F8) matches each word of three letters or more in a staff name: the test names "Test Staff One" and "Test Staff Two" flagged "two days" in the fires and "Test" in the owner's note. As specified; a real staff name rarely collides like this.
- **Not done:** "Erase now" by hand with the keyboard on the live site, from 10 December 14:25 IST (or the 01:30 job on 11 December runs it). The test coach's removal (see Found). Switching HK-39 back: a real owner (Bex Systems, cohort BNI SYNERGY) was enrolled on 8 December at 10:09 IST, during this session, and the pilot continued on production with the user's agreement, kept to the test cohort.

### Where the app stops people (HK-54, 8 December 2026)

Built before the first real test users enrol, on request: from now on, every time the app refuses what someone tried (code rule or input), it records where, so the pilot can see where people get stuck. The access refusals were already in `hk_audit`; these were not recorded anywhere.

- `engine/refusals.js` and a new table `hk_refusals`, written by the one door after a refusal (`backend.js`), never masking it. Each row: the function, the code, the rule IDs the message starts with, the record, mission, instance and stage the call named (only ones the app knows), the record's own field and table labels found in the message, and for a refused submission its gaps (rule, record, field). Never the message: some repeat what was typed. The same refusal by the same person on the same IST day counts up (`count`), so repeated tries show.
- Not the owner's data, like the audit log: left out of "Download my data" and of erasure (it holds none of their words), and it loses who after `retention.logDays` (`redactLogs`). The privacy notice's "a short record that something happened" covers it; no new notice version.
- The admin's **Pilot** page gains "Where the app stopped people" (what they tried, the rule with the client's own text, tries, people, last) and "What was missing at submission" (record and field, from refused submissions). It follows the page's cohort filter.
- Tests: `refusals.test.js` (5, HK-54): the submission refusal with its rules and gaps and the daily count; no words when a message repeats a typed sentinel; access refusals and successful calls record nothing; the export and the year's redaction; the Pilot page. The HK-42 erasure test now lets the logs grow by the admin's refused "Erase now" tries. Diamond's 30 and the Hackathon's 323 pass. Checked locally in Chrome at 1280 and 390 px.
- New default: HK-54.

### Production database reset (8 December 2026)

On request, before the first real test users enrol: every row of `diamond.rows` was deleted except the two admins, Amal Manoj and Manoj Thomas (their `users` and `credentials` rows, their Hackathon admin rows in `hk_people` and their `hk_privacy` acknowledgements): 1,621 rows deleted, 8 kept, by one SQL statement. No backup was taken, by choice. Gone: every other account (Diamond's sample people, the coaches, the Part D test coach and owner, and the owner enrolled earlier that day), every Diamond and Hackathon cohort, all records, emails, refusal and audit logs. The evidence bucket was already empty. This is outside the app's "nothing is deleted" rule, a one-off reset of test data. Part D's pending erasure (10 December) and the test coach's removal no longer apply.

### Phase 8: the client's rules for Missions 5 to 9 (15 December 2026)

On `main`, from `prompts/hackathon/09-client-rules-m5-m9.md`. The client's `app_rules_M5-M9.json` is now the source for every Mission 5 to 9 rule.

- **Import.** `import-spec.mjs` reads his file beside `app_rules_M1-M4.json` and hashes it in `SPEC_HASH`. His 81 rules enter `RULES` as written. Draft Mission 5 rules with a counterpart in his files are not imported; the four with none stay as DR1 to DR4, each with `approvedDraft` and its `draftId`. The draft's crosswalk notes and coach hints are read through the same table (`DRAFT_IDS`), so the generated config cites his IDs. His `flag_words`, `money_fields`, `prerequisite_matrix` and `mission_substates` are exported from `rules.js` for the mission phases. 167 rules in all.
- **IDs (HK-58).** Every draft ID in the code, the refusal messages, the tests, the walk, the web app (the restart dialog listened for L19 and now listens for L21) and the living docs follows the table in `MISSION-5-READINESS.md`. `OPENS` is M5 P15, M6 P18, M7 P20, M8 P22, M9 P24. Mission 5's record completeness now cites P27, his rule for Missions 5 to 9, where Missions 1 to 4 keep P14. Searched afterwards: no draft ID is left with the draft's meaning outside the dated history.
- **Mission 5's differences.**
  - L20: a `[placeholder]` in any Seat Card's limit refuses the test start date and the first log row; drafting with one is fine.
  - F17: Mission 5's self-check answers are marked "no penalty" beside the evidence on the coach's review (HK-73, a default).
  - U7: a test checks that Mission 5's own words name no illustrative case without the label.
  - His Mission 5 flag words: every line was already raised by the Bonus 3 flags, so nothing new is flagged; a test runs each line (F12, F15), and a figure in a limit is still not money (HK-60).
  - S12: 7 days by default, 7 to 10 allowed, as before.
- **Privacy V16 to V20 on Mission 5.** Tests: the patterns are counts only, with no name, figure, private text or coach feedback (V16, V20); only the coach writes the coach record (V20); no function posts to the Community or calls AI, and the emails carry no owner text (V18, V19). R8 and A8 have tests too. All held already: no code change.
- **Checkpoints 2 and 3 removed (HK-65).** Gone from `SCORECARD_STAGES`, the missions' `checkpoint` fields, the default calendar, the scorecard engine (its Checkpoint 2 and 3 limits, the earlier scores beside a card, the stage order), the scorecard screen, the Rod and the admin's calendar column. A Checkpoint 2 or 3 call is refused as an unknown stage (input, SC-S3). Cards saved for them stay in `hk_scorecards` and are not shown; cohorts made before keep the checkpoints in their stored calendar, and the screen shows Checkpoint 1 only. Checkpoint 1 is unchanged. D3-2 is retired.
- **Privacy in the Hackathon (HK-66).**
  - The note shows under the Hackathon sign-in form only, from a new public `signInNote` ("ask your coach" until `HK_SUPPORT_EMAIL` is set).
  - Switched off: the first-sign-in notice (`privacy.notice`, new under HK-40), "Download my data" (`privacy.ownerExport`), "Ask to erase my data" (`erasure.onRequest`) and the list of cohorts due for erasure (`retention.cohorts`, new under HK-43). Their code stays behind the settings, and their old tests switch each one back on. `me` returns `privacy: null` while the notice is off. The account menu keeps "Email reminders" for owners.
  - The admin's erasure stays. With the owner's request off, the admin starts one from the Erasure page: `scheduleErasure` with an owner and a reason schedules it at once. The owner gets the 48-hour email without the download sentence (`erasureNotice`). The yearly redaction of the logs still runs.
- **Rule matrix.** A rule whose missions are all still to be built reads "not built yet (Mission N)". L25, V15, L51 and L52 read "not built (client decision)", and P19, P26 and A15 name the part the client took out (the sealed figure, the Checkpoint 2 and final scorecards, the Diamond line). Neither counts as a blocking rule without a test.
- **Not built, by the client's decision:** the Diamond line is A15 in his file. The phase prompt called it U5, the draft's number; his U5 is "Community" and "the gate" for Missions 6 to 9.
- Tests: Diamond's 30 and the Hackathon's 336 pass on both stores. Rule matrix: 197 rules, 47 not built yet or by decision; 67 blocking rules built, all with a test. The web app and the demo build. The walk gained three steps (no notice before the new owner's home; the note on `/hackathon`, not on Diamond's sign-in) and passed: 364 page visits at 390 and 1280 px with no problems, and every flow step, Mission 5 to Confirmed included (fewer visits than before: no Checkpoint 2 or 3 pages).
- **Default added:** HK-73.

### Phase 8a: the Bonus 4 to 6 worksheets in the engine (15 December 2026)

On `main`, from `prompts/hackathon/09a-bonus4-6-worksheets.md`. The fifteen worksheets of Bonus 4 (Profit Truth Formula), 5 (Operating Rhythm Blueprint) and 6 (Governed Growth Launchpad) run in the engine as Bonus 1 to 3 do. No mission records or screens yet: they come with `10a` to `10d`.

- **Formulas first.** `build_bonus4_6.py` now carries each calculation written from the worksheet's own code: B4_D3V1 `revgap`, B4L3 `hidden` and `audit`, B4L4 `leaks`, B4L5 `npr`, `gap`, `stack` and `freeze`, B5L1 `loops`, B5L3 `log`, B5L4 `cycle`, B5L5 `profile`, B6L4 `logs` and B6L5 `result`. Two more are the dates the code stamps when a box is ticked (B4L1 `paper_date`, B6_D3V3 `locked_on`). The outputs the reader guessed are corrected; a row's calculated column reads `table[].column`. The row ID columns' wording is in too.
- **The reader** had missed nine custom flags (B4_D3V1's date guess, eight of B6_D3V3's), defined through `XF0` or a helper call. It reads them now. Guidance blocks say which field they follow. The build scripts now run on Windows and hash with LF, so both derived specs rebuild byte for byte; Bonus 3's is unchanged.
- **Import.** 45 worksheets (20 derived), 29 calculations, 110 custom flags. B4_D3V1, B5_D3V2 and B6_D3V3 keep their spec IDs and stay apart from the flagship D3V1 to D3V3 (HK-61). `info_blocks` come through as guidance text, never fields, each with its section and the field it follows.
- **Engine.**
  - `engine/calcs-bonus4-6.js` holds every calculation, keyed `"<spec_id>.<id>"`, because B6L5's `result` is not B3L5's. It also holds the stats the flags modules share.
  - Money is whole paise (`parseRupees`), written back as the worksheets write it.
  - Every percentage is worked out in integers and rounded half up to one decimal, as the worksheets round, and may be negative (L31, HK-74).
  - `engine/flags-custom/B4L1.js` to `B6L5.js` hold each worksheet's flags, its row hints and its blocking checks, word for word. The warnings in a result message are hints (HK-49).
  - A custom flag now also receives the values, for B6L2's quick No and B6_D3V3's three numbers.
  - `optional()` may name fields as well as tables, for B6_D3V3's Not yet.
- **Checked against the client's own code.** A scratch harness (not in the repo; Playwright is not a dependency) loaded each worksheet's HTML in Chrome, gave it the same values, pressed every Calculate button and compared each output. It ran on the fixtures and 136 variations reaching every branch: 151 runs, every calculated output the same. The worksheets' own blocking checks gave nothing the engine misses. The one difference is by design: "press Freeze my baseline" becomes what still stops the freeze.
- **Tests:** `bonus4-6.test.js` (34). The P14, flag and calculation loops in `blocking.test.js`, `flags.test.js` and `calcs.test.js` now cover all fifteen. The number-range loop also tests ranges with no minimum or with decimals. Diamond's 30 and the Hackathon's 430 pass on both stores. Bonus 1 to 3 unchanged.
- **Default added:** HK-74. HK-49 now covers Bonus 4 to 6's hints.
- **Not on a screen yet:** there is no worksheet screen in the app. The guidance blocks, flags and calculations reach owners with the Mission 6 to 9 records (`10a` to `10d`), whose screens show each block where it sits. The lazily loaded flags chunk grows to 124 KB (38 KB gzipped).

### Phase 8b: his field dictionary and coach records; Mission 5 in line with them (16 December 2026)

On `main`, from `prompts/hackathon/09b-client-records-m5-m9.md`. The client's `mission_records_field_dictionary_M5-M9.json` and `coach_confirmation_records_M5-M9.json` are imported, and Mission 5 follows them (HK-71).

- **Import.** `import-spec.mjs` reads both files and hashes them in `SPEC_HASH`. It now produces 77 records, 38 of them for Missions 6 to 9, and 9 coach records. His data types give the field kinds, and his `required_when` phrases become conditions on the field they name. His private money and name fields are private. A phrase that needs a mission's own logic (12, all in Missions 6 to 9) is listed in the import report for that mission's session. Every evidence field of every check resolves: the report shows no missing targets.
- **HK-69, at import.** One list in the script, citing the decision, drops what his 12 December answers took out: record M6-B, M7-F's `unsealed_timestamp` (its `expected_npr` is typed, not calculated), the checks `expected_figure_sealed` and both `scorecard_confirmed`, coach rules K12 and K14, the scorecard review entries, and four sentences about Checkpoints 2 and 3 in his notes. The report lists all 14. His files are never edited.
- **Mission 5 on his records.** `spec/hackathon/derived/M5/crosswalk_M5.json` ties his fields to the Bonus 3 worksheets, so they keep the worksheets' words, checks and flags. It also gives words to the fields no worksheet holds and lists the app's own read-only fields beside his. The draft's crosswalk and coach record stay in `drafts/M5` as history; its rules still give DR1 to DR4.
  - Decisions are numbered 1 to 10.
  - The card handed over is `handover_card_id`, and its seat holder is that card's row in M5-D (one to three rows, the role calculated).
  - DR1 reads his limit forms and his crossed-out name.
  - His words for who decided feed B3L5's calculation of the seat result.
  - The Day 1 count sits on the result.
  - DR2 is retired: his result has no stepping-in answer. An override logged is a step-in, and a step-in with none logged is a prompt to the coach (HK-75).
  - The table of differences is in `MISSION-5-READINESS.md`.
- **His ten M5-I checks** replace our twelve, each with his evidence fields; the coach's prompts sit beside the check whose evidence they name. K15: his inactive check is kept but never shown. The coach records for Missions 6 to 9 are imported but not offered until each mission is in the app.
- **Missions 6 to 9** stay locked and "not built yet". The rule matrix now lists his K13 and K16 as not built yet, and DR2 as a client decision.
- **Tests:** the Mission 5 tests run on his fields: a whole Mission 5 through the one door, his ten checks, and every check showing its evidence fields. New import tests cover HK-69, his coach records, and the `required_when` readings. Diamond's 30 and the Hackathon's 432 pass on both stores. The walk passed: 364 page visits and every flow, the Mission 5 flow on his fields.
- **Demo cohort:** built from the new helpers whenever the dev server or the demo build starts, so it follows his fields. Nothing was written to the production database.
- **Default added:** HK-75. HK-73 updated.

### Phase 9: Mission 6, Truth (16 December 2026)

On `main`, from `prompts/hackathon/10a-mission-6.md` and `10-method-missions-6-9.md`. Mission 6 is built from the client's records and his coach record M6-J. Missions 7 to 9 stay locked and "not built yet".

- **Crosswalk.** `spec/hackathon/derived/M6/crosswalk_M6.json` maps his 73 Mission 6 fields to the Bonus 4 worksheets B4L1, B4_D3V1 and B4L3, in the shape and status words of his Missions 1 to 4 crosswalk. `check_crosswalk_M6.py` passes: every field is mapped or marked, every target exists, M6-B is dropped (HK-69) and his money field is private. `README.md` lists each difference; his dictionary wins. The import reads both mission crosswalks through one adapter.
- **Records.** M6-A to M6-H, without M6-B: the expected figure stays on paper, and the mission shows B4L1 section 3's own guidance (HK-59, HK-69).
  - The timeline header and its points are kept per instance (1, or an optional 2).
  - Codes: candidates 1 to 3, hidden costs H1, activities 1 to 3, decisions CD1.
  - Links, not copies (A11): to the Mission 3 Flow Choice, the candidate kept, Mission 3 events, Mission 4 runs, Mission 5 overrides and Seat Cards.
- **Rules.**
  - L26: exactly one candidate kept, and only one whose three tests are Yes. "Stabilised" needs a basis. The Mission 4 flow, whose test did not hold, starts as not stabilised.
  - L27: a date counts as proven only with its document. A date or document number changed on a later day is a prompt to the coach (F14).
  - L28, A10: the earned date, the books date, recorded-before-earned and the gap in days, worked out as B4_D3V1 does.
  - A10: the audit's totals, Fatigue Alerts and Red Flag counts.
  - F13: a real instance.
  - P19: every gap with its rule, with no sealed figure and no scorecard.
  - P20: Mission 7 opens on M6-J Confirmed with both instances on file; a second instance added later opens it then.
- **Step-ins and money.** A12: the step-ins are counted from M3-F, M4-E and M5-F, and kept in hours by the owner's estimate, never priced. V14: hidden-cost rupees are whole paise (`parseRupees`), private to the owner and the coach. The record editor shows money in rupees.
- **Flags.** His flag words warn and never block. B4L1's and B4L3's hints now run on his records: the engine reads his rows in the worksheet's names and words, then puts each hint back on his field (Mission 5's records too). B4_D3V1's hints stay off his timeline, which holds one date per point.
- **Coach.** His nine M6-J checks, each with its evidence fields. Coach-only prompts: a date changed later, a date no document backs, an instance not paid for yet, a flow stable on other evidence. The review shows the hidden costs beside the step-in hours.
- **Standby (S10):** offered, and allowed, only when no candidate passes its three tests.
- **Screens.** The Revenue Timeline as five dated points, proven or not, on the mission and the coach's file. The paper guidance on the mission page. The hidden costs table on the review. The Rod's Mission 6 station opens.
- **Demo cohort:** owner 8 has Mission 6 Confirmed with one instance, so Mission 7 waits (P20). A new owner 9 (Krishnan Textiles, illustrative) is part way through Mission 6. The walk completes her Mission 6 in the browser: a hidden cost added there, then submitted, and the coach confirms.
- **Tests:** `mission6.test.js` (17), named by his rule IDs and check names, with the whole journey from M5-I Confirmed to M6-J Confirmed. Earlier tests now treat Mission 6 as in the app and count nine demo owners. Diamond's 30 and the Hackathon's 449 pass on both stores (479 on Postgres). The walk passed: 518 page visits and all 36 flow steps.
- **Default added:** HK-76. D5-1's standby week covers Mission 6.

### Phase 9: Mission 7, Freeze (16 December 2026)

On `main`, from `prompts/hackathon/10b-mission-7.md` and `10-method-missions-6-9.md`. Mission 7 is built from the client's records M7-A to M7-I and his coach record M7-J. Missions 8 and 9 stay "not built yet".

- **Crosswalk.** `spec/hackathon/derived/M7/crosswalk_M7.json` maps his 93 Mission 7 fields to B4L4 and B4L5. Two are dropped: `unsealed_timestamp` (HK-69) and `freeze_signature` (his own). `check_crosswalk_M7.py` passes. It reads his money line's words ("amounts", "gaps") as the fields they name. A new `percent` mark keeps the NPR, the three figures and their gaps private (V14) without reading them as rupees. `README.md` lists each difference; his dictionary wins.
- **Records.**
  - Codes: instances 1 to 5, distortions VD1, leaks LP1.
  - Links, not copies (A11): each instance to the Mission 6 instance with its order code; distortions and leaks to the earlier records (and leaks to the set's instances); each Impact Trace row to its leak; the three figures to the distortions; the stack's six rows to their records.
  - The NPR Calculation keeps a version on every recalculation (A9).
- **Calculations (A10, L31).** On Phase 8a's B4L4 and B4L5 code:
  - each instance's moment proven by the document for the moment chosen in M6-E, and whether it is included;
  - each leak's instances in the set, the impact score and the frequency rank;
  - the Net Profit Ratio from whole paise, one decimal, may be negative, with the estimate share and the left-out instances;
  - the three figures: Day 1's reported figure, the expected figure typed once from paper (HK-59), the verified figure and both gaps;
  - whether the stack passes.
- **Rules.**
  - L29: completed instances only, and both Mission 6 instances in the set.
  - L30: an exclusion for "Other" and a set under five go to the coach.
  - L32: the freeze is refused, listing what fails, until the six stack records pass and the stack's Mission 6 records are complete.
  - L33: only the owner freezes, by typing the declaration. The number, Mission 7's records and the Mission 6 records it reads become read-only, with a snapshot.
  - L34: after it, a dated correction note, or the coach's reissue (version 1 beside version 2, with the reason). R9: a resubmission cannot change the number.
  - L35: no target field. L36 and F13: the trusted person is a type and a private reference, and "shared in the Community" must be No.
  - P21: every gap with its rule, the freeze last. P22: M7-J Confirmed opens Mission 8. S10: no standby week.
- **Flags.** F16: "because" and verdict words in a distortion or a leak. F12: his solution words in a parked fix, with B4L4's own instruction as the message. B4L4's and B4L5's hints run on his records. A trusted person's reference naming a staff member or the coach is a warning.
- **Coach.** His fourteen M7-J checks with their evidence fields. Prompts: unlisted exclusions, a set under five, each leak's count against its links, ranks that differ, and a trusted person of the type "Other". The NPR is recalculated from the submitted rows beside the calculation, never judged (K13). The review shows the baseline.
- **Screens.** The baseline panel on the mission page, the coach's review and the coach's owner file:
  - the NPR with its versions;
  - the three figures side by side with the gaps;
  - the frozen number, each version of it and the correction notes, with a form to add one.
  The freeze box on the Baseline Freeze Record. A checkbox picker for fields that link several records. The Rod's Mission 7 station opens.
- **Demo cohort:** owner 8 traces the second instance, freezes at 6.6% and has Mission 7 Confirmed, so Mission 8 opens. A new owner 10 (Pillai Cartons, illustrative) is part way through Mission 7. The walk completes his Mission 7 in the browser: the freeze typed there, a correction note added, then submitted, and the coach confirms.
- **Tests:** `mission7.test.js` (16), named by his rule IDs and check names, with the whole journey from M6-J Confirmed to M7-J Confirmed. Earlier tests now treat Mission 7 as in the app and count ten demo owners. Diamond's 30 and the Hackathon's 465 pass on both stores (495 on Postgres). The walk passed: 732 page visits and all 43 flow steps.
- **Default added:** HK-77.

### Phase 9: Mission 8, Cadence (16 December 2026)

On `main`, from `prompts/hackathon/10c-mission-8.md` and `10-method-missions-6-9.md`. Mission 8 is built from the client's records M8-A to M8-G and his coach record M8-H. Mission 9 stays "not built yet".

- **Crosswalk.** `spec/hackathon/derived/M8/crosswalk_M8.json` maps his 111 Mission 8 fields to B5L1, B5_D3V2, B5L3, B5L4 and B5L5. Eight app fields sit beside his, each with its rule. `check_crosswalk_M8.py` passes. `README.md` lists each difference; his dictionary wins. His last four pending "required when" phrases now have readings, so none are left.
- **Records.**
  - Codes: activities 1 to 10, loops L1 to L3, deviations DV1, touchpoints T1.
  - Links, not copies (A11): presentations and deviations to their loop, loops and touchpoints to Seat Cards, deviations to overrides, touchpoints to earlier records, and the improvement to its touchpoints and records.
- **Rules.**
  - L38: three activities chosen, from those that move one of the four things, one at least on the frozen workflow or a Seat Card.
  - L37: one seat, steps and evidence two lines each, two numbers at least; the worksheet's stranger test and five mistakes. F13: "owner may step in earlier" must be No.
  - L39: the loops are one versioned record. From the window's start a change is a revision with a dated reason; each deviation keeps its version, and each loop's status (Draft, Presented, In use, Revised) is worked out.
  - HK-64: a presentation row per loop.
  - S13: a window of 7 to 10 days, three planned runs a loop; the owner involvement definition prefilled, added to, never weakened.
  - L40, HK-70: a deviation's agreed time comes from its loop's version; within it and closed are worked out. Rows are stamped and never withdrawn, and a later day is back-dated (F14).
  - A10: the cycle's counts and the Founder Dependence Profile, with B5L4's and B5L5's calculations. L42: recorded, not implemented, with the override counts read from their records.
  - P23: every gap with its rule; too few runs need a standby week or a note. S10: a standby week only when a loop ran fewer than three times, extending the window. P24: M8-H Confirmed opens Mission 9.
- **Flags.** His flag words on activities, loops, deviations and statements; B5L1 to B5L5's hints run on his records. A summary line with no count is flagged, never blocked.
- **Coach.** His thirteen M8-H checks with their evidence fields. Prompts: back-dated deviations, step-ins outside the condition with the part that failed, quiet loops that ran, closed on time per loop, and the operational share. The review shows each deviation beside its loop's version.
- **Screens.**
  - The loops panel on the mission and the owner file: each loop with its deviations and the days left, and L41's line.
  - The revision box once the loops are in use.
  - A date-and-time input, typed in India time.
  - The deviations beside their versions on the review. The Rod's Mission 8 station opens.
- **Demo cohort:** owner 8 has begun Mission 8. A new owner 11 (Raman Steel Tubes, illustrative) runs Missions 6 to 8 and has Mission 8 Confirmed, so Mission 9 is open. The walk completes owner 8's Mission 8 in the browser: a loop revised in use, a deviation logged with its time, then submitted, and the coach confirms.
- **Tests:** `mission8.test.js` (16), named by his rule IDs and check names, with the whole journey from M7-J Confirmed to M8-H Confirmed. Earlier tests now treat Mission 8 as in the app and count eleven demo owners. Diamond's 30 and the Hackathon's 481 pass on both stores (511 on Postgres). The walk visited all 848 pages, but the machine ran out of memory during its scripted flows, so the Mission 8 flow has not run yet: run the walk again before relying on the Mission 8 screens.
- **Default added:** HK-78. D5-1's standby week covers Mission 8.

### Phase 9: Mission 9, Climb (16 December 2026)

On `main`, from `prompts/hackathon/10d-mission-9.md` and `10-method-missions-6-9.md`. Mission 9 is built from the client's records M9-A to M9-J and M9-M and his coach record M9-N. Every mission is now in the app.

- **Crosswalk.** `spec/hackathon/derived/M9/crosswalk_M9.json` maps his 92 Mission 9 fields to B6L1, B6L2, B6_D3V3, B6L4, B6L5 and D3V5. Eight app fields sit beside his, each with its rule. `check_crosswalk_M9.py` passes. `README.md` lists each difference; his dictionary wins.
- **Records.**
  - Codes: progress entries PL1, strain entries SL1. The sheet and the result each have a row for each of his three numbers, written by the app.
  - Links, not copies (A11): the sheet to the statement, the locked Anchor version, the flow kept, a Seat Card and the frozen baseline (cited, never recalculated, L48); a pace review to its log entries.
- **Rules.**
  - L44, L47: one initiative, a deliberate change under one driver, from a source record; versioned until the lock (A9).
  - L43: the gate's five questions with evidence; a quick "No" to question 4 with no note is flagged. "Not yet" names the question that stopped it, the sheet waits, and the mission is complete (P26).
  - P24, L45: the sheet and card lock together, with the statement and the gate, by the owner's typed sentence, once the baseline is frozen, the gate says go and all four are complete. F13: a starting value from "memory" is refused. A14: the first review is a day of the window, never a date.
  - L46, R9: after the lock a number changes only by a dated note, never an edit; an attempted edit is refused and kept, and the coach sees it. A coach-directed reissue does not apply.
  - P25, S14: the window, the logs, the pace review and the result open only after the lock. The window is 7 days until chosen, 7 to 10; the step-in definition is prefilled and added to, never weakened.
  - L49, F14, A10: log entries are stamped and stay on their log; a later day is back-dated. Strain is counted per category, a pattern from the third, and checked against the rollback card.
  - L50: each locked number beside what was observed, its direction and whether it went as expected; "nothing rewritten" calculated.
  - L53: Diamond Interest is never asked for, reviewed or scored; the admin sees only owners who ticked contact consent. S10: a standby week extends the window once it has started.
  - M9-N Confirmed ends the programme window: the home says so, and nothing opens after it.
- **Coach.** His eleven active M9-N checks with their evidence fields. Prompts: back-dated entries, any attempted edit of the locked sheet or card, the lock against the window's start, and the strain counts and rollback trigger. The review shows the climb: the sheet, the window, the logs and the result beside the locked numbers.
- **Screens.**
  - The initiative panel on the mission and the owner file: the gate, the locked numbers with their dated notes, the rollback trigger, the window's day, both logs and the result.
  - The lock box on the sheet; after the lock, the dated-note form, and no edit.
  - The admin's Diamond Interest list (consent only). The owner's home after M9-N: "The programme window has ended."
- **Demo cohort:** owner 11 (Raman Steel Tubes, illustrative) has begun Mission 9: the gate said go, the sheet and card are locked and the window has started, with its first progress entry. The walk visits the Mission 9 pages and adds a dated note in the browser; it has not finished a run yet (see Open).
- **Tests:** `mission9.test.js` (13), named by his rule IDs and check names, with the whole journey from M8-H Confirmed to M9-N Confirmed. Earlier tests now treat Mission 9 as in the app. Diamond's 30 and the Hackathon's 494 pass on both stores (524 on Postgres). Rule matrix: 91 blocking rules, each with a test.
- **Default added:** HK-79. D5-1's standby week covers Mission 9.

### Open

- **A typed declaration in another language** needs the client's approved wording (HK-17).
- **Worksheet warnings on a choice change.** The F9 prompts reach the coach, and the owner sees "which was it?" and the clean-log question on the Test Log. "A scenario that does not match the log" is not ported yet.
- **`npm run test:pg` is slow** and memory-hungry (every test file runs its own in-process Postgres). On this machine, run it in chunks with `--test-concurrency=2`.
- **The Mission 8 and Mission 9 walk flows have not run** (16 December: both times the machine ran out of memory part way). The Mission 9 walk visited all 1148 pages, but its problems print only at the end, so the pages are unchecked too. Run the walk again with more memory free.
- **The walk is not in `npm test`.** It needs Chrome and an installed Playwright (not a dependency of the repository), and a dev server on fresh data. Run it after screen changes (see the script's header).
- **HK-39 goes back to branches and previews**: real test users enrol from 8 December. Set up a Preview environment with its own Supabase project before the next change.
- **A way to remove a coach** (Part D found none), so test coaches leave every list.
- **Three small screen fixes from Part D:** the "Erase now" text right-aligned at 320 px (shared CSS, so Diamond's dialogs too), focus after "Schedule the erasure", and the cancel form naming the owner.
- **Hackathon rows written to Diamond's `audit` before Phase 6** (the daily job's rows, if `main` ran it in production) stay there: nothing is deleted. Diamond's admin can tell them by `programme: "hackathon"`.
- **An erased owner's email can stay in Diamond's sign-in throttle** if they ever typed a wrong password: that row's id is `login:<email>`, and an id cannot change.
- **K5's `resubmission_count`** is 0 to 1 in the client's coach record spec; after an extra attempt (D4-2) the third coach record says 2. Ask the client to allow 2.
- The worksheets' "press Calculate again" checks are gone for good. The app always recalculates (WS_CALC), so a stored count can't go stale.
- **The send happens inside the request's transaction.** If a function fails with a bug after an email went, its outbox row rolls back. Rare; send after commit if it matters.
- **The Emails and Pilot pages read whole tables.** Fine for a pilot; page or aggregate in SQL past a few cohorts.
- **Mission 5 rows saved on the draft's fields** (any test owner who reached Mission 5 before Phase 8b) stay as they were: nothing is deleted, but his fields start empty for them. Check production for Mission 5 records before this phase is deployed, and decide with the client whether those owners re-enter them.
- **Mission 9's step-in definition** is the app's words ("Stepping back into the work this initiative hands to a seat."), prefilled until the client gives his (HK-79).
- **L29 both ways:** if the two Mission 6 instances are no longer among the last five completed, the set cannot be both. The app keeps both instances in the set and the coach sees it; ask the client which wins.
- **The DR1 and DR4 texts** in the rule matrix are the draft's (empty chair, D1 to D10); HK-75 records what the app does now.
- **The admin's "Erase an owner's data" form** and the owner's "Email reminders" account page are new screens the walk visits but no flow fills in yet.
- Next: every mission is in the app. Run the walk with memory free, then the pilot.
