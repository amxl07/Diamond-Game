# Phase 9 for Mission 7 (Freeze)

Follow `10-method-missions-6-9.md`. This adds what is particular to Mission 7. Needs Mission 6 on `main`.

- **Opens:** P20 (M6-J Confirmed and two timeline instances on file). **Submit:** P21, the frozen baseline.
- **Worksheets:** B4L4 and B4L5.
- **Records:** his M7-A to M7-I (the correction notes are his M7-H `correction_notes`) and his coach record M7-J, with all 14 of its checks.
- **No standby week** (S10 does not offer one in Mission 7).

## What is particular

1. **The baseline set (M7-A; L29, L30).**
   - The last five completed instances of the flow, in order, none skipped, including both Mission 6 instances.
   - An instance counts only when payment is received and the chosen moment (M6-E) is proven.
   - An exclusion is allowed only for the listed reasons. Any other, or a set that is not the last five, is flagged to the coach.
2. **Distortion, leakage, impact (M7-B, M7-C, M7-D).**
   - Facts, not causes: "because" and verdict words are flagged (F16).
   - Solution words in `fix_parked_note` are flagged.
   - The impact score and ranks are calculated (A10).
3. **The NPR (M7-E; L31).**
   - (revenue earned − evidenced direct costs − evidenced hidden costs) ÷ revenue earned × 100. One decimal, may be negative, from whole paise, using Phase 8a's calculation.
   - Every recalculation before the freeze is a new version.
   - Revenue amounts appear in no mission before this one (V14).
4. **Three figures (M7-F; HK-59, HK-69).** The Day 1 reported figure (read from D1V3), the expected figure and the verified NPR (from M7-E), with the two gaps calculated.
   - His `expected_npr` is marked `auto` ("unsealed here"). In the Hackathon it is a field the owner types, from the paper written in Mission 6, as in B4L5. Once M7-F is saved, it cannot be changed.
   - His `unsealed_timestamp` is not built.
   - All the figures are private (V14).
5. **The evidence stack (M7-G; L32).** All six records pass (complete, dated, consistent) or the freeze is refused, listing which failed: Revenue Timeline, Hidden Cost Record, Commercial Decision Record, Visibility Distortion Record, Leakage Record, Impact Trace.
6. **The freeze (M7-H; L33, L34, L35).**
   - Only the owner, by typing "This is where my business honestly is today. It is a measurement, not a target." No signature.
   - The number and its linked records become read-only, with a snapshot.
   - After that: a dated correction note (the error, the evidence, its effect), or a coach-directed reissue for a material issue, with version 1 beside version 2.
   - There is no target field anywhere.
   - R9: a resubmission cannot change the frozen number.
7. **The trusted person (M7-I; L36).** The person's type and a private reference only. Not staff and not the coach. "Shared in the Community" must be false (F13).
8. **Coach record M7-J.** Its checks include the exclusions (L30) and the stack (L32).

## Views

- The NPR with its versions until the freeze.
- The three figures side by side.
- The frozen baseline, read-only, with any correction notes beside it.

Commit: `hackathon: Mission 7 (Phase 9) P20 P21 L29 L30 L31 L32 L33 L34 L35 L36 R9`.
