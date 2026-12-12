# Phase 8a: the Bonus 4, 5 and 6 worksheets

**Goal:** the fifteen new worksheets run in the Hackathon's worksheet engine, as Bonus 1 to 3 do: fields, guidance blocks, flags, calculations and blocking rules, with tests. No mission records here; they come with each mission (`10a` to `10d`). Needs Phase 8 on `main`.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main` (HK-39).

## Read first

- `spec/hackathon/source/bonus4/`, `bonus5/` and `bonus6/` and their READMEs. These are the client's files: never edit them.
- `spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json`, and the script that builds it (`spec/hackathon/derived/tools/build_bonus4_6.py`).
- `07a-bonus3-worksheets.md`: how Bonus 3 went in. Do the same here.
- `MISSIONS-6-9-READINESS.md`: which mission record each worksheet feeds. `DECISIONS.md`: HK-61.

## Steps

1. **Formulas first.** The derived spec leaves `formula`, `inputs` and `guards` empty for its 14 calculations:
   - `revgap` (B4_D3V1);
   - `hidden` and `audit` (B4L3);
   - `leaks` (B4L4);
   - `npr`, `gap`, `stack` and `freeze` (B4L5);
   - `loops` (B5L1);
   - `log` (B5L3);
   - `cycle` (B5L4);
   - `profile` (B5L5);
   - `logs` (B6L4);
   - `result` (B6L5).
   Read each from its worksheet's own code (`custom_logic_source`, `CALC.<id>`), and write them into `build_bonus4_6.py` as `build_bonus3.py` does for Bonus 3. The converter guessed some outputs (for example `hidden` and `audit` list the same seven), so correct each list from the code. Rebuild the derived spec.
2. **Import.**
   - `npm run hk:import` reads the derived spec beside Bonus 3's.
   - The three Bonus D3 versions keep their own spec IDs (`B4_D3V1`, `B5_D3V2`, `B6_D3V3`) while exporting as D3V1, D3V2 and D3V3 (HK-61).
   - `info_blocks` are guidance text: show them in the worksheet screen where they sit, never as fields.
3. **Calculations** in the engine, each matching its worksheet's code exactly. Test each with the worksheet's own example values.
   - Money is whole paise and never floats.
   - For the NPR (`npr` and `gap`), follow the client's L31: one decimal place, which may be negative. Compute in integers, and use the worksheet's own rounding. If that differs from Diamond's cut-to-hundredths, say so in a new `HK-n` (status Default).
4. **Flags and blocking.** Bring the worksheets' custom flags in, as for Bonus 3 (`flags-custom/B4*.js` and the rest). Flags warn and never block (F12). Blocking rules come from each worksheet's required fields, row limits and messages.
5. **Tests.** For each worksheet: a complete entry passes; each blocking rule refuses with its message; each custom flag fires on its own example and stays quiet on a clean entry; each calculation gives the worksheet's result.
6. **Docs:** `RULE-MATRIX.md` (the worksheet rows) and `PROGRESS.md`.

## Done when

- All fifteen worksheets render in the engine, with their guidance text.
- Their calculations match the worksheets' code, with tests.
- `npm test` and `npm run test:pg` are green, and the Bonus 1 to 3 worksheets are unchanged.

Commit: `hackathon: Bonus 4 to 6 worksheets in the engine (Phase 8a)`.
