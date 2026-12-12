# Missions 6 to 9: what arrived, what is missing, and how we build them

Written on 12 December 2026, after reading the client's Drive folder. This replaces the "pending" status of `MISSIONS-5-9.md`.

## What the client sent

| File (Drive) | Date | What it is | In the repo |
| --- | --- | --- | --- |
| `app_rules_M5-M9.json` | 8 Dec | His rules for Missions 5 to 9 (Deliverable 5 for M5–M9). It holds 81 rules: 63 Source, 10 "Applied" defaults and 8 of his decisions. It also has the prerequisites per mission, the states, the money fields, 28 flag-word lines and 8 open points. | `spec/hackathon/source/app_rules_M5-M9.json` |
| Bonus 4, Profit Truth Formula (5 worksheets) | 5 Dec | The worksheets for Missions 6 and 7 | `spec/hackathon/source/bonus4/` |
| Bonus 5, Operating Rhythm Blueprint (5) | 6 Dec | The worksheets for Mission 8 | `spec/hackathon/source/bonus5/` |
| Bonus 6, Governed Growth Launchpad (5) | 7 Dec | The worksheets for Mission 9 | `spec/hackathon/source/bonus6/` |
| Diamond Game Build (3 files) | 9 Dec | A plan to rebuild the **Diamond Game** as six Bonuses on the Hackathon's records. Not part of the Hackathon; see "The Diamond plan" below. | `spec/diamond/source/2026-12-09-six-bonuses/` |

A machine-readable spec of the 15 worksheets is in `spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json`, made by the same reader as Bonus 3. The reader now also keeps the engine's new `info` guidance blocks, and its Bonus 3 output is unchanged.

## What did not arrive

1. **The field dictionary (crosswalk) and the coach confirmation records for Missions 5 to 9.** He sent both for Missions 1 to 4. His own rules file says they are held back: open point D6-7, "Your hold was lifted for Missions 1 to 4 only".
2. **The Mission 5 to 9 files themselves.** His rules cite their blocks and record tables (for example "Mission 6 Block 2", "M7-A revenue_earned").

We can still build, as we did for Mission 5:

- We draft each mission's records from the worksheets, his rules and the Master Worksheet List, and the coach record from his rules.
- His own files, when they come, replace the drafts, and every difference is listed (HK-57).

## Record map

Each mission's records, the worksheet each comes from, and the client's rules that bind it.

**Mission 6. Truth (P4).** Opens when M5-I is Confirmed (P18). Submit needs P19.

| Record | Worksheet | Rules |
| --- | --- | --- |
| M6-A Flow Candidates | B4L1 sections 1 and 2 | L26 (one kept; all three tests true; "not stabilised" if M4 did not hold); F13 "real instance" must be true |
| M6-B Expected Figure (sealed) | B4L1 section 3, typed and sealed (HK-59) | L25, V15 (hidden from owner and coach until M7) |
| M6-C Revenue Timeline Header, M6-D Timeline Points | B4_D3V1 sections 1 and 3 | L27 (proof or "not proven"; a changed proof date is flagged); P20 (a second instance is optional here) |
| M6-E Revenue Moment Decision | B4_D3V1 section 2 | L28 (chosen once; `recorded_before_earned` and `gap_days` calculated) |
| M6-F Hidden Cost Records | B4L3 section 1 (and section 2, own time) | five or more (P19); rupees private (V14); A12 owner step-in hours summed from M3-F, M4-E and M5-F, never priced |
| M6-G Business Energy Audit and Red Flags | B4L3 section 3 | three rows (P19) |
| M6-H Commercial Decision Record | B4L3 section 4 | one or more (P19) |
| M6-I Checkpoint 2 | the scorecard engine | L52 (P4 above 2 blocked; P5 and P6 above baseline blocked, but there is no baseline since 9 December: HK-65); the coach enters it (HK-55) |
| M6-J Coach record | drafted (HK-62) | |

**Mission 7. Freeze (P4).** Opens when M6-J is Confirmed and two timeline instances are on file (P20). Submit needs the freeze (P21).

| Record | Worksheet | Rules |
| --- | --- | --- |
| M7-A Baseline Set | B4L5 section 1 | L29 (the last five, in order, with both M6 instances); L30 (exclusions are flagged) |
| M7-B Visibility Distortion | B4L4 section 2 | F16 (no "because" in facts) |
| M7-C Leakage, M7-D Impact Trace | B4L4 section 3 | A10 (impact score and ranks calculated); "fix parked" solution words flagged |
| M7-E NPR Calculation | B4L5 sections 2 and 3 | L31: (revenue earned − evidenced direct costs − evidenced hidden costs) ÷ revenue earned × 100, one decimal, may be negative. Versions until the freeze. Money private (V14). |
| M7-F Three Figures and Gap | B4L5 section 4 | The reveal of M6-B (V15) |
| M7-G Evidence Stack Review | B4L5 section 5 | L32 (all six pass before the freeze) |
| M7-H Baseline Freeze Record | B4L5 section 6 | L33 (typed declaration, no signature); L34 (never edited, only correction notes or a coach reissue); L35 (no target field) |
| M7-I Trusted Person Share | B4L5 section 7 | L36 (not staff, not the coach; never shared in the Community); F13 |
| Correction notes | B4L5 section 8 | L34 |
| M7-J Coach record | drafted (HK-62) | R9 (a resubmission cannot change the frozen number) |

**Mission 8. Cadence (P5).** Opens when M7-J is Confirmed (P22). Submit needs P23.

| Record | Worksheet | Rules |
| --- | --- | --- |
| M8-A Activity Inventory | B5L1 | L38 (three from ten, each moving one of four things; one linked to M4-G or M5-C) |
| M8-B Loop Control Records | B5_D3V2 | L37 (one seat, escalation as a number and condition, two or more numbers, two or more evidence items, "owner may step in earlier" false, F13); L39 (versions with a dated reason) |
| M8-C Team Presentation | B5L4 section 5 | Every loop has a presentation row, or a note saying why not (HK-64, P23) |
| M8-D Observation Rules | B5L3 section 2 | S13 (three or more planned runs per loop, a spot check on a quiet loop, default 7 days, 7 to 10 allowed) |
| M8-E Deviation Log | B5L3 sections 3 and 4 | L40 (closed only on time with evidence); F14 back-dated rows; F16 |
| M8-F Observation Cycle Summary | B5L4 sections 2 to 4 | A10 (counts calculated) |
| M8-G Founder Dependence Profile | B5L5 | L42 (one improvement, "recorded, not implemented") |
| M8-H Coach record | drafted (HK-62) | |

**Mission 9. Climb (P6).** Opens when M8-H is Confirmed (P24). Submit needs P26.

| Record | Worksheet | Rules |
| --- | --- | --- |
| M9-A Ideas and Principle Check | B6L1 | |
| M9-B Initiative Statement | B6L2 section 2 | L44 (one change, one driver, a source record); L47 (one initiative); A9 (versions before the gate) |
| M9-C The gate | B6L2 sections 3 and 4 | L43 (five questions; "go" or "not yet"; a "no" to question 4 needs a note) |
| M9-D Initiative Lock Sheet, M9-E Rollback Trigger Card | B6_D3V3 | P24 (needs the frozen baseline); P25; L45 (locked together by a typed declaration; "Memory" rejected, F13); L46; L48 (the baseline is cited, never recalculated); A14 (the first review is a day in the window, not a date) |
| M9-F Window Rules | B6L4 section 2 | S14 (default 7 days) |
| M9-G Progress Log, M9-H Strain Log | B6L4 sections 3 to 6 | L49 (saved as they happen; back-dating flagged) |
| M9-I Pace Review | B6L5 section 2 | |
| M9-J Result Record | B6L5 section 3 | L50 (five outcomes; "nothing rewritten" calculated; learning kept apart) |
| M9-K Final Scorecard | the scorecard engine | L51 (5 blocked; a 4 needs the coach's reason; P6 at 3 or more needs links to M9-C to M9-H, which HK-55 removed: HK-65); the coach enters it (HK-55) |
| M9-L Award Eligibility | not built (R10, A15) | |
| M9-M Diamond Interest | the existing D3V5 questions | L53 (optional, never scored; contact only with consent) |
| M9-N Coach record | drafted (HK-62) | |

The whole set: V14 to V20 (privacy), R8 to R10 (resubmission), S10 to S14 (standby), F12 to F17 (flags), A8 to A15 (system), U5 to U7 (copy), and P27 (completeness blocks, flags never do).

## Decisions taken (in `DECISIONS.md`)

| ID | Decision |
| --- | --- |
| HK-57 | Missions 6 to 9 are built from drafts, as Mission 5 was. The client's dictionary and coach records replace the drafts when they come, and every difference is listed. |
| HK-58 | The client's rule IDs are adopted for Missions 5 to 9 (they are Source). Mission 5's draft IDs change to his. A draft rule with no counterpart becomes DR1, DR2 and so on. |
| HK-59 | The expected figure (M6-B) is typed into the app and sealed, as his rules L25 and V15 say. The worksheet keeps it on paper only because a worksheet cannot seal; the app can. |
| HK-60 | Seat Card limits still skip the money flag (M5-Q4). A limit needs a number (L20), while his money list flags any figure in free text. Ask him to confirm. |
| HK-61 | The Bonus versions of D3V1, D3V2 and D3V3 are the worksheets for Missions 6, 8 and 9. The flagship D3V1 to D3V3 in Deliverable 1 stay as they are, told apart by `level`, as with B3_D2V4. |
| HK-62 | The coach records M6-J, M7-J, M8-H and M9-N are drafted in the shape of the Missions 1 to 4 coach records, with one check for each rule the coach must judge. |
| HK-63 | The award record (M9-L) is not built (R10, A15). Diamond Interest (M9-M) is built as optional, from D3V5's questions (L53). |
| HK-64 | Team Presentation (M8-C): each loop has a row, either presented with a date or not presented with a note. That satisfies both P23 and the worksheet, which calls presenting optional. |
| HK-65 | Checkpoints 2 and 3 follow HK-55: the coach enters the scores. His 8 December rules L51 and L52 meet his 9 December change. Checkpoint 2: P4 above 2 is blocked; "P5 and P6 above baseline" cannot apply, because there is no baseline stage now, so it is not built. Checkpoint 3: a 5 is blocked, and a 4 needs the coach's written reason. P6 at 3 or more needs the coach's reason to name the Mission 9 records it rests on, in place of links. Ask him. |

His own open points: D6-1, D6-2 and D6-4 he applied himself, and we follow them. D6-6 is answered: the worksheets have arrived, so their own flags are added as warnings. D6-3, D6-5, D6-7 and D5-4 need him (questions below).

## Mission 5: his rules against the approved draft

Mission 5 is built from our draft. His rules now rank above it (M5-Q1). Most say the same thing under other IDs. The real differences:

1. **L20:** a square-bracket placeholder left in a limit stops the handover from starting. New: add it.
2. **F17:** self-check answers carry no penalty and are shown to the coach beside the evidence. Check this already holds.
3. **U7:** illustrative cases are labelled, and the frozen number is never called a target. Check the copy.
4. **S12:** the default test is 7 days. The draft allowed 7 to 10, with 7 by default: keep that.
5. **The money list:** HK-60 above.
6. **IDs:** his P18 is our P15 (Mission 6 opens). His P15 to P17, L18 to L24, S10 to S12, F12 to F15, A8 to A13, V14 and U5 to U6 replace ours with the same meaning (HK-58).

## The Diamond plan (9 December)

This is not part of Missions 6 to 9. It re-plans the **Diamond Game**, which is already built and live, on the Hackathon's records. The parts that change what exists:

- **DG-1:** Diamond uses the Hackathon's records and rules. There is no second set of forms.
- **DG-4:** points and the leaderboard are left out of the first release. The live Diamond has both.
- **DG-11:** the five self-marked habit tasks are dropped.
- **DG-6:** the admin sees counts only.
- **DG-13:** it is released in three parts (D1 core, D2 money, D3 later), with D2 live before a cohort's month 3.
- **DG-9 (open):** three things are called "Witness Leader".

Read it as a proposal for a separate piece of work, to scope and price with the client before anything is built. Nothing in this kit touches Diamond.

## Questions for the client

1. Send the field dictionary and coach records for Missions 5 to 9 (lift the hold, D6-7), or confirm that we build from our drafts, as for Mission 5.
2. Approve the record names in U6, or give replacements (D6-3).
3. Mission 5's Diamond line: where it sits and its words (D6-5). It stays hidden until then.
4. Seat Card limits: confirm that a figure in a limit is not flagged (HK-60).
5. Privacy (D5-4) is built: the notice, the owner's export, erasure on request and retention. Confirm it, and have a lawyer read the notice before May 2027.
6. The Diamond plan: is it a separate project to scope? It removes features the live Diamond has.
7. Checkpoints 2 and 3: his rules L51 and L52 compare with a baseline and need evidence links, but on 9 December he removed the baseline stage and the links. Confirm HK-65, or say what Checkpoint 2's P5 and P6 should be compared with (Checkpoint 1?).

## Build order

1. `09-client-rules-m5-m9.md`: import his rules as Source, adopt his IDs and align Mission 5.
2. `09a-bonus4-6-worksheets.md`: the fifteen worksheets in the engine.
3. `10a-mission-6.md`, `10b-mission-7.md`, `10c-mission-8.md` and `10d-mission-9.md`: one mission each, following `10-method-missions-6-9.md`. Each drafts its mission into `spec/hackathon/drafts/M<n>/`, checks the draft, then builds it.
