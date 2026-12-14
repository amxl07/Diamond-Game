# Phase 9 for Mission 6 (Truth)

Follow `10-method-missions-6-9.md`. This adds what is particular to Mission 6.

- **Opens:** P18 (M5-I Confirmed). **Submit:** P19, without the sealed figure and without a scorecard (HK-59, HK-65). Mission 7 opens only when M6-J is Confirmed **and** two timeline instances are on file (P20). Mission 6 itself needs only one.
- **Worksheets:** B4L1, B4_D3V1 and B4L3.
- **Records:** his M6-A and M6-C to M6-H, and his coach record M6-J. No M6-B (HK-59) and no Checkpoint 2 (HK-65).
- **Coach record M6-J:** his 11 checks without `expected_figure_sealed` and `scorecard_confirmed` (HK-69), so 9. Leave out his note "P4 note: no P4 score above 2 is possible yet".

## What is particular

1. **The expected figure stays on paper (HK-59, HK-69).** The Hackathon stores no sealed figure: that belongs to the Diamond Game, so his M6-B is not built. Where B4L1 section 3 asks for it, show the worksheet's own guidance: write the figure on paper, fold it, put it away, and bring it to Mission 7. Mission 6 has no field for it. L25 and V15 are not built.
2. **Flow candidates (M6-A; L26).**
   - Three candidates, each with three tests.
   - Only a candidate with all three true can be kept, and exactly one is kept.
   - If the Mission 4 test did not hold, that flow is "not stabilised", and the owner cannot tick "stabilised" without a basis.
   - F13: "real instance" must be true.
3. **The timeline (M6-C, M6-D; L27).**
   - Each of the five dates is either proven, with a document reference (no names, no amounts), or saved as "not proven".
   - A proof date changed after the session is flagged to the coach (F14).
   - One instance is needed here. Allow a second (his `instance_no` 1 to 2), and count instances for P20.
4. **The moment (M6-E; L28).** Chosen once for the flow. `recorded_before_earned` and `gap_days` are calculated, the gap only when both dates are proven.
5. **Hidden costs, audit, decisions (M6-F, M6-G, M6-H).**
   - Five or more hidden costs, three audit rows and one or more commercial decisions.
   - Rupees are private (V14).
   - Owner step-in hours are summed from M3-F, M4-E and M5-F, shown in hours and never priced (A12).
   - Solution words in `fix_proposed` are flagged (this mission only records).
6. **Standby (S10):** offered when no flow candidate passes.

## Views

- The timeline as five dated points with "proven" or "not proven".
- On the coach's review, the hidden costs beside the step-in hours.

Commit: `hackathon: Mission 6 (Phase 9) P18 P19 P20 L26 L27 L28`.
