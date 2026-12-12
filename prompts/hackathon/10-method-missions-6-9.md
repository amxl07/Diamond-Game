# Phase 9: how each of Missions 6 to 9 is drafted and built

Every mission session (`10a` to `10d`) follows these steps. The mission's own prompt adds what is particular to it. Needs Phases 8 and 8a on `main`.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main` (HK-39).

## Read first, every time

- `docs/hackathon/MISSIONS-6-9-READINESS.md`: the record map row for this mission.
- `spec/hackathon/source/app_rules_M5-M9.json`: his rules for this mission, plus the shared ones (V14 to V20, R8 to R10, S10 to S14, F12 to F17, A8 to A15, U5 to U7, P27).
- `spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json`: the worksheets that feed this mission.
- `spec/hackathon/drafts/M5/`: the shape every draft follows (README, crosswalk, coach record, rules, and `tools/check_m5_drafts.py`).
- `spec/hackathon/source/coach_confirmation_records_M1-M4.json`: the shape of a coach record.
- `spec/hackathon/source/MASTER_WORKSHEET_LIST.md`: the mission's record names.
- `DECISIONS.md`: HK-57 to HK-68.

If the client's own field dictionary or coach record for this mission is in `spec/hackathon/source/` by now, build from his file instead, and list where it differs from the draft below (HK-57).

## Step 1: draft the mission

Write `spec/hackathon/drafts/M<n>/` in the Mission 5 draft's shape:

1. **`mission_worksheet_crosswalk_M<n>.draft.json`.** One record per Master List record (for example M6-A to M6-H, without M6-B: HK-59), each field mapped to its worksheet field: name, type, required, row table, limits.
   - Use the worksheet's own field names, so that his rules' field names (for example `M7-A revenue_earned`) match wherever they can.
   - Use the worksheet's labels, or a `label_proposed` where it has none.
   - Records with no worksheet (the coach record) say so. There are no Checkpoint 2 or 3 records (HK-65).
2. **`coach_confirmation_record_M<n>.draft.json`** (HK-62). This is a stand-in: the client will send his, and it replaces this one. The checks the coach judges, one for each rule that needs judgement, written as the M1 to M4 coach records are: the check, the evidence to look at and a hint. Use the decision words Confirmed and Needs resubmission.
3. **`app_rules_M<n>.draft.json`.** His rules for the mission, copied with his IDs and status Source, Applied or Confirmed. Then any rule the build still needs that he does not state, as DR-numbered rules with status Default. Keep these few.
4. **`README.md`.** Where each record comes from; every open point with the default used; anything that conflicts between his rules, the worksheets and the readiness file, and which way you went.
5. **`tools/check_m<n>_drafts.py`,** adapted from Mission 5's:
   - every field maps to a real worksheet field;
   - every rule ID exists in his file or is DR-numbered;
   - every record in his `prerequisite_matrix` is present, except the sealed figure and the scorecards (HK-59, HK-65);
   - every money field from his `money_fields` is marked private.
   Run it and fix what it finds.

Add each draft open point to `DECISIONS.md` as the next `HK-n`, with status Default.

## Step 2: build

As Mission 5 was built (`08a-mission-5.md`):

1. **Import** the drafts (`import-spec.mjs`, marked `approvedDraft` with today's date and hashed), with no missing targets.
2. **Programme:** the mission's records, row codes and limits in `config/programme.js`; its opening rule in `OPENS`.
3. **Records and links:** links, not copies (A11).
4. **Locks and versions** for the mission (A9, his L-rules), with the typed declarations of DEC-3 and no signatures.
5. **Calculations** from Phase 8a, recalculated from the stored rows and read-only (A10).
6. **Flags:** the worksheets' custom flags, his `flag_words` lines and his coach-only prompts (F14). All warn and never block, except the four completeness values in F13.
7. **Privacy:** his money fields are private to the owner and coach (V14); group patterns show counts only (V16).
8. **Coach record:** its checks with evidence and hints in the review screen. Confirmed opens the next mission.
9. **Submission:** his `submit_requires` (the P-rule) lists every gap with its rule ID (P27).
10. **Standby,** where his S10 offers it.
11. **Screens:** the generic record editor, plus the views the mission's prompt names, in Steady (`docs/design/STEADY.md`). The Rod's station for the mission opens.
12. **Demo cohort:** one owner mid-mission and one at the mission Confirmed.

## Tests (named by his rule IDs)

- Every blocking rule of the mission.
- Its system rules.
- A whole journey from the previous mission's Confirmed to this mission's Confirmed, through the one door, on both stores.
- Earlier missions and Diamond stay green.

## Done when

- `RULE-MATRIX.md` shows none of the mission's rules missing.
- A demo owner completes the mission in the browser.
- The walk passes and `PROGRESS.md` is updated.

Commit: `hackathon: Mission <n> (Phase 9)` plus the rule IDs.
