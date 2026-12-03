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

### Open

- 27 APP_DERIVED and GAP fields have no client label, for example M2-A `person_ref_a` and M4-E `entry_timestamp`. The screens will need wording for them in Phase 5, and the client should approve it.
- L4 and L5 are only partly covered. L4: a chain row is checked at save, but "a Structural Issue with an incomplete chain cannot be linked to an Anchor draft" waits for Phase 4. L5: the owner's readiness check exists; the coach's four-question test and the lock function come in Phase 3.
- Derived values not filled in yet (Phase 4): M2-A person, seat and scan refs and `test_result`; M2-C entry codes; M3-E strays; M3-F counts; M4-F counts and result. Hidden from the owner's input already, so nothing typed can stand in for them.
- When a pinned record changes, only that record's pin is cleared. Phase 4's test restart re-pins the set.
- Hackathon admin functions (enrol owner, add coach, sign-in link) don't exist yet. The tests seed `hk_people` and `hk_owners` directly.
- Not ported yet: warnings the worksheets raise when a choice changes, rather than from a flag. Examples are "Memory only", a rescue and an escalation both ticked, and a scenario that doesn't match the log. These are F9's coach prompts (Phases 3 and 4).
- The worksheets' "press Calculate again" checks are gone for good. The app always recalculates (WS_CALC), so a stored count can't go stale.
- Next: Phase 3, missions, submissions and coach records (`prompts/hackathon/04-phase-3-missions-coach.md`).
