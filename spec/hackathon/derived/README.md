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

The fifteen Bonus 4, 5 and 6 worksheets in `spec/hackathon/source/bonus4/` to `bonus6/`, read the same way by `tools/build_bonus4_6.py`. Its calculation formulas are left empty for Phase 8a to write from the worksheets' code.

## `coach_confirmation_records_M5-M9.json`

The client's coach confirmation records for Missions 5 to 9 (M5-I, M6-J, M7-J, M8-H, M9-N). He sent the script that writes this file (`spec/hackathon/source/client-scripts/build_coach_records_m5_m9.py`, 14 December 2026) but not the file.

**How it was made, without running his script.** `tools/extract_coach_records_m5_m9.py` reads the script's syntax tree and evaluates only its literals, its `dict(...)` calls and its `C(...)` helper. Two pieces of his logic are copied into the tool: the `C(...)` helper and the loop that builds each record's `fields`. The tool first checks that both match his code exactly, and stops if they do not. It then makes the same check his script makes: all 281 evidence references point at real fields in his field dictionary or the Deliverable 3 scorecard.

Result: 61 checks (M5-I 10, M6-J 11, M7-J 14, M8-H 13, M9-N 13 with one inactive), rules K1 to K16 and open points D7-1 to D7-3, as his script would write them. The file is his content unchanged. What the Hackathon leaves out (the sealed figure and the Checkpoint 2 and 3 checks) is dropped at import, not here (HK-69).

When he sends his own `coach_confirmation_records_M5-M9.json`, put it in `spec/hackathon/source/`, compare it with this one, and delete this one. To rebuild:

```
python3 -I spec/hackathon/derived/tools/extract_coach_records_m5_m9.py \
  spec/hackathon/source/client-scripts/build_coach_records_m5_m9.py \
  spec/hackathon/source/mission_records_field_dictionary_M5-M9.json \
  spec/hackathon/source/new_record_specs_M1E_scorecard.json \
  spec/hackathon/derived/coach_confirmation_records_M5-M9.json
```
