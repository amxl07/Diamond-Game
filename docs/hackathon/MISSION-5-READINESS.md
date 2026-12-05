# Mission 5 (Chair): what arrived and what is still needed

> **Update, 5 December 2026:** the Mission 5 draft made from Bonus 3 is approved, and every question below is answered. See `DECISIONS.md` (section Mission 5) and `spec/hackathon/drafts/M5/`. Build with `prompts/hackathon/08a-mission-5.md`.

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
