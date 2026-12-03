# Phase 4: Mission 1 to 4 specifics, Day 1 and the scorecard

**Goal:** the special behaviour of each Mission 1 to 4 record works, Day 1 inputs come in from the flagship worksheets, the scorecard handles the baseline and Checkpoint 1, and a demo cohort shows it all.

## Read

- `new_record_specs_M1E_scorecard.json` in full (M1-E behaviours E1 to E9; the scorecard's stages, stage limits S1 to S10, rubric, parameter anchors, evidence targets).
- Crosswalk notes for M1-D1, M1-D2, M2-A to M2-F, M3-A to M3-F, M4-A to M4-G.
- Worksheet specs D1V1, D1V3, D1V4, D1V5, D2V1 (fields, calculations) and the worksheets' JSON export shape (`export_format`: `worksheet_id, title, level, version, exported_at, fields, flags_open`).
- `ACCEPTANCE.md` scenarios A to H.

## Build

1. **Scan Plan (M1-E).** Three slots; `person_ref` must exist in the Person Register (E1); `consent_recorded` only when Agreed (E2); a Pain Scan record S{n} only when slot n is Agreed and recorded, with the same person (E3, L1); a decline stores no reason and reopens the slot as the next attempt (E4, D3-1); warnings for the same person twice, the same link in the chain, and no recording planned (E6 to E8). Show E9's copy.
2. **Mission 1 to 4 record logic** not covered by the generic engine: the contradiction test result and its derived person, seat and scan refs (M2-A); the evidence chain's completeness (M2-C); the Anchor's readiness and lock (M2-F, with Phase 3's L5); event pairs to Failure Groups and strays (M3-E); the Bottleneck Note's status (Named or Not yet clustered), incident count, distinct orders and minimum_met (M3-F); the owner rescue count across orders; Version B linking to the bottleneck and its failure group (M4-A); the test start gate (P10) and pinning (L9); the result and the four counts (M4-F, DEC-2); freeze or failure note (M4-G, L11, L13).
3. **Day 1 carry-in (`hk_day1`).** Accept an upload of the JSON file a flagship worksheet exports (D1V1, D1V3, D1V4, D1V5, D2V1): check `worksheet_id` and `version`, map `fields` to the Day 1 record, keep the file's `flags_open`. Or let the owner type the items. P2 shows on Mission 1 which of the four Day 1 items exist (six parameter scores, reported NPR, fire count, override count) and never blocks.
4. **Scorecard (`engine/scorecard.js`).** Four stages, one per owner each, in order (SC-S3). Six rows P1 to P6, whole scores 0 to 5 (SC-S1, SC-S2). Earlier scores read-only on later cards (SC-S4). Coach-only fields (SC-S5). Totals out of 30, blank until all six rows are set (SC-S6). Stage limits: Checkpoint 1 blocks P2 above 2 and warns for P3 to P6 above baseline (D3-4); a self-score of 3 or more needs an evidence link at checkpoints, pointing to the allowed targets per parameter; baseline is owner-only and read-only once submitted (D3-3). Outcome counts: this week's fires and overrides, with Day 1 shown beside them. Build Checkpoints 2 and 3 limits now too (they are fully specified), even though Missions 6 and 9 come later.
5. **Weekly check-in (HK-1).** `saveCheckin(weekStart, { firesThisWeek, overridesThisWeek, slotDaysKept, needFromCoach })`. Two missed weeks in a row raise a coach alert.
6. **Demo cohort (`seed/demo-cohort.js`).** Built through real calls, like Diamond's seed: one admin, two coaches, six owners at different points: Mission 1 just opened with Day 1 imported; Scan Plan with a decline; Mission 1 submitted and waiting; Mission 2 with the Anchor lock refused pending the coach; Mission 3 at Checkpoint 1; Mission 4 mid-test with a standby week and a back-dated entry. Use invented businesses and label every example illustrative (U3).

## Tests

E1 to E8; the scorecard rules (prefixed `SC-`) and every stage limit; P2; L1; L4; L11; L13; DEC-2; scenarios A to H from `ACCEPTANCE.md` as end-to-end tests through the one door.

## Done when

Scenarios A to H pass on both stores; the demo cohort builds in under 3 seconds; Diamond is green.

Commit: `hackathon: Mission 1-4 logic, Day 1, scorecard (Phase 4) E1-E9 SC P2 L1 L4 L11 L13`.
