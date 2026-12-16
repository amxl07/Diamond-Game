# Hackathon acceptance tests (Missions 1 to 5)

Two layers. **Rule tests** live in `packages/hackathon/test/` and are named by rule ID; `docs/hackathon/RULE-MATRIX.md` proves every blocking rule has one. **Scenarios** run end to end through the backend's one door with the demo cohort, and again in a headless browser in Phase 5.

## Rule tests every phase must keep green

| Group | Rule IDs (enforcement = block unless noted) |
| --- | --- |
| Prerequisites | P1 (system), P2 (warn), P3, P4, P5, P6, P7, P8, P9, P10, P11, P13, P14 |
| Locks | L1, L2, L3 (system), L4, L5, L6 (system), L8 (warn), L9 (system), L10 (system), L11, L12 (system), L13 (system), L14, L15 (system), L16, L17 (system) |
| Privacy | V1, V2, V3, V6, V8, V11; V4 and V10 (warn) |
| Resubmission | R1, R2, R4, R5, R7; R3 and R6 (system) |
| Standby | S2, S5; S1, S3, S4, S7, S8 (system) |
| Flags | F1 (warn never blocks), F2, F3, F7, F8, F9 (coach prompts), F10 |
| System | A1, A2, A3, A4, A5 |
| Coach records | K1, K2, K3, K4, K5, K6, K7 (an honest result is not a fix), K9 (patterns, no names) |
| Scan Plan | E1 to E5 (block), E6 to E8 (warn) |
| Scorecard | S1 to S6 (Deliverable 3 numbering; prefix tests `SC-` to avoid clashing with standby S1 to S9), every stage limit |

## Scenarios

**A. Enrolment and Day 1.** Admin creates a cohort with the default calendar, adds a coach, enrols an owner. Mission 1 is Open; Missions 2 to 9 are Locked. The Mission 1 page shows which Day 1 items are missing (P2) and does not block. The owner imports `D1V3_baseline-profile.json` exported by the flagship worksheet; the Day 1 fires and overrides appear on the baseline scorecard.

**B. Scan Plan and consent.** Creating Pain Scan S1 before slot 1 shows Agreed and consent recorded is refused (L1, E3). Slot 2's first person declines: no reason is stored, attempt 2 opens (D3-1). Choosing the same person twice warns (E6). Three scans with entries, each entry owner-confirmed one by one (DEC-4).

**C. Mission 1 round trip.** Submit is refused until five fires, the boundary, a register of 8, the Scan Plan and three scans with entries exist (P14). After submit every Mission 1 record is read-only (L15). The coach cannot save a status with a check unanswered (K1), cannot Confirm with a fix (K2), and must write feedback for Needs resubmission (K3). The owner edits only what was marked and resubmits inside 7 days (R1, R2); the second coach record has resubmission_count 1 (R3, K5). A second resubmission is refused (R4). On Confirmed, Mission 2 opens (P3).

**D. Mission 2 and the Anchor.** A contradiction can cite only owner-confirmed entries that exist (P5). The contradiction test result is calculated (both on the same subject and not both true gives "Contradiction"). An evidence chain row needs a contradiction whose result is Contradiction (L4). The owner cannot lock the Anchor until the coach's four-question checks all pass and the owner's readiness checks pass (L5). After locking, the sentence is read-only (L6) and a change is a new dated version with a reason. Solution words and staff names in the Anchor are flagged, never rewritten (F10).

**E. Mission 3 and Checkpoint 1.** Submitting Mission 3 needs the Anchor locked (P8), not the coach's lock_verified tick (correction X1). Event IDs follow O1-E1; pairs join Failure Groups G1, G2. The Bottleneck Note's minimum_met needs two or more incidents. The Checkpoint 1 scorecard refuses P2 above 2 (stage limit) and needs an evidence link for any self-score of 3 or more.

**F. Mission 4 test.** The test cannot start without a Named bottleneck with minimum_met (P10). Starting pins Version B, Five Questions, Handover Checks and Test Rules (L9); a later edit asks for confirmation, saves a new version and restarts the test, and earlier runs stay against the earlier version. Log rows are never deleted; an edited row keeps its earlier text for the coach (L10). An entry saved a day after its log_date is flagged back-dated to the coach (A3). With 3 runs and zero breaks the result is Held and Freeze needs the typed declaration (L11, DEC-3); a run with a rescue gives "Did not hold" and a Failure Note is always allowed (L13). With a standby week and 2 runs, the owner can still submit with a note; the result is "Too few runs to say" and cannot be frozen (S8).

**G. Privacy.** Owner B cannot read owner A's records (V1). A coach cannot read an unassigned owner (V8). A staff name typed in a scanned field raises the private-name flag (F8); "₹ 2 lakh" raises the money flag (F7); "lazy" in M1-D2 verbatim text is not flagged (F3). No function sends owner text anywhere outside the app (V3, V6).

**H. Patterns.** The coach patterns view returns, per check, the count of fix and flag across the cohort, with no owner names and nothing from private fields (K9, V9).

**I. Mission 5, the handover test** (`mission5.test.js`, on the client's field dictionary and coach record since HK-71, under his rule IDs since HK-58). Mission 5 opens on M4-H Confirmed (P12, P15), and nothing in it starts before (P16). Ten decisions, exactly three chosen; a Seat Card only for a chosen one (L18), and a high-stakes choice needs a reason (L19). The test cannot start until the card handed over is complete and has its seat holder, one willing person is named and the seat told (DR1), and while any limit still holds a [placeholder] (L20). The first log row pins the Seat Cards and Handover Rules as H1; a card edit asks to restart (L21). Rows are stamped and never withdrawn (L24). The seat result is calculated from his words (A10); an override logged is a step-in, and a step-in with none logged is a prompt to the coach (HK-75, which retires DR2). Official needs "Seat decided without me" and the typed declaration, then changes only by a dated decision; Adjusted and Withdrawn complete the mission too (L22). Self-check answers carry no penalty (F17). The coach confirms M5-I on his ten checks, each showing his evidence fields, and Mission 6 opens (P18).

**K. Mission 6, Truth** (`mission6.test.js`, on his records and M6-J, Phase 9). Mission 6 opens on M5-I Confirmed (P18), and a submission lists each gap with its rule, with no sealed figure and no scorecard (P19, HK-59, HK-65). Exactly one candidate is kept, with its three tests Yes; the Mission 4 flow whose test did not hold starts as not stabilised (L26). A date is proven only with its document, and one changed later is a prompt to the coach (L27, F14). The moment, the gap and the audit are calculated (L28, A10). The instance must be real (F13). Hidden costs are five or more, rupees are whole paise and private, and the step-ins are counted in hours (A12, V14). The standby week is offered only when no candidate passes (S10). The coach confirms M6-J on his nine checks; Mission 7 opens once two instances are on file (P20).

**L. Mission 7, Freeze** (`mission7.test.js`, on his records and M7-J, Phase 9). Mission 7 opens on M6-J Confirmed with both timeline instances on file (P20), and a submission needs the freeze (P21). An instance of the set counts only when completed with its chosen moment proven, and the set holds both Mission 6 instances (L29); an unlisted exclusion and a set under five are flagged to the coach (L30). The Net Profit Ratio is worked out from whole paise, one decimal, may be negative, and each recalculation is a version (L31, A9). Leaks, ranks and the three figures are calculated (A10); the expected figure is typed once (HK-59). The freeze is refused, listing what fails, until the six stack records pass (L32); only the owner freezes, by typing the declaration, and the number and its records become read-only (L33, L35). After it, a correction note or a coach's reissue, never an edit (L34), and a resubmission cannot change the number (R9). The trusted person is not staff or the coach, and the number is never shared in the Community (L36, F13). The coach confirms M7-J on his fourteen checks, the NPR recalculated beside them (K13), and Mission 8 opens (P22).

**M. Mission 8, Cadence** (`mission8.test.js`, on his records and M8-H, Phase 9). Mission 8 opens on M7-J Confirmed (P22). Three activities are chosen from ten, all that move one of the four things, one at least on the frozen workflow or a Seat Card (L38). Each loop has one seat, a number and a condition, two numbers and two evidence items, and "owner may step in earlier" is No (L37, F13). The loops are versions: from the window's start a change is a revision with a dated reason, and each deviation keeps its version (L39). Each loop has a presentation row (HK-64). The window is 7 to 10 days with three planned runs a loop (S13). A deviation's agreed time comes from its loop's version, it closes only on time with evidence, back-dating is flagged, and a step-in outside the condition asks which part failed (L40, HK-70, F14). The cycle's counts and the profile are calculated (A10, L42). A standby week is for a loop that ran fewer than three times (S10), and too few runs need a standby week or a note (P23). The coach confirms M8-H on his thirteen checks, each deviation beside its loop's version, and Mission 9 opens (P24).

**J. Privacy for Missions 5 to 9 and the sign-in note** (`mission5.test.js`, `privacy.test.js`). Group patterns are counts only (V16), and the coach record holds nothing the group sees (V20). Nothing posts to the Community or goes to AI (V18, V19). A new owner signs in to Home with no notice, and the Hackathon's sign-in page shows the note (HK-66); the owner's export and erasure request refuse, and the admin's erasure still runs with its 48-hour email.

## Browser walk (Phase 5)

Every Hackathon route opens without errors at 390 px and 1280 px for owner, coach and admin. Scripted flows: a full Mission 1 from enrolment to Confirmed; a resubmission; a refused Anchor lock that succeeds after the coach's checks; a Mission 4 test restart; a standby week. Diamond's existing walk still passes.
