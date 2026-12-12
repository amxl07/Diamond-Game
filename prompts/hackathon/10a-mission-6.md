# Phase 9 for Mission 6 (Truth)

Follow `10-method-missions-6-9.md`. This adds what is particular to Mission 6.

- **Opens:** P18 (M5-I Confirmed). **Submit:** P19. Mission 7 opens only when M6-J is Confirmed **and** two timeline instances are on file (P20). Mission 6 itself needs only one.
- **Worksheets:** B4L1, B4_D3V1 and B4L3.
- **Records:** M6-A to M6-H, Checkpoint 2 (M6-I) and the coach record M6-J.

## What is particular

1. **The sealed figure (M6-B; L25, V15, HK-59).**
   - The owner types the expected NPR and its reason before looking at any evidence. The `expected_reason` holds no number (the worksheet's own rule).
   - On save it is sealed: read-only, and hidden from the owner and the coach until Mission 7's Three Figures (M7-F). The API never returns it before then, to anyone, and no group pattern counts it.
   - Test that both the owner's and the coach's reads return no value before the reveal.
2. **Flow candidates (M6-A; L26).**
   - Three candidates, each with three tests.
   - Only a candidate with all three true can be kept, and exactly one is kept.
   - If the Mission 4 test did not hold, that flow is "not stabilised", and the owner cannot tick "stabilised" without a basis.
   - F13: "real instance" must be true.
3. **The timeline (M6-C, M6-D; L27).**
   - Each of the five dates is either proven, with a document reference (no names, no amounts), or saved as "not proven".
   - A proof date changed after the session is flagged to the coach (F14).
   - One instance is needed here; allow a second, and count instances for P20.
4. **The moment (M6-E; L28).** Chosen once for the flow. `recorded_before_earned` and `gap_days` are calculated, the gap only when both dates are proven.
5. **Hidden costs, audit, decisions (M6-F, M6-G, M6-H).**
   - Five or more hidden costs, three audit rows and one or more commercial decisions.
   - Rupees are private (V14).
   - Owner step-in hours are summed from M3-F, M4-E and M5-F, shown in hours and never priced (A12).
   - Solution words in `fix_proposed` are flagged (this mission only records).
6. **Checkpoint 2 (M6-I; L52, HK-65).** The coach enters it (HK-55). P4 above 2 is refused. Build no baseline comparison.
7. **Standby (S10):** offered when no flow candidate passes.

## Views

- The timeline as five dated points with "proven" or "not proven".
- On the coach's review, the hidden costs beside the step-in hours.

Commit: `hackathon: Mission 6 (Phase 9) P18 P19 P20 L25 L26 L27 L28 L52 V15`.
