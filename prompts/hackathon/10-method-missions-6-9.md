# Phase 9: how each of Missions 6 to 9 is built from the client's files

Every mission session (`10a` to `10d`) follows these steps. The mission's own prompt adds what is particular to it. Needs Phases 8, 8a and 8b (`09`, `09a`, `09b`) on `main`.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main` (HK-39).

## Read first, every time

- `docs/hackathon/MISSIONS-6-9-READINESS.md`: the record map row for this mission.
- `spec/hackathon/source/mission_records_field_dictionary_M5-M9.json`: his records and fields for this mission. This is the record spec.
- `spec/hackathon/derived/coach_confirmation_records_M5-M9.json`: his coach record for this mission (rebuilt from his script; see `derived/README.md`). Never run anything in `spec/hackathon/source/client-scripts/`.
- `spec/hackathon/source/app_rules_M5-M9.json`: his rules for this mission, plus the shared ones (V14 to V20, R8 to R10, S10 to S14, F12 to F17, A8 to A15, U5 to U7, P27).
- `spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json`: the worksheets that feed this mission.
- `spec/hackathon/source/mission_worksheet_crosswalk_M1-M4.json`: the shape of a crosswalk and its status words.
- `DECISIONS.md`: HK-57 to HK-71. HK-69 lists what the Hackathon leaves out of his files.

## Step 1: map his fields to the worksheets

He had no Bonus worksheets, so he made no crosswalk (his gap G-k). Make it, in `spec/hackathon/derived/M<n>/`:

1. **`crosswalk_M<n>.json`,** in the shape of his Missions 1 to 4 crosswalk. For every field of his records in this mission:
   - the worksheet field it maps to (spec ID and field name), or none;
   - one of his status words: MATCH, RENAMED, TYPE_DIFF, CHOICES_DIFF, GRANULARITY_DIFF, WS_CALC, APP_DERIVED, GAP, NEW_RECORD or DROPPED.
2. **His dictionary wins** for what the app stores (it is Source). Where the worksheet differs (other choices, another type, a field he lacks), keep his field and note the difference. Leave out what HK-69 drops.
3. **`README.md`:** every difference and which way you went, and any rule the build needs that he does not state. Add those rules as the next `HK-n` in `DECISIONS.md`, with status Default. Keep them few.
4. **`check_crosswalk_M<n>.py`.** It checks that:
   - every field of his records is mapped or marked;
   - every worksheet target exists;
   - no HK-69 item is mapped;
   - every field in his `money_fields` is private.

   Run it and fix what it finds.

## Step 2: build

As Mission 5 was built (`08a-mission-5.md`), from his records (imported in `09b`) and the crosswalk:

1. **Import:** the crosswalk joins the import (`import-spec.mjs`, hashed), with no missing targets.
2. **Programme:** the mission's records, row codes and limits in `config/programme.js`, and its opening rule in `OPENS`.
3. **Records and links:** links, not copies (A11). His `_ref` and `linked_` fields are links to the records they name.
4. **Locks and versions** for the mission (A9 and his L-rules), with the typed declarations of DEC-3 and no signatures (his signature fields are dropped).
5. **Calculations:** his `auto` fields, from Phase 8a's calculations where a worksheet has one, recalculated from the stored rows and read-only (A10).
6. **Flags:**
   - his field `flag_rule`s, his `flag_words` lines and the worksheets' custom flags;
   - his coach-only prompts (F14).

   All of them warn and never block, except the four completeness values in F13.
7. **Privacy:** his `private_money` fields are private to the owner and the coach (V14), and group patterns show counts only (V16).
8. **Coach record:** his checks for this mission, without those HK-69 drops, in the review screen with their evidence fields and hints. Confirmed opens the next mission.
9. **Submission:** his `submit_requires` (the P-rule) lists every gap with its rule ID (P27).
10. **Standby,** where his S10 offers it.
11. **Screens:** the generic record editor, plus the views the mission's prompt names, in Steady (`docs/design/STEADY.md`). The Rod's station for the mission opens.
12. **Demo cohort:** one owner mid-mission and one at the mission Confirmed.

## Tests (named by his rule IDs and check names)

- Every blocking rule of the mission.
- Its system rules.
- Every coach check shows its evidence fields.
- A whole journey from the previous mission's Confirmed to this mission's Confirmed, through the one door, on both stores.
- Earlier missions and Diamond stay green.

## Done when

- `RULE-MATRIX.md` shows none of the mission's rules missing.
- A demo owner completes the mission in the browser.
- The walk passes and `PROGRESS.md` is updated.

Commit: `hackathon: Mission <n> (Phase 9)` plus the rule IDs.
