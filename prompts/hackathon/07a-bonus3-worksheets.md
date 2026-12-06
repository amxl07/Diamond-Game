# Phase 6a: Bonus 3 worksheets in the engine (groundwork for Mission 5)

**Goal:** the five Bonus 3 worksheets run in the Hackathon's worksheet engine, the same way Bonus 1 and 2 do: fields, flags, calculations and blocking rules, all with tests. **No Mission 5 records and no screens here:** they come next, in `08a-mission-5.md`, from the approved draft.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main`; Vercel deploys it. Check the change on the live site (HK-39).

## Read first

- `spec/hackathon/source/bonus3/README.md`: the client's five HTML files. Never edit them.
- `spec/hackathon/derived/README.md` and `bonus3_worksheet_spec.derived.json`: the five worksheets in the Deliverable 1 shape, and how that file was made and checked.
- `docs/hackathon/MISSION-5-READINESS.md`: what Bonus 3 holds. Its questions are answered in `DECISIONS.md` (Mission 5, M5-Q1 to M5-Q12).

## Build

1. **Import.** Extend `scripts/hackathon/import-spec.mjs` so it also reads `spec/hackathon/derived/bonus3_worksheet_spec.derived.json`.
   - Add its worksheets to `WORKSHEETS` with `derived: true`, so every consumer can tell they are not the client's own spec. Add its hash to `SPEC_HASH`.
   - Keep `B3_D2V4` (it exports as D2V4) separate from the flagship `D2V4`: key worksheets by `spec_id`, never by `export_worksheet_id`.
   - Run `npm run hk:import` and check the summary.
2. **Custom flags.** Add `engine/flags-custom/B3L1.js`, `B3L2.js`, `B3L3.js`, `B3_D2V4.js` and `B3L5.js`.
   - Port each worksheet's `custom_logic_source` to pure functions, with the client's messages word for word, as was done for Bonus 1 and 2.
   - Include each worksheet's row hints and its `EXTRA` blocking checks:
     - B3L1: exactly three chosen; a seat and the stranger test for each; a reason for a high-stakes choice.
     - B3L2: each step once; a measurable form for each limit.
     - B3L3: who answers today, when the answer is Yes.
     - B3_D2V4: a measurable form; empty chair Yes; name crossed out Yes.
     - B3L5: the override log matches the answer; Official needs "Seat decided without me" and the declaration; Adjusted needs what changed.
3. **Calculations** in `engine/calcs.js`:
   - B3L1 `holdrole`: the People Role Map.
   - B3L5 `result`: the counts, the reasons, the most common reason and the seat result.
   - B3L5 `official_timestamp`: from the server clock, as an IST date, and never typed.
   - The app always recalculates, so drop the worksheets' "press Calculate again" checks, as before.
4. **Row IDs.** B3L1 decisions are D{n}; B3L5 overrides are O{n} and observed decisions D{n}, in row order.
5. **Prefill** (B3L5): the override definition and 7 days, as the worksheet does. The definition may be added to but not weakened: keep its custom flag.

## Tests (named by worksheet ID, like the Bonus 1 and 2 tests)

- `P14 (each worksheet) …` for B3L1, B3L2, B3L3, B3_D2V4 and B3L5:
  - passes when complete;
  - blocks on each empty required field;
  - row minimums and maximums (B3L1 needs exactly 10 decisions);
  - number ranges (B3L5 test length 7 to 10).
- Every custom flag, against its message in the spec.
- B3L1 role: all four combinations.
- B3L5 result:
  - fewer than 3 decisions gives "Too few decisions to say";
  - 3 or more with one decided without the owner gives "Seat decided without me";
  - an escalation by the stated condition is not an override;
  - overrides are counted only when the owner said Yes;
  - ties in the most common reason are joined with "and".
- The money flag fires on a rupee figure in a limit. The engine keeps the worksheet's own behaviour; only the Mission 5 records skip it (M5-Q4, F13, in `08a`).

## Done when

The five worksheets import, every test above passes, and Diamond and the Hackathon are green on both stores. `RULE-MATRIX.md` and `PROGRESS.md` are updated. List anything in the derived spec that looked wrong.

Commit: `hackathon: Bonus 3 worksheets in the engine (Phase 6a)`.
