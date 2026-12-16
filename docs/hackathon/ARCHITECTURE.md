# Hackathon architecture

The Hackathon is a second programme in the diamondGame repository. It shares the platform (store, sign-in, files, deploy, design system) and has its own rules package. Diamond's behaviour must not change: its tests run green at the end of every Hackathon phase.

## Packages

```
spec/hackathon/source/            the client's JSON files (never hand-edited)
spec/hackathon/derived/           specs read from the client's files until he sends his own (Bonus 3)
scripts/hackathon/import-spec.mjs reads the source and derived files, writes packages/hackathon/src/config/generated/
packages/hackathon/               "@diamond/hackathon": the Hackathon rules engine and functions (ESM, no dependencies)
  src/config/generated/           records.js, worksheets.js, flags.js, calcs.js (metadata only), rules.js,
                                  coach-records.js, scorecard.js, scan-plan.js, spec-hash.js   (DO NOT EDIT)
  src/config/programme.js         missions M1 to M9, stages, cohort calendar default, record order per mission
  src/config/settings.js          every open decision as a setting with its default and decision ID
  src/config/copy.js              user-facing words, flag messages, approved names (U1 to U4)
  src/engine/fields.js            field kinds, the yes/no mapping (G15), dates with "not proven" (A6), ranges
  src/engine/flags.js             shared flags (verdict_word, money_figure, private_name) + custom flags
  src/engine/flags-custom/*.js    one module per worksheet, ported from custom_logic_source, pure functions: flags,
                                  the completeness rule (extra) and, for Bonus 3, row hints (HK-49) and B3L5's prefill
  src/engine/calcs.js             one pure function per spec calculation id; Bonus 4 to 6's are in calcs-bonus4-6.js, keyed
                                  "<spec_id>.<id>" (B6L5's result is not B3L5's), with their stats for the flags modules
  src/engine/blocking.js          required fields, row tables, number ranges, custom completeness rules (P14)
  src/engine/records.js           save, link, entry codes, row history, timestamps (A1, A3, A4, L3, L10)
  src/engine/versions.js          versioned records (A2), pinning (L9), change log after freeze (L12), reissue (L17), the
                                  baseline freeze of Mission 7 (L33, L34)
  src/engine/missions.js          the mission state machine, the write guard, submit and resubmit, the Anchor lock and the freeze (P1 to P14, L5, L11, L15, R1 to R7)
  src/engine/complete.js          what stops a submission: record completeness and each mission's requirements (P4, P8, P10, P11, P14, L4)
  src/engine/derived.js           values worked out from the records: confirmed scans, the bottleneck's incidents, the test result
  src/engine/standby.js           standby weeks and Mission 4's practice window (S1 to S9)
  src/engine/coach.js             coach confirmation records (K1 to K11), the queue, the review data (K10, F9, F11), patterns (K9)
  src/engine/scorecard.js         the scorecard: Checkpoint 1, scored by the coach alone (S1 to S10, the stage limit, HK-55; no
                                  Checkpoints 2 and 3 since HK-65)
  src/engine/day1.js              Day 1 carry-in from the flagship worksheets' JSON files, and P2's four items
  src/engine/checkin.js           the weekly check-in and its coach alert (HK-1; switched off since 9 December 2026)
  src/engine/access.js            who may read or write what (V1 to V13)
  src/engine/privacy.js           the notice, self-export, erasure and retention (HK-40 to HK-43; since HK-66 only the
                                  admin's erasure is on, and a note shows on the Hackathon's sign-in page)
  src/engine/pilot.js             the admin's pilot measures (counts only)
  src/engine/refusals.js          where the app stopped someone, as content-free facts (HK-54)
  src/notify/                     the emails (HK-5): outbox.js (rows, sending, retries, the cap), notices.js (which
                                  notice when, the daily reminders and digests), resend.js and log.js (the mailers)
  src/functions/{owner,coach,admin,shared}.js   the functions the screens call
  src/backend.js                  createHackathonBackend({ store, clock }) with the same one-door shape as Diamond
  src/seed/demo-cohort.js         a demo cohort built through real calls
  test/                           tests named by rule ID
apps/api                          adds /api/hk/call/:fn and /api/hk/jobs/daily
apps/web/src/hackathon/           the Hackathon shell and screens
```

## Store

Reuse `MemoryStore` (tests, demo) and `PgStore` (Vercel and Supabase, one JSON table). Both currently check a fixed `TABLES` list from `@diamond/core`. Make the table list a constructor option that defaults to Diamond's `TABLES`, with no other change; the Hackathon constructs them with `[...TABLES, ...HK_TABLES]`. No database migration is needed: every table lives in `diamond.rows` under its own `tbl` value.

Hackathon tables (all prefixed `hk_`, all add-only: no delete anywhere):

| Table | One row per | Key fields |
| --- | --- | --- |
| hk_people | person in the Hackathon | userId, role (owner, coach, admin), ownerId |
| hk_cohorts | cohort | name, startDate, calendar [{mission, from, to}], liveCallDay, status |
| hk_owners | enrolled owner | userId, cohortId, coachId, business, city, status, enrolledAt |
| hk_missions | owner × mission | ownerId, missionId, state, openedAt, submissionCount, standbyUsedAt, standbyUntil, resubmissionDueAt |
| hk_records | owner × record × instance | ownerId, cohortId, missionId, recordId ("M1-A"), instance (slot, scan or order number, or null), context ("hackathon"), data, rows {table: [{rowId, code?, data, history[]}]}, flagsOpen [{field, key, message}], status, versionNo, createdAt, updatedAt, lockedAt |
| hk_versions | saved version of a versioned record | recordId, ownerId, versionNo, data, reason, createdAt, pinnedBy (testId) |
| hk_submissions | submission | ownerId, missionId, submissionNo (1 or 2), ownerNoteToCoach, submittedAt, recordRefs [{recordId, version}] |
| hk_coach_records | coach confirmation | submissionId, missionId, recordCode ("M1-F"), checks {name: pass, fix or flag}, status, coachFeedback, resubmissionCount, lockVerified, confirmedAt, minutes |
| hk_scorecards | owner × checkpoint | ownerId, stage (checkpoint_1; cards for checkpoint_2 and 3 saved before HK-65 stay, unread), status (Draft, Agreed), rows [6] {code, parameter, agreed_score, coach_reason}, coachId, history. Cards from before HK-55 keep the owner's fields and the baseline stage, unread |
| hk_checkins | owner × week | ownerId, weekStart, firesThisWeek, overridesThisWeek, slotDaysKept, needFromCoach |
| hk_standby | standby request | ownerId, missionId, note, requestedAt, until |
| hk_awards | award decision | ownerId, award, eligibleAt, issuedAt, issuedBy |
| hk_day1 | Day 1 carry-in | ownerId, worksheetId (D1V1, D1V3, D1V4, D1V5, D2V1), data, source (import or typed), importedAt |
| hk_audit, hk_view_log | audit or view row (HK-36) | userId, role, action or what, detail, ownerId, at |
| hk_privacy | notice acknowledgement (HK-40) | userId, version, at |
| hk_erasure | erasure request (HK-42, HK-43) | ownerId, source, status, requestedAt, dueBy, eraseAt, erasedAt, counts |
| hk_refusals | refused call, per person, kind and IST day (HK-54) | userId, role, ownerId, fn, code, rules, recordId, missionId, instance, stage, fields, gaps [{rule, recordId, instance, field}], key, day, count, at, lastAt |
| hk_outbox | email (HK-5) | to, userId, ownerId, aboutOwners, kind, key, subject, body, status (queued, sent, failed, held), attempts, lastError, createdAt, sentAt, sentOn, providerId |

Reuse Diamond's `users` and `credentials` tables (one account across programmes). Since Phase 6 the Hackathon's audit and view rows go to its own `hk_audit` and `hk_view_log` (HK-36).

## Identity and sign-in

One account per person across programmes. Keep `users` as the login table, and Diamond's password sign-in, sessions and sign-in links exactly as they are. A Hackathon role lives in `hk_people`. A person can be a Hackathon owner and, later, a Diamond member with the same email.

- `/api/auth/login` is unchanged. After sign-in the web app calls Diamond `me` and Hackathon `me` together and shows the programme(s) the person has; a switcher appears only for people in both.
- Hackathon Admin needs "enrol owner", "add coach" and "make sign-in link". Reuse the password and link code from `@diamond/core`. If it is buried in Diamond functions, move it to a shared module first, behaviour unchanged, Diamond tests green.
- Entry from the Community (D5-5): for now a plain link to the app. Later, a signed link once the client names their platform.

## One door

`createHackathonBackend({ store, clock })` exposes `call(fn, userId, args)` and returns `{ ok, data }` or `{ ok: false, code, error }`, exactly like Diamond. Each function declares the roles that may call it; every read of another person's records goes through `access.reach()`, which writes the view log. Refusal codes are the same: `auth`, `role`, `assign`, `input`, `rule`, `rate`, `bug`.

## Records and the worksheet engine

1. `import-spec.mjs` merges three sources per Mission record: the crosswalk (the app fields and their meaning), the worksheet spec (labels, rule text, kinds, choices, flags, calculations) and Deliverable 3 or 4 for new records. From Mission 5 on, the client's field dictionary and coach records name the records and fields instead (HK-57, HK-62, HK-71): Mission 5's crosswalk (`spec/hackathon/derived/M5/crosswalk_M5.json`) ties his fields to the Bonus 3 worksheets, and Missions 6 to 9 get theirs in each mission's session. What HK-69 takes out is dropped from one list in the script, and the import report lists it. It writes generated config with a hash of the inputs.
2. The record form on screen is generated from that config, like Diamond's `ITEM_TYPES`: a new field appears in the form, the detail view and the coach review with no screen change.
3. Fields marked `DIAMOND_ONLY` in the crosswalk are stored empty and hidden (V6). `DROPPED` fields are not imported.
4. Row tables keep a stable `rowId` per row, never reuse it, and keep the earlier text of an edited row in `history` (L10).
5. Codes: Pain Scan entries `S1-01`, contradictions `C1`, structural issues `SI1`, events `O1-E1`, failure groups `G1`, runs `R1`. A split or a restore keeps the original and takes the next code (L3).
6. Links, not copies (A4, DEC-6): Mission 3 and 4 records link to earlier records by id; Mission 1 facts may be typed twice.

## Flags

- Shared flags from the spec's `shared_flags`: `verdict_word` and `money_figure` regexes, and `private_name`, which matches the names in M1-C `name_private` (whole words, case ignored, entries and each word of 3 letters or more; F8).
- A field is scanned only if `scan_for_flags` is true. `skip_verdict` fields (M1-A original_complaint, M1-D2 verbatim_text) skip the verdict flag but keep money and names (F3).
- Custom flags: port each worksheet's `custom_logic_source` JavaScript into a pure function in `engine/flags-custom/<SPEC_ID>.js`. Keep the client's messages word for word.
- Hints (Bonus 3, HK-49): what a worksheet's code shows beside a row or a field from several answers at once. A module's `hints(values, def)` returns them in the flags' shape, and `scan` adds them. They warn like flags.
- A custom flag gets the text and the worksheet's values, for the few that compare it with another answer (B6L2's quick No, B6_D3V3's three numbers). A worksheet module's `optional(values)` may name tables or fields an answer makes optional.
- The twenty Bonus 3 to 6 worksheets come from `spec/hackathon/derived/` and carry `derived: true`; Bonus 4 to 6 also carry their guidance text (`info_blocks`, never fields). Worksheets are keyed by `spec_id`, so `B3_D2V4` (exported as D2V4) never meets the flagship `D2V4`.
- Flags run as the owner types (the web debounces) and again on save. They never block (F1). Open flags are saved with each version and shown to the coach as hints (F5).

## Missions

`engine/missions.js` owns the six states and every guard. Nothing else writes `hk_missions.state`. Guards cite rule IDs in their refusal messages, for example `rule: P3 Mission 2 opens when your coach confirms Mission 1.`

## API

`apps/api/src/app.js` gains `POST /api/hk/call/:fn` (same `auth.resolve`, same `withBackend` transaction, Hackathon backend) and `GET /api/hk/jobs/daily` (same CRON secret): close check-in weeks, expire resubmission windows, end standby weeks, raise coach alerts. Add the second schedule to `vercel.json`.

## Web

`apps/web/src/hackathon/` holds the Hackathon shell, routes under `#/hk/...` and screens (`HkApp.jsx` the shell, `Owner.jsx`, `Record.jsx` the record editor generated from the definition the server sends with each record, `Scorecard.jsx`, `Coach.jsx`, `Admin.jsx`, and `parts.jsx` with the Rod). The shell is loaded only for Hackathon people, so Diamond's bundle does not grow. Reuse the shared components and `styles/app.css` tokens; add a Hackathon accent: navy `#16223c` text, indigo `#5457e7` actions, coral `#f28c72` flags (from the client's worksheet kit). The signature element is **the Rod**: a vertical line with nine stations in three month groups and the checkpoints as rings.

## Tests

- `packages/hackathon/test/` runs with `node --test`. Name tests by rule ID: `test('L5 Anchor lock needs the coach four-question test passed', …)`.
- `scripts/hackathon/rule-matrix.mjs` writes `docs/hackathon/RULE-MATRIX.md`: every rule ID from `app_rules_M1-M4.json`, the client's `app_rules_M5-M9.json` and the Mission 5 draft's DR1 to DR4, its enforcement, and the test(s) that cite it. Every `block` rule needs at least one test; `show` and `view` rules need a screen test or a note. A rule for missions not yet in the app reads "not built yet", and one the client took out "not built (client decision)".
- Add the Hackathon tests to the Postgres run (`npm run test:pg`).
- `scripts/hackathon/walk.mjs` walks every Hackathon route (and Diamond's) in Chrome at 390 px and 1280 px and runs the scripted flows. Playwright is not a dependency: point `PLAYWRIGHT` at an installed copy (see the script's header).
