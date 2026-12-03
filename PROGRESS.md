# Progress

Last updated 4 December 2026.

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

Branch `hackathon`. The build kit is in `docs/hackathon/`, `prompts/hackathon/` and `spec/hackathon/source/`.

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

### Open

- 27 APP_DERIVED and GAP fields have no client label, for example M2-A `person_ref_a` and M4-E `entry_timestamp`. The screens will need wording for them in Phase 5, and the client should approve it.
- Derived values are worked out on demand but not yet written onto the records the owner sees (Phase 4): M2-A person, seat and scan refs and `test_result`; M2-C entry codes; M3-E strays; M3-F counts; M4-F counts and result.
- **Test start gate (Phase 4).** P10 blocks the Mission 4 submission and the freeze, but saving a test start date or a run is not gated yet. Phase 4's test start pins the workflow (L9) and gates the entries.
  - Once the test has ended, a revised Version B for a Failure Note should not restart it. Today a pinned Version B asks to confirm a restart.
- **The scorecard (Phase 4).** Nothing writes the Checkpoint 1 scorecard yet, so a real Mission 3 submission waits for Phase 4 (HK-23). The tests put one in the store. L14 is Phase 4's.
- **The Scan Plan's other behaviours (Phase 4).** E1 to E9, including the same person in slot and scan (E3), declines and attempts.
- **Admin functions.** Enrol owner, add coach and sign-in link don't exist yet. The tests seed `hk_people` and `hk_owners` directly.
  - Until then a mission row is written at its first change. Enrolment should write Mission 1's row when it exists.
- **A typed declaration in another language** needs the client's approved wording (HK-17).
- **Worksheet warnings on a choice change** reach the coach as F9 prompts now; the owner-side prompt ("which was it?") is for the Phase 5 screens. "A scenario that does not match the log" is not ported yet.
- The worksheets' "press Calculate again" checks are gone for good. The app always recalculates (WS_CALC), so a stored count can't go stale.
- Next: Phase 4, Mission 1 to 4 specifics, Day 1 and the scorecard (`prompts/hackathon/05-phase-4-m1-m4-day1-scorecard.md`).
