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
