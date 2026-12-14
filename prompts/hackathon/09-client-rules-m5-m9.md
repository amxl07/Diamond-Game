# Phase 8: the client's rules for Missions 5 to 9

**Goal:** the client's `app_rules_M5-M9.json` becomes the Source for every Mission 5 to 9 rule. Mission 5 takes his rule IDs and his few differences. Missions 6 to 9 appear in the rule matrix as "not built yet". His answers of 12 December are applied: no Checkpoints 2 and 3, and a sign-in note in place of the privacy set.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main` (HK-39).

## Read first

- `docs/hackathon/MISSIONS-6-9-READINESS.md`: what arrived, the record map and the Mission 5 differences.
- `spec/hackathon/source/app_rules_M5-M9.json`: his rules. It is Source: never edit it.
- `spec/hackathon/drafts/M5/app_rules_M5.draft.json`: the draft Mission 5 was built from.
- `DECISIONS.md`: HK-57 to HK-71. HK-59, HK-60 and HK-65 to HK-67 are the client's answers of 12 December 2026.

His field dictionary and coach records (14 December) are imported later, in `09b`. This session is about his rules only.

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
5. **Checkpoints 2 and 3 removed (HK-65).**
   - Take `checkpoint_2` and `checkpoint_3` out of `SCORECARD_STAGES`, and the `checkpoint` fields out of M6 and M9 in `config/programme.js`.
   - Take them out of the scorecard engine, the coach's screens, the Rod and the demo cohort. Checkpoint 1 stays exactly as it is (HK-55).
   - If any stored scorecard rows exist for those stages, leave them in the table (nothing is deleted) and hide them.
   - Tests: Checkpoint 1 still works; a Checkpoint 2 or 3 entry is refused as unknown.
6. **Privacy in the Hackathon (HK-66).**
   - Show the note from HK-66 under the Hackathon sign-in form only, not Diamond's. `{support}` is `HK_SUPPORT_EMAIL`; while that is not set, the last sentence says "ask your coach" instead.
   - Switch off for the Hackathon: the first-sign-in notice gate (HK-40), the owner's "Download my data" (HK-41), the owner's "Ask to erase my data" (HK-42) and the retention list (HK-43). Keep their code behind the settings so they can come back.
   - The admin's erasure stays, with its 48-hour email when mail is set up. It clears the test people before the first cohort (HK-39).
   - Change the setting cells of HK-40 to HK-43 (and HK-66 if you add a setting) in `DECISIONS.md` and the values in `config/settings.js` in the same commit, so the settings test stays green.
   - Tests: a new owner reaches Home with no notice; the owner's export and erase functions refuse with `rule`; the admin's erasure still works.
7. **Not built, by the client's decision.** In `RULE-MATRIX.md` mark these "not built (client decision)", not "missing": L25 and V15 (the sealed figure, HK-59), L51 and L52 (Checkpoints 2 and 3, HK-65), the scorecard parts of P19 and P26, the sealed-figure part of P19, and the Diamond line (U5, HK-67).
8. **Docs.** Update `MISSIONS-5-9.md` (point to the readiness file), `RULE-MATRIX.md` and `PROGRESS.md`.

## Done when

- `npm test` and `npm run test:pg` are green.
- Mission 5 behaves as before, except L20 and the new warnings.
- No Checkpoint 2 or 3 anywhere; Checkpoint 1 unchanged.
- A new owner signs in and sees the sign-in note, and no notice gate.
- No old Mission 5 rule ID is left with another meaning.
- The rule matrix lists Missions 6 to 9 as "not built yet".

Commit: `hackathon: the client's rules for Missions 5 to 9; Mission 5 takes his IDs (HK-58) and L20; Checkpoints 2 and 3 removed (HK-65); sign-in note (HK-66)`.
