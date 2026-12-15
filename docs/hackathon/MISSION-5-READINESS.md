# Mission 5 (Chair): what arrived and what is still needed

> **Update, 5 December 2026:** the Mission 5 draft made from Bonus 3 is approved, and every question below is answered. See `DECISIONS.md` (section Mission 5) and `spec/hackathon/drafts/M5/`. Build with `prompts/hackathon/08a-mission-5.md`.

> **Update, 16 December 2026:** the client's own field dictionary and coach record M5-I (14 December) replace the draft's records and checks (HK-71). The differences are in "His files of 14 December" at the end. The draft's crosswalk and coach record stay in `spec/hackathon/drafts/M5/` as history; only its rules DR1 to DR4 are still read.

Status on 4 December 2026: **Bonus 3 has arrived; the Mission 5 spec has not.** The client's Drive folder gained one new folder, "Bonus 3 - Authority Seat Blueprint", with five worksheets (`spec/hackathon/source/bonus3/`). No other file in the folder changed after 2 December. There is still:

- no Mission 5 file (the session script);
- no Mission 5 crosswalk (the record fields, like `mission_worksheet_crosswalk_M1-M4.json`);
- no coach record M5-I (its checks, like Deliverable 4);
- no Mission 5 app rules (like Deliverable 5);
- no Codex R1.

Missions 1 to 4 were built from those deliverables, so Mission 5 needs them too, or the client's approval of a draft made from Bonus 3.

## Bonus 3 at a glance

| Worksheet | What the owner does | Checks in the worksheet |
| --- | --- | --- |
| B3L1 Decision Inventory and Seat Choice | Lists exactly 10 decisions from the last two weeks. Each gets four tests (repeats, can be a rule, reversible, high stakes), and the owner chooses exactly 3, each with a seat and a stranger test. Then names the first handover: the seat, power and willingness, and the People Role Map result | Exactly three chosen; a high-stakes choice needs a reason; role calculated (Amplifier, Anchor, Neutral, Blocker) |
| B3L2 Step Owners and Limits | Names the workflow (from Step 2). Gives each step (3 to 8) one owning seat and its assisting seats. Writes a limit for each of the three decisions and says which measurable form it uses (amount, category, count, condition), plus the read-aloud test | Each step once; every limit uses at least one measurable form |
| B3L3 Honest Audit and Outcome Owner | For each of the three decisions: who decides, whether someone else answers for the result today, and the outcome owner. Then one honest-audit decision, and how results will be reviewed | Who answers today is needed when the answer is Yes |
| B3_D2V4 Seat the Authority (Bonus 3 version) | Three Seat Cards. Each has the decision, seat, limit and measurable form; a three-part escalation (condition, one seat, the answer back with a time); the outcome owner; the two-people, empty-chair and read-aloud tests; and the name crossed out. Then one foundation statement | Measurable form chosen; empty chair Yes; name crossed out Yes |
| B3L5 Handover, Override Log and Result | Runs one handover. First the setup: the decision, seat, limit and escalation copied from the card; told out loud with a date; the test start date; the length (7 to 10 days, 7 prefilled); the override definition (may be added to, not weakened); the Day 1 override count; and no card edits during the test. Then logs every override (O1, O2: date, seat, decision, what I did, one of four reasons, told the seat holder, outcome) and every observed decision (D1, D2: who decided, inside the limit, escalated, condition met, result). Calculates the result, answers four questions and decides the card's status: Official, Adjusted (new version) or Withdrawn | Seat result "Seat decided without me" needs at least 3 decisions and 1 without the owner. Official needs that result and a ticked declaration, and stamps the date. Adjusted needs what changed. A progress file lets the owner save and resume |

## How Bonus 3 maps to the Mission 5 records

| Record (Master Worksheet List) | Bonus 3 source |
| --- | --- |
| M5-A Decision Inventory | B3L1, section 1 |
| M5-B Step Ownership | B3L2 (steps; the limits may belong to M5-C) |
| M5-C Seat Cards | B3_D2V4 (three cards and the foundation statement) |
| M5-D Seat Holder and People Role Map | B3L1, section 2 |
| M5-E Handover Rules | B3L5, section 1 |
| M5-F Founder Override Log | B3L5, section 2, with the Day 1 override count from D1V3 |
| M5-G Observed Decisions | B3L5, section 3 |
| M5-H Result and Seat Status | B3L5, sections 4 and 5 |
| M5-I Coach Confirmation, Mission 5 | Not in Bonus 3 (coach checks needed) |
| *(none)* | **B3L3 Honest Audit and Outcome Owner is not in the Master Worksheet List** |

## How the app could behave (a proposal for the client to confirm)

These follow patterns Missions 1 to 4 already have, so most of the engine is reusable.

- **Links, not copies (A4, DEC-6).** B3L2's limits, the Seat Cards and the handover point at B3L1's three chosen decisions, and B3L2's workflow points at the Mission 4 frozen workflow or the revised Version B. The worksheets ask the owner to copy them by hand.
- **Day 1 carry-in (P2).** The Day 1 override count already exists in the app from D1V3, so M5-E shows it instead of asking again.
- **Seat Cards are versioned (A2).** "Adjusted" saves a new version. "Official" works like the Mission 4 freeze: a typed declaration and a server timestamp, and after that a change is a dated decision, never a quiet edit (L6, L12).
- **The handover test works like the Mission 4 test.** The Seat Card is pinned when the test starts, and editing it restarts the test (L9). The test is 7 days by default and can be extended to 10.
- **Logs.** Overrides and observed decisions get system timestamps, with back-dated rows marked (A3). Row IDs are O{n} and D{n}, never reused (L3).
- **The result is always calculated by the app**, so there is no "press Calculate again" step (WS_CALC).
- **Scorecard.** Checkpoint 2 (after Mission 6) can cite the seat result as P3 evidence.

## Questions for the client

1. **The Mission 5 spec.** Please send the Mission 5 file, and the Mission 5 crosswalk, the coach record M5-I and the Mission 5 rules, as was done for Missions 1 to 4. Or approve a draft made from Bonus 3.
2. **B3L3 Honest Audit and Outcome Owner** has no record in the Master Worksheet List. Is it a new Mission 5 record, or part of M5-C Seat Cards (which also has an outcome owner)?
3. **Limits and the money flag.** B3L2 and the Seat Cards ask for a number or a condition in each limit, and B3L2 talks about "writing a rupee amount next to a seat". But the shared money flag fires on any rupee figure in a limit: "Money figure. Keep figures out of this worksheet." Options: (a) skip the money flag on limit fields only, (b) ask owners to write [bracketed] amounts, or (c) keep the flag as a reminder. Flags never block either way.
4. **Exactly ten decisions** in M5-A, as in B3L1 (at least and at most 10). Keep that for the Hackathon?
5. **A standby week** for the Mission 5 handover test? Today standby weeks are only for Missions 3 and 4 (S1).
6. **"Other step" in B3L2.** DEC-1 removed it from Mission 3 (six stages only). Does M5-B follow DEC-1?
7. **Making a Seat Card official.** Should it need a typed declaration, like the freeze (L11), and only a dated decision after that?
8. **Open conflict 6** from the handover: the Mission 5 "[Diamond line pending]".

## What can be done now, and what waits

- **Now:** add the five Bonus 3 worksheets to the worksheet engine: fields, flags, calculations and blocking rules, with tests (`prompts/hackathon/07a-bonus3-worksheets.md`). Nothing changes on screen yet. When the Mission 5 spec arrives, the records only need mapping.
- **When the client answers:** Mission 5 itself, with `prompts/hackathon/08-phase-7-next-mission.md`.

## The draft's rule IDs and the client's (HK-58, 15 December 2026)

The client's `app_rules_M5-M9.json` is the source for Mission 5's rules. Each draft rule takes his rule with the same meaning; a draft rule with no counterpart in his files keeps its text as DR1 to DR4. The code, the refusal messages, the tests, the rule matrix and `OPENS` use the right-hand column. The draft files in `spec/hackathon/drafts/M5/` keep their own IDs: `scripts/hackathon/import-spec.mjs` reads them through this table (`DRAFT_IDS`), so the generated notes and hints use his IDs too. Where his ID already meant something else in the draft (his L20 is the draft's placeholder rule, not the draft's Official rule), only his meaning is used anywhere in the app.

| Draft | What it says | His ID | Why |
| --- | --- | --- | --- |
| P15 | Mission 6 opens when M5-I is Confirmed | P18 | The same rule |
| P16 | What a Mission 5 submission needs | P17 | The same rule; his adds the status reason, and a standby week or a note below three decisions |
| P17 | The handover test cannot start until the card is complete, one willing person is named and the seat holder told | DR1 | His P16 is the start gate too, but its condition is M4-H Confirmed, which always holds once Mission 5 is open (P15). The draft's three conditions are not in his rules, so they stay as DR1 |
| P18 | Step Ownership is built on the Mission 4 workflow, frozen or revised | P15 | His P15 says the Seat Cards sit inside the frozen workflow or the revised one |
| L18 | Exactly three chosen; a card only for a chosen decision; a high-stakes choice needs a reason | L18, L19 | His L18 has the three and the cards; his L19 the high-stakes reason (and the seat as a role) |
| L19 | The test pins the card and the rules; an edit restarts it; the override definition only grows | L21 | The same rule |
| L20 | Official needs "Seat decided without me" and the typed declaration | L22 | His L22: Official only after real decisions tested the card. The typed declaration is M5-Q7 |
| L21 | After Official, a change is a dated decision | L22 | His L22: "After Official, changes are deliberate decisions" |
| L22 | Adjusted saves a new version; Withdrawn says why; each completes the mission | L22 | The same rule (with L23: the result is recorded either way) |
| L23 | Log rows are never deleted; an edit keeps the earlier text | L24 | His L24: saved as they happen, never deleted |
| L24 | The answer to stepping in agrees with the override log | DR2 | B3L5's own check; his F14 only prompts the coach about an empty log |
| L25 | The coach directs a reissue of an Official card | DR3 | His L25 is the sealed figure (not built, HK-59); his L34 is Mission 7's reissue. L17 is cited beside it |
| A8 | Log rows get the system's time; a later save is back-dated | L24 | His L24 has the system timestamp; back-dated rows are coach prompts (F14). His A8 is the record header |
| A9 | Links, not copies | A11 | The same rule |
| A10 | The seat holder is picked from the Person Register; names stay there | A11 | A link (A11); the names stay private (V17) |
| A11 | The counts and the seat result are calculated | A10 | His A10 lists the result counts (M5-H) |
| A12 | The People Role Map is calculated | A10 | His A10 lists the Seat Card role from power and willingness (M5-D) |
| A13 | The test lasts 7 to 10 days, 7 by default | S12 | His S12: default 7 days; the draft's 7 to 10 stays |
| A14 | Codes D1 to D10, SC1 to SC3, O1, OD1, never reused | DR4 | No counterpart; his A14 is Mission 9's first review |
| S10 | A standby week for the handover test | S10 | The same rule (and S11) |
| S11 | After a standby week, too few decisions can be submitted with a note | P17 | His P17: below three observed decisions, a standby week or a note |
| F12 | The Bonus 3 flags run on Mission 5 | F12 | The same rule (his F15 lists the feeling and no-measure words) |
| F13 | Limit fields skip the money flag | V14 | His V14 lists the money fields, and limits are not among them; HK-60 confirms it. His F13 is Missions 6 to 9's four rejected values |
| F14 | The coach's prompts on the handover logs | F14 | The same rule |
| V14 | Mission 5's records are the owner's and the coach's only | V17 | His V17. His V14 is money |
| U5 | The approved names | U6 | His U6 (record names). His U5 is "Community" and "the gate" for Missions 6 to 9 |

Searched after the change: every draft ID above is used in the code, tests and living docs only with his meaning. The dated history (PROGRESS.md's Phase 7, commit messages, the decision log and the draft files) keeps the draft's IDs, read through this table.

## His files of 14 December (HK-71, 16 December 2026)

His `mission_records_field_dictionary_M5-M9.json` and `coach_confirmation_records_M5-M9.json` rank above the draft (M5-Q1). The import reads them; `spec/hackathon/derived/M5/crosswalk_M5.json` gives his fields the worksheets' words and flags, words for the fields no worksheet holds, and the app's own read-only fields beside his (HK-75). Where his files leave a gap, HK-75 says what the app does.

| Record | The draft | His file | What the app does now |
| --- | --- | --- | --- |
| M5-A Decision Inventory | Codes D1 to D10; where it was found is a link (`source_ref`) | `decision_no` is a whole number; `source` is a multi-select (Day 1 notes, Mission 3 event, override count, other) with `linked_event_id` | Decisions 1 to 10 (DR4, HK-75); `linked_event_id` links to Mission 3's events or Mission 4's test runs (A11) |
| M5-B Step Ownership | `workflow_ref` | `workflow_version_ref` (auto) | The same link to the frozen or revised Mission 4 workflow (P15), under his name |
| M5-C Seat Cards | `card_no`; four "uses" answers; `empty_chair`; `name_crossed_out`; `escalates_to`; B3L3's answers on each card; a foundation statement; `card_status` | `card_id`; `limit_forms` (Amount, Category, Count or frequency, Condition); `source_threshold_ref`; `escalates_to_seat`; `owner_name_crossed_out`; `status` (auto); no empty chair, no B3L3 answers, no foundation statement | Codes SC1 to SC3; a limit needs a form; the crossed-out name is the card's completeness check; `status` is worked out when the card is read (L21, L22); the change log stays as the app's field (L22) |
| M5-D Seat Holder and People Role Map | One record: the decision handed over, the holder, one willing person, the role | One to three rows, one per card: `card_id`, `person_ref`, `name_private` (private), power, willingness, `role` (auto), note | A Seat Holder row per card; `role` is calculated (A10); the person is picked from the Person Register (A11, V17) |
| M5-E Handover Rules | Links to the card, its limit and escalation, the holder; the Day 1 count | `handover_card_id`; `one_willing_person`; `five_points_covered`; `minimum_observed_decisions` (auto, 3); `announced_date` only if told | The card handed over is `handover_card_id`, its holder that card's M5-D row (A11). The app keeps the card version under test (L21), the test's end (S12) and the standby week (S10) |
| M5-F Founder Override Log | Needed only after "Yes" to stepping in | `card_id`; `told_date` if told | Every row names its card; the log may be empty (F14 prompts the coach); each row keeps its saved time (L24) |
| M5-G Observed Decisions | B3L5's words for who decided; "Not applicable" for escalation | `card_id`; his words (Seat without owner, Seat then owner changed, Escalated by condition, Owner decided); `escalated_correctly` and `owner_answered_in_time` Yes or No if escalated; `linked_override_id` | His words, read as B3L5's for the result (A10); a step-in with no override logged is a coach prompt (F14) |
| M5-H Result and Seat Status | `any_override`, `most_common_reason`, `adjusted_change`; long status choices | `day1_override_baseline` (auto); `honest_audit_decision`; status Official, Adjusted or Withdrawn | No stepping-in answer: DR2 is retired (HK-75). The Day 1 count comes from D1V3 (A13). Adjusted needs a new card version later than the one tested (L22) |
| M5-I Coach Confirmation | Our 12 checks | His 10: seats_are_roles, one_owner_per_step, limits_clear_and_measurable, escalation_is_a_condition, outcome_owner_on_each_card, handover_chosen_well, seat_told_out_loud, seat_decided_without_owner (pass or flag), overrides_logged_as_facts (pass or flag), result_matches_log | His checks, each with his evidence fields; the coach's prompts sit beside the check whose evidence they name. Coach records saved against the draft's checks stay as they were (nothing is deleted) |

The start gate (DR1) reads his fields: a limit form, the owner's name crossed out, one willing person, the card's seat holder and the seat holder told out loud. The empty chair left with his card.
