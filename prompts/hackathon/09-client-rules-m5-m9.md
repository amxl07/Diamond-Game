# Phase 8: the client's rules for Missions 5 to 9

**Goal:** the client's `app_rules_M5-M9.json` becomes the Source for every Mission 5 to 9 rule. Mission 5 takes his rule IDs and his few differences. Missions 6 to 9 appear in the rule matrix as "not built yet".

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main` (HK-39).

## Read first

- `docs/hackathon/MISSIONS-6-9-READINESS.md`: what arrived, the record map and the Mission 5 differences.
- `spec/hackathon/source/app_rules_M5-M9.json`: his rules. It is Source: never edit it.
- `spec/hackathon/drafts/M5/app_rules_M5.draft.json`: the draft Mission 5 was built from.
- `DECISIONS.md`: HK-57 to HK-65.

## Steps

1. **Import.** `scripts/hackathon/import-spec.mjs` reads `app_rules_M5-M9.json` beside `app_rules_M1-M4.json`.
   - Hash it in `SPEC_HASH`.
   - His rules rank above the Mission 5 draft's.
   - His Missions 6 to 9 rules enter the rule matrix as "not built yet" (by mission), not as failures.
   - His `flag_words`, `money_fields`, `prerequisite_matrix` and `mission_substates` are imported as data for later phases.
2. **IDs (HK-58).** Map each Mission 5 draft rule to his rule with the same meaning, and rename it everywhere:
   - code and `config/`;
   - refusal messages;
   - test names;
   - `RULE-MATRIX.md`;
   - `OPENS` in `config/programme.js` (Mission 6 opens on his P18; add M7 → P20, M8 → P22 and M9 → P24 for later).
   A draft rule with no counterpart becomes DR1, DR2 and so on. Record the whole mapping in a table at the end of `MISSION-5-READINESS.md`. No ID may mean two things anywhere in the repo: search for each old ID when you finish.
3. **Mission 5 differences:**
   - **L20:** a square-bracket placeholder (`[…]`) left in a Seat Card limit refuses the handover start. Placeholders stay allowed while drafting. Test it.
   - **F17:** self-check answers carry no penalty and are shown to the coach beside the evidence. Confirm it holds, and add a test if none exists.
   - **U7:** illustrative cases are labelled "illustrative" in the app's own copy.
   - **His Mission 5 flag words** (`flag_words` for M5-A to M5-G): add any the Bonus 3 flags do not already raise, as warnings that never block. HK-60: figures in limits still do not raise the money flag.
   - **S12:** keep the 7-day default; the draft's 7 to 10 days stays.
4. **Privacy rules V16 to V20, for Missions 5 to 9:**
   - Group patterns show counts only (V16).
   - Nothing posts to the Community (V18).
   - No owner text goes to AI (V19).
   - Coach records hold no private figures in anything the group sees (V20).
   Check each against the existing code and add a test where one is missing.
5. **Docs.** Update `MISSIONS-5-9.md` (point to the readiness file), `RULE-MATRIX.md` and `PROGRESS.md`.

## Done when

- `npm test` and `npm run test:pg` are green.
- Mission 5 behaves as before, except L20 and the new warnings.
- No old Mission 5 rule ID is left with another meaning.
- The rule matrix lists Missions 6 to 9 as "not built yet".

Commit: `hackathon: the client's rules for Missions 5 to 9; Mission 5 takes his IDs (HK-58) and L20`.
