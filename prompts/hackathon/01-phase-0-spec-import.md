# Phase 0: import the client's spec

**Goal:** the client's five JSON files become generated config the Hackathon engine can read, with a rule matrix that shows which rules are covered. Nothing user-facing yet.

## Read

- `spec/hackathon/source/README.md` and all five JSON files (skim their shape first; `freedom_sequence_worksheet_spec.json` is 440 KB, so read it with a script, not whole).
- `docs/hackathon/ARCHITECTURE.md`: "Packages", "Records and the worksheet engine", "Tests".

## Build

1. **Workspace.** Add `packages/hackathon` as an npm workspace named `@diamond/hackathon` (ESM, no dependencies, `node --test test/*.test.js`). Root scripts: `hk:import`, `hk:matrix`, `hk:test`. Make the root `npm test` run both packages.
2. **Store table list.** Give `MemoryStore` and `PgStore` an optional `tables` argument that defaults to Diamond's `TABLES`. No other change. Export `HK_TABLES` from the Hackathon package (the `hk_` tables in ARCHITECTURE.md).
3. **`scripts/hackathon/import-spec.mjs`.** Read the five files and write `packages/hackathon/src/config/generated/`:
   - `records.js`: the 30 Mission 1 to 4 records from the crosswalk. For each field: app name, label, kind, data type, required, choices, private, scan_for_flags, skip_verdict, rule_text, status. Take display details from the worksheet field each crosswalk field targets (`worksheet_targets`, such as `B1L1:fires.fire_no`). Leave out `DROPPED` fields. Mark `DIAMOND_ONLY` fields `hidden: true`. Apply DEC-1 (six stages: drop "Other step" from choice lists) and DEC-5 (stakes is multi-select).
   - `worksheets.js`: all 25 worksheet specs (the flagship ones are needed for Day 1 carry-in and the later course context).
   - `flags.js`: the shared flags (regex text and flags) and every custom flag's key, categories, messages and `attached_to`, plus the worksheet's `custom_logic_source` as a string for porting.
   - `calcs.js`: each calculation's id, inputs, outputs, formula text, trigger and guards (metadata; the functions are hand-written in Phase 1).
   - `rules.js`: the 82 app rules (id, area, mission, rule, enforcement, status, decision_ref), the mission states, the prerequisite and privacy matrices.
   - `coach-records.js`, `scan-plan.js`, `scorecard.js`: from Deliverables 3 and 4.
   - `spec-hash.js`: a SHA-256 of each source file, so a test can tell when the client's files change.
   The script is deterministic: run it twice and nothing changes. It prints a summary: records, fields, flags, rules, and any crosswalk field whose worksheet target it could not find.
4. **`scripts/hackathon/rule-matrix.mjs`.** Write `docs/hackathon/RULE-MATRIX.md`: one row per rule ID with its enforcement and the test names that contain the ID (scan `packages/hackathon/test/*.test.js`). End with counts: block rules with and without a test.
5. **Settings.** `packages/hackathon/src/config/settings.js` with every setting key in `DECISIONS.md`, its default, its decision ID and status.
6. **Tests.** A snapshot test of the generated config's counts (30 records, 82 rules, 4 coach records, 25 worksheets); a test that the generated files match a fresh import; a test that every setting in `DECISIONS.md` exists in `settings.js`.

## Done when

- `npm run hk:import` is idempotent and reports no missing worksheet targets (or lists each one in `DECISIONS.md` as an HK default).
- `npm test` and `npm run test:pg` are green, Diamond included.
- `docs/hackathon/RULE-MATRIX.md` exists (most rules show no test yet; that is expected).

Commit: `hackathon: import the client spec (Phase 0)`.
