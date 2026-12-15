# Missions 5 to 9: outline, pending the client's files

> **Update, 7 December 2026:** Mission 5 is built, from the approved draft in `spec/hackathon/drafts/M5/` (Phase 7, `08a-mission-5.md`). The rest of this file still applies to Missions 6 to 9.
>
> **Update, 16 December 2026:** Mission 5 now follows the client's field dictionary and coach record M5-I (HK-71). His records and coach records for Missions 6 to 9 are imported; those missions stay locked until their sessions (`10a` to `10d`).
>
> **Update, 15 December 2026:** Mission 5 now uses the client's rule IDs (HK-58); the draft's IDs are mapped at the end of `MISSION-5-READINESS.md`, and his Missions 6 to 9 rules are in the rule matrix as "not built yet". For Missions 6 to 9, read `MISSIONS-6-9-READINESS.md`.
>
> **Update, 12 December 2026:** the client's rules for Missions 5 to 9 and the Bonus 4 to 6 worksheets have arrived. `MISSIONS-6-9-READINESS.md` replaces this file for Missions 6 to 9. The conflicts below are settled there: his rules use "Community" and "the gate" (U5), and there is no Day 180 (D6-4).

Status: **not specified.** The client paused Missions 5 to 9 until Missions 1 to 4 are built (handover note). This file records what is known, so the engine built for Missions 1 to 4 leaves room for them. Do not build anything here until the client sends the Mission 5 to 9 files and the Codex R1, and a crosswalk for Missions 5 to 9 exists (the same shape as `mission_worksheet_crosswalk_M1-M4.json`).

## What is known

| Mission | Records (Master List) | Built from | Likely needs (proposal) |
| --- | --- | --- | --- |
| 5. Chair (P3) | M5-A Decision Inventory, B Step Ownership, C Seat Cards, D Seat Holder and People Role Map, E Handover Rules, F Founder Override Log, G Observed Decisions, H Result and Seat Status; coach M5-I | D2V4 Seat Card: seat, decision owned, limit (a number and a condition), escalation condition, escalates to, empty-chair test, name crossed out. D1V3 override reasons: boundary unclear, low confidence, habit, genuine exception | At least 3 Seat Cards; an override log by reason; one decision observed being made without the owner (scorecard P3 = 3 anchor) |
| 6. Truth (P4) | M6-A Flow Candidates, B Expected Figure (sealed), C Revenue Timeline Header, D Timeline Points (five lines), E Revenue Moment Decision, F Hidden Cost Records, G Business Energy Audit and Red Flags, H Commercial Decision Record, I Checkpoint 2; coach M6-J | D3V1: three flow tests, four revenue moments (order, invoice, payment, delivery), dated timeline with "not proven" | A sealed expected figure hidden until the real one is in; money fields, so V4 in full; Checkpoint 2 stage limits |
| 7. Freeze (P4) | M7-A Baseline Set (last five instances), B Visibility Distortion, C Leakage, D Impact Trace, E NPR Calculation, F Three Figures and Gap, G Evidence Stack Review, H Baseline Freeze Record, I Trusted Person Share; coach M7-J | D3V1; D1V3 reported NPR; Diamond's NPR arithmetic | Reuse `@diamond/core` money helpers (whole paise; ratio cut to two decimals); frozen baseline read-only with coach-directed reissue (the model for L17) |
| 8. Cadence (P5) | M8-A Activity Inventory, B Loop Control Records, C Team Presentation, D Observation Rules, E Deviation Log, F Observation Cycle Summary, G Founder Dependence Profile (lighter); coach M8-H | D3V2 Loop Control Record: activity, deviation definition, owner seat, correction steps, correction time (number and unit), escalation condition and threshold, escalates to, evidence items, stranger test | Three Loop Control Records; a deviation log across the observation window; corrections closed on time |
| 9. Climb (P6) | M9-A Ideas and Principle Check, B Initiative Statement, C the gate, D Initiative Lock Sheet, E Rollback Trigger Card, F Window Rules, G Progress Log, H Strain Log, I Pace Review, J Result Record, K Final Scorecard, L Award Eligibility (system), M Diamond Interest (optional); coach M9-N | D3V3: performance, health and learning numbers with starting values, sources and directions; rollback number, condition and action; citations of Anchor, flow, seat and baseline. D3V5 Diamond readiness questions | Numbers locked before the window and never rewritten; Checkpoint 3 limits; the award check; the Diamond hand-off |

## Open conflicts to settle first (from the handover)

1. "Hub" or "Witness Leader Hub" in Missions 6 to 9: the rule is "Community".
2. "Admission Gate" in M9-C: the approved wording is "the gate".
3. "Six-month review" in Mission 9: no Day 180.
4. M7-E NPR wording "pending": the formula is now confirmed.
5. `group_id` in the Mission 3 script becomes `failure_group_id`.
6. Mission 5 "[Diamond line pending]".
7. Bonus 3, 5 and 6 scripts say 10, 10 and 30 days: align to 7.

## The Diamond bridge (proposal)

When an owner answers the M9-M readiness questions and the client accepts them, Admin enrols them in Diamond with the same account. Their Hackathon records stay linked and readable in the Diamond member file as prior evidence: the locked Anchor (M2-F), the frozen workflow (M4-G), Seat Cards (M5-C), the frozen baseline (M7-H), Loop Control Records (M8-B) and the locked initiative (M9-D). Diamond's own steps, gates and CA rules still apply in full.
