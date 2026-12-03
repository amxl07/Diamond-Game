# Phase 1: the worksheet engine

**Goal:** given a record definition and an owner's values, the engine can say what is missing (blocking), what to warn about (flags) and what the calculated fields are, exactly as the client's worksheets do. Pure functions, no store yet.

## Read

- `ARCHITECTURE.md`: "Records and the worksheet engine", "Flags".
- In `freedom_sequence_worksheet_spec.json`: `behaviour`, `shared_flags`, `privacy`, and for each of the 10 Mission 1 to 4 worksheets (B1L1, B1L2, B1L3, B1L4, B1_D2V2, B2L1, B2L2, B2L3, B2_D2V3, B2L5) its `fields`, `calculations`, `custom_flags`, `blocking_rules` and `custom_logic_source`.
- `app_rules_M1-M4.json` rules F1 to F11, P14, A5, A6; crosswalk gaps G14 and G15.

## Build

1. **`engine/fields.js`.** Validate and normalise each field kind: short and long text, select, multi-select, checkbox, yes/no (map the worksheets' Yes/No and Yes/Not yet to booleans as the crosswalk's TYPE_DIFF notes say, remembering that "No" is the passing answer for the six Anchor mistake fields and `touches_costs_or_margins`, G15), integer and number with ranges, date (a real date, or "not proven" only where DEF-3 allows), row tables with min and max rows and required columns (an `aux` id column does not count as row data), link and link-list fields.
2. **`engine/blocking.js`.** `check(recordDef, values) -> { ok, missing: [{ field, message }] }` covering required fields, row minimums, required columns, number ranges and the worksheet's custom completeness messages. Use the client's wording.
3. **`engine/flags.js` and `engine/flags-custom/`.** Every field and every row-table column already lists the flags that apply to it in its `flags` array (shared keys such as `verdict_word`, and `custom:<key>`). Drive scanning from that list rather than re-deriving it; row tables give their limits in `row_limits`. Shared flags: `verdict_word` and `money_figure` from the spec's regexes; `private_name` matching the owner's private names (F8: whole entries and each word of 3 or more letters, whole words, case ignored, short entries ignored). Scan only `scan_for_flags` fields; skip `verdict_word` on `skip_verdict` fields (F3). Port each worksheet's custom flags from `custom_logic_source` into a pure function per worksheet, keeping messages word for word. `scan(recordDef, values, { privateNames }) -> [{ field, key, message }]`. Flags never block (F1).
4. **`engine/calcs.js`.** One pure function per calculation id in the Mission 1 to 4 worksheets, for example the test result (DEC-2: rescues escalated by the stated condition are not rescues; result Held, Did not hold, or Too few runs to say), the Anchor lock readiness, distinct people counts, chain completeness, the M2-A contradiction test result (same subject and not both true gives "Contradiction"), minimum_met for the bottleneck (two or more incidents). Calculated fields are never typed by the owner.
5. **Language.** Text in any language is accepted (V12); flags run on the English word lists only.

## Tests

- For each of the 10 worksheets: a passing fixture, and one failing fixture per blocking rule, using values that resemble the client's illustrative examples.
- Flags: a verdict word in `what_happened` is flagged; "lazy" in M1-D2 `verbatim_text` is not (F3); "₹ 2 lakh" and "15 lakhs" are flagged (F7); a private name "Suresh" in a fire is flagged but "Sur" is ignored (F8); a flagged record still passes blocking (F1).
- Calculations: DEC-2 with 3 clean runs gives Held; one rescue gives Did not hold; one rescue escalated by condition does not count; 2 clean runs gives Too few runs to say.

## Done when

All the above pass, named with rule IDs where one applies; Diamond tests green; the rule matrix shows F1, F2, F3, F7, F8, P14, A5, A6 covered.

Commit: `hackathon: worksheet engine (Phase 1) F1 F2 F3 F7 F8 P14 A5 A6`.
