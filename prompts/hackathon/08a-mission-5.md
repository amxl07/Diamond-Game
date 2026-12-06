# Phase 7 for Mission 5: build from the approved draft

The Mission 5 draft in `spec/hackathon/drafts/M5/` was approved on 5 December 2026, and its twelve open points are decided (`DECISIONS.md`, section Mission 5). Every rule there is Source or Confirmed. This needs Phase 6a (`07a-bonus3-worksheets.md`) merged: the Bonus 3 worksheets must already run in the engine.

Work on `main`: start with `git checkout main && git pull`. When the tests are green, commit and push to `main`; Vercel deploys it. Check the change on the live site (HK-39).

## Read first

- `spec/hackathon/drafts/M5/README.md` and its three JSON files: the records, coach record M5-I and rules. Each open point carries its decision.
- `docs/hackathon/MISSION-5-READINESS.md`.
- `08-phase-7-next-mission.md`: the general steps for a new mission. This prompt fills them in for Mission 5.

If the client's own Mission 5 file has arrived in `spec/hackathon/source/` by now, stop and list the differences for me before building (M5-Q1).

## Build

1. **Import.** Extend `scripts/hackathon/import-spec.mjs` to read the three draft files beside the client's.
   - Append their records, coach record and rules, and add `'M5-I': 'D4'` to `DIRECT`.
   - Use `label_proposed` where a field has no label, and `table_proposed` to place a field in its row table.
   - Hash the drafts in `SPEC_HASH`, and mark their records and rules `approvedDraft: '2026-12-05'`, so a later client file can be told apart and replace them.
   - Run `npm run hk:import`. Expect no missing targets.
2. **Programme.** Add Mission 5 to `config/programme.js`: its records, instances and row codes (A14: D1 to D10, SC1 to SC3, O1, OD1); its links (A9); its row limits (M5-A exactly 10, M5-B one per workflow step).
3. **Records and links** (A9, A10). Implement:
   - Seat Cards link to the three chosen M5-A decisions (L18).
   - M5-B links to the Mission 4 workflow (P18).
   - M5-D picks the holder from the Person Register (M1-C), with "Add a person" inline that saves to M1-C (M5-Q11).
   - M5-E links to the card and shows its limit and escalation.
   - The Day 1 override count comes from D1V3 when it was imported.
4. **The handover test.**
   - P17: the start gate.
   - L19: pin the card pack at the first log row; an edit after that restarts the test after the owner confirms.
   - A13: test length 7 to 10 days.
   - A8: timestamps and back-dating on both logs.
   - L23: rows are never deleted.
   - S10 and S11: the standby week (M5-Q8). Add `'M5'` to `standby.missions` in `config/settings.js` and in the D5-1 row of `DECISIONS.md` together, so the settings test stays green, and add a change-log line.
5. **The result and the card.**
   - A11: the seat result, always calculated.
   - L24: the any-override check.
   - L20: Official needs the result and the typed declaration; the server stamps the time.
   - L21: read-only after Official, with the change log.
   - L22: Adjusted saves a new version; Withdrawn needs a reason.
   - L25: coach-directed reissue.
6. **Flags.** F12: the Bonus 3 custom flags from Phase 6a, on the Mission 5 fields. F13: limit fields skip the money flag (M5-Q4). F14: the coach-only prompts.
7. **Coach record M5-I.** Its 12 checks, with evidence and hints in the review screen (K10). P15: Mission 6 opens on Confirmed.
8. **Submission.** P16 completeness lists every gap with its rule ID.
9. **Screens.**
   - The generic record editor covers most records.
   - Add a handover test view: the pinned card, both logs as they grow, the days left and the result.
   - On the coach's review, show each observed decision beside any override on the same day.
   - The Rod's Mission 5 station opens.
   - The Diamond line (U5) shows nothing until the client gives its wording (M5-Q12).
10. **Demo cohort.** Add an owner in Mission 5 mid-test, and one at Mission 5 Confirmed with an Adjusted card.

## Tests (named by rule ID)

- Every blocking rule: P15, P16, P17, L18, L20, L24, V14.
- The system rules: L19, L21, L22, L23, L25, A8 to A14, S10, S11.
- A whole Mission 5 journey from M4-H Confirmed to M5-I Confirmed, through the one door, on both stores.
- Diamond and Missions 1 to 4 stay green.

## Done when

- Every Mission 5 blocking rule has a test, and `RULE-MATRIX.md` shows none missing.
- A demo owner goes from Mission 4 Confirmed to Mission 5 Confirmed in the browser.
- The walk passes.
- `PROGRESS.md` is updated.

Commit: `hackathon: Mission 5 (Phase 7)` plus the rule IDs.
