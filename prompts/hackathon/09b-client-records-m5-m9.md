# Phase 8b: his field dictionary and coach records for Missions 5 to 9

**Goal:**
- His field dictionary and his coach records become the Source for every Mission 5 to 9 record and coach record.
- Mission 5 is brought into line with them (HK-71).
- Missions 6 to 9 stay locked until their own sessions build them.

This needs Phases 8 (`09`) and 8a (`09a`) on `main`.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main` (HK-39).

## Read first

- `docs/hackathon/MISSIONS-6-9-READINESS.md`: the update of 14 December.
- `spec/hackathon/source/mission_records_field_dictionary_M5-M9.json`: his records and fields (43 records, 463 fields), the records without field lists, and his gaps G-a to G-l. It is Source: never edit it.
- `spec/hackathon/derived/coach_confirmation_records_M5-M9.json` and `spec/hackathon/derived/README.md`: his coach records, rebuilt from his script without running it.
  - **Never run anything in `spec/hackathon/source/client-scripts/`.**
  - If `spec/hackathon/source/coach_confirmation_records_M5-M9.json` exists by now, it is his own file. Import that one instead, list any difference from the rebuilt copy, and delete the rebuilt copy.
- `spec/hackathon/drafts/M5/` and `docs/hackathon/MISSION-5-READINESS.md`: what Mission 5 is built from now.
- How `scripts/hackathon/import-spec.mjs` imports the Missions 1 to 4 crosswalk and coach records: the shape to follow.
- `DECISIONS.md`: HK-57, HK-62 and HK-68 to HK-71.

## Steps

1. **Import his records.** `import-spec.mjs` reads the field dictionary and the coach records file. Hash both in `SPEC_HASH`.
   - `data_type` gives each field's kind.
   - `required_when` is a condition on another field of the same record ("If yes", "If selected", "If proven", "One of two" and so on). Write each phrase as a condition on the field it names. List any phrase you cannot express in the import report, with what you did instead.
   - Fields with `auto` true are read-only and calculated (A10). Fields with `status: "dropped"` are not imported.
   - `part` makes row tables: M7-A has `row` and `set`; M8-G has `touchpoint`, `overload` and `summary`; M9-D has `header` and `number_row`.
   - `private_money` means private to the owner and the coach (V14). `private_names` uses the staff-name tier. `flag_rule` gives warnings that never block (F12).
   - Keep `mission_file_name` as an alias of the field.
   - **HK-69:** drop what his 12 December answers took out, at import, from one list in the import script that carries the decision ID. Show the list in the import report:
     - M6-B;
     - in M7-F, `expected_npr` becomes a field the owner types, and `unsealed_timestamp` goes;
     - the coach checks `expected_figure_sealed`, and `scorecard_confirmed` in M6-J and M9-N;
     - his rules K12 and K14;
     - the "SCORECARD" entries in the review lists;
     - the notes about Checkpoints 2 and 3.
   - **Coach records.** Each check keeps its outcome ("pass / fix" or "pass / flag"), criterion, evidence fields and hint. Rules K1 to K11 stay unchanged; add K13, K15 and K16. An inactive check (`award_check_reviewed`) is not shown and is not needed to save (K15).
   - **Expect no missing targets:** every evidence field of every kept check must resolve to an imported field.
2. **Mission 5 in line with his files (HK-71).**
   - **List the differences** between his M5-A to M5-H fields and what Mission 5 has now: fields added, removed or renamed; choices changed; required changed. Put them in a table in `MISSION-5-READINESS.md`, under "His files of 14 December".
   - **Change the code to follow his files:** records, fields, row limits and choices. Where one of his fields matches a Bonus 3 worksheet field, keep that link, and record the mapping in `spec/hackathon/derived/M5/crosswalk_M5.json`, his field to the worksheet field.
   - **The coach record:** his 10 M5-I checks replace our 12 in the coach's review screen, each with its evidence fields and hint. Stop importing the draft coach record, and keep its file in `drafts/M5/` as history.
   - **Stored rows:** nothing is deleted. While there are no real users (HK-39), seed the demo cohort and the test owners' Mission 5 again. Older rows keep their fields, but the screens do not show the ones his files dropped.
   - **Rules:** his L20 and the rule IDs from Phase 8 stay as they are.
3. **Missions 6 to 9.** Their records are imported now, but the missions stay locked, and the rule matrix shows them as "not built yet" until their sessions.
4. **Tests:**
   - the import has no missing targets;
   - each HK-69 item is absent;
   - a whole Mission 5 journey, with his fields and his 10 checks, on both stores;
   - every M5-I check shows its evidence fields;
   - Missions 1 to 4 and Diamond stay green.
5. **Docs:** `MISSION-5-READINESS.md`, `RULE-MATRIX.md` and `PROGRESS.md`.

## Done when

- `npm run hk:import` reports no missing targets and lists the HK-69 exclusions.
- `npm test` and `npm run test:pg` are green.
- A demo owner completes Mission 5 on his fields, and a coach confirms it with his 10 checks, in the browser.

Commit: `hackathon: the client's field dictionary and coach records for Missions 5 to 9; Mission 5 in line with them (HK-57, HK-62, HK-69, HK-71)`.
