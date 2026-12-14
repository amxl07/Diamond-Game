# Phase 9 for Mission 8 (Cadence)

Follow `10-method-missions-6-9.md`. This adds what is particular to Mission 8. Needs Mission 7 on `main`.

- **Opens:** P22 (M7-J Confirmed). **Submit:** P23.
- **Worksheets:** B5L1, B5_D3V2, B5L3, B5L4 and B5L5.
- **Records:** his M8-A to M8-G and his coach record M8-H, with all 13 of its checks. Leave out his two notes about Checkpoint 3 and P5 (HK-69).

## What is particular

1. **Activities (M8-A; L38).**
   - Ten activities; three chosen.
   - Each chosen activity moves one of the four things: customer satisfaction, delivery reliability, profit, operational stability.
   - At least one links to the frozen workflow (M4-G) or a Seat Card (M5-C).
   - A private name in `activity_text` is flagged.
2. **Loop Control Records (M8-B; L37, L39).**
   - Three records. Each has one owner seat; escalation as a number plus a condition; at least two numbers in total; and at least two observable evidence items.
   - "Owner may step in earlier" must be false (F13).
   - Revisions during the window are new versions with a dated reason. Each deviation keeps the version it was logged against, and a revision does not restart the window.
   - His flag words for M8-B apply.
3. **Team presentation (M8-C; HK-64).** A row per loop: presented, with a date, or not, with a note.
4. **Observation rules (M8-D; S13).**
   - A window of 7 days by default (7 to 10 allowed).
   - At least 3 planned runs per loop, and a spot check on any quiet loop.
   - The owner never invents deviations or a quiet week.
5. **Deviation log (M8-E; L40, HK-70).**
   - The owner enters `time_taken` as a number in the loop's own unit (M8-B `correction_time_unit`). `agreed_time` is copied from M8-B, so `within_agreed_time` is always calculated.
   - Rows are saved as they happen and back-dating is flagged.
   - A deviation is closed only when it was finished within the agreed time and evidence is attached.
   - An owner step-in whose reason is not "condition met" is flagged, and asks which of the six parts failed (F14).
   - A quiet loop with planned runs is flagged.
6. **Cycle summary (M8-F).** Counts calculated (A10). A statement with no count is flagged.
7. **Founder Dependence Profile (M8-G; L42).**
   - One structural improvement, recorded as "recorded, not implemented".
   - It may be proposed for Mission 9, where it still goes through the gate.
   - The Day 1 and Bonus 3 override counts are read from their records, not typed again.
8. **L41:** loops watch and correct. They change no price, discount or cost, and the frozen baseline is not touched.
9. **Standby (S10):** when a loop ran fewer than three times.

## Views

- The three loops, each with its deviations as they arrive and the days left in the window.
- On the coach's review, each deviation beside its loop's version.

Commit: `hackathon: Mission 8 (Phase 9) P22 P23 L37 L38 L39 L40 L41 L42 S13`.
