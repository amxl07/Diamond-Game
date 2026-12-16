# Derived specs (not the client's files)

Files here are read from the client's own files by a script. They stand in until the client sends his own version. When he does, replace the derived file with his, run `npm run hk:import`, and review the diff.

## `bonus3_worksheet_spec.derived.json`

The five Bonus 3 worksheets in `spec/hackathon/source/bonus3/`, in the same shape as the worksheets in `freedom_sequence_worksheet_spec.json` (Deliverable 1).

**How it was made.** `tools/build_bonus3.py` reads each worksheet's own `FIELDS` data and its own JavaScript (everything after the shared worksheet engine).

- **Fields:** kind, data type, required, private, read only, rule text, choices, number ranges, row limits and columns.
- **Flags:** the flags that run on each field.
- **Blocking rules:** required fields, row tables, number ranges, and the worksheet's own blocking messages.
- **Custom flags:** keys, messages and the fields they attach to.
- **Code:** `custom_logic_source`, the worksheet's own JavaScript.

**How it was checked.** The same reader was run on six worksheets the client already specified: D2V4, B2L2, B2L3, B2L5, B2_D2V3 and D1V3. It reproduced his Deliverable 1 entries field for field. The only differences were prose that the HTML does not hold:

- the wording of row ID columns ("R{n}, in row order");
- his names for calculations (`bottleneck_count` where the code says `bottleneck`);
- blocking messages the code builds while it runs.

**What was written by hand.** For B3L1 and B3L5, the calculation entries (`holdrole`, `result`, `official_timestamp`) were written from the code, and so was the wording of the row ID columns. Custom flag `categories` are left empty: they are the client's own labels, and the engine does not use them.

**Mission scope is a proposal.** It comes from the Master Worksheet List and is not confirmed by the client.

To rebuild after the client revises a Bonus 3 worksheet:

```
python3 spec/hackathon/derived/tools/build_bonus3.py
npm run hk:import
```

## `bonus4_6_worksheet_spec.derived.json`

The fifteen Bonus 4, 5 and 6 worksheets in `spec/hackathon/source/bonus4/` to `bonus6/`, read the same way by `tools/build_bonus4_6.py`. B4_D3V1, B5_D3V2 and B6_D3V3 export as D3V1 to D3V3 and stay apart from the flagship ones by `spec_id` (HK-61).

**Written by hand in Phase 8a (15 December 2026),** from each worksheet's own code, as for Bonus 3: the formula, inputs, outputs and guards of its fourteen calculations (the reader had guessed some outputs, such as the same seven for `hidden` and `audit`; a row's calculated column is written `table[].column`), the two dates the code stamps when a box is ticked (B4L1 `paper_date`, B6_D3V3 `locked_on`), and the wording of the row ID columns and calculated columns.

**Reader fixes in Phase 8a:**

- Custom flags defined as `var XF0={...}` and merged by `window.XFLAG=Object.assign({},XF0,{...})`, or given by a helper call such as `dup("perf")`, were missed, so B4_D3V1's date guess and eight B6_D3V3 flags would never have run. They are read now; Bonus 3 rebuilds unchanged.
- Each guidance block (`info_blocks`) says which field it follows (`after`; null for the top of its section), so a screen can show it where it sits.
- The scripts find their own folder with `os.path` and hash the HTML with LF line endings, as git stores it, so they give the same file on Windows.

**How it was checked.** The engine's calculations, and its blocking checks, were run against the worksheets' own HTML and code in Chrome on the same values: the test fixtures and 136 variations that reach every branch. Every calculated output was the same. The only blocking difference is by design: where a worksheet says "press Freeze my baseline", the app names what still stops the freeze (HK-49).

## `M6/crosswalk_M6.json` (Phase 9, HK-76)

Mission 6's crosswalk, in the shape of his Missions 1 to 4 crosswalk, with his status words: his Mission 6 fields against the Bonus 4 worksheets B4L1, B4_D3V1 and B4L3. `M6/README.md` lists every difference and which way it went; `M6/check_crosswalk_M6.py` checks the file against his. Missions 7 to 9 add theirs in their sessions.

## `M7/crosswalk_M7.json` (Phase 9, HK-77)

Mission 7's crosswalk, in the same shape: his Mission 7 fields against B4L4 and B4L5. `percent` marks a private figure that is a percentage, not rupees. `M7/README.md` lists every difference; `M7/check_crosswalk_M7.py` checks the file against his.

## `M8/crosswalk_M8.json` (Phase 9, HK-78)

Mission 8's crosswalk, in the same shape: his Mission 8 fields against the five Bonus 5 worksheets, with the app's own fields beside his in `app_fields`. `M8/README.md` lists every difference; `M8/check_crosswalk_M8.py` checks the file against his.

## `M5/crosswalk_M5.json` (HK-71, HK-75)

Mission 5's crosswalk, written by hand on 16 December 2026: not the client's file. His field dictionary names Mission 5's fields; this file says which Bonus 3 worksheet field each one is (`fields`), so it takes the worksheet's words, checks and flags. `labels` gives words to his fields no worksheet holds (the card ID, the limit forms, the person, the five points). `app_fields` lists the app's own read-only fields beside his, each with the rule that needs it (L21, L22, L24, S10, S12, A10). The import hashes it with the client's files and fails if a target does not resolve. When the client sends his own Mission 5 crosswalk, his replaces this file.

## Coach records for Missions 5 to 9 (removed)

On 14 December 2026 the client sent only the script that writes his coach records. `tools/extract_coach_records_m5_m9.py` rebuilt the file from it without running it: it reads the script's syntax tree and evaluates only literals, `dict(...)` calls and his `C(...)` helper. The same day his own `coach_confirmation_records_M5-M9.json` arrived and was the same byte for byte, so the rebuilt copy was removed. His file is in `spec/hackathon/source/`. The tool is kept in case he sends a script without its output again.
