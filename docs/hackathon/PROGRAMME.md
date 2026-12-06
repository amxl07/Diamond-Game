# The Be The Rod Hackathon: what the app serves

Read this before any Hackathon work. It explains the programme in plain words. The exact rules are in `spec/hackathon/source/` (the client's files) and in `DECISIONS.md` (defaults for what is still open).

## Where the Hackathon sits

The Freedom Sequence takes an owner-operator from being the only person who can run the business to a business that runs while they are away. Every offer teaches the same six steps: **find your Anchor, fix the Flow, seat the Authority, know your Number, keep the Rhythm, grow without breaking.**

| Offer | Length | What the owner does | App |
| --- | --- | --- | --- |
| Flagship | 3 days, 15 videos | Fills 15 worksheets (D1V1 to D3V5), downloads each as a PDF and submits it in the Community | Standalone HTML worksheets (exist) |
| Bonus courses | Self-paced, 6 courses of 5 lessons | Deeper worksheets per step (B1 and B2 built; B3 to B6 postponed) | Standalone HTML worksheets (exist) |
| **Hackathon (Silver)** | **About 90 days** | **Nine missions, each confirmed by a coach before the next opens; three checkpoints; weekly Inner Circle call; weekly check-in** | **This build** |
| Diamond Game | 12 months, renewable | Seven seals, Evidence Ledger, Business NPR chain with CA statements | Built: this repository |

Diamond asks for a completed Hackathon with quality evidence, or a 20-minute fit call, plus the authority to move decisions in the business (D3V5).

## The nine missions

Dates never open or close a mission (rule P1). The month grouping below is the pace the cohort calendar suggests.

| Month | Mission | Step | What it is for | Records |
| --- | --- | --- | --- | --- |
| 1: seeing what is real | 1. Mirror | P1 Anchor | Face what is real before you fix anything | M1-A to M1-E, coach M1-F |
| 1 | 2. Anchor | P1 Anchor | Turn contradictions into the one sentence that explains the rest | M2-A to M2-F, coach M2-G |
| 1 | 3. Trace | P2 Flow | Follow one real order and see where you step in. **Checkpoint 1** | M3-A to M3-G, coach M3-H |
| 2: building what holds | 4. Prove | P2 Flow | A fix is only a fix once real work has tested it | M4-A to M4-G, coach M4-H |
| 2 | 5. Chair | P3 Authority | Authority belongs to the chair, not the person | M5-A to M5-H, coach M5-I |
| 2 | 6. Truth | P4 Number | Learn what you actually earned and where it leaks. **Checkpoint 2** | M6-A to M6-I, coach M6-J |
| 3: knowing, keeping and growing | 7. Freeze | P4 Number | Freeze your number so you cannot quietly rewrite it | M7-A to M7-I, coach M7-J |
| 3 | 8. Cadence | P5 Rhythm | Build the rhythm that catches drift before you do | M8-A to M8-G, coach M8-H |
| 3 | 9. Climb | P6 Grow | Grow one step, locked, proven and calm. **Checkpoint 3**, award check, Diamond interest | M9-A to M9-M, coach M9-N |

**Scope now: Missions 1 to 5**, the Day 1 inputs and Checkpoint 1. Mission 5 is built from the draft the client approved on 5 December 2026 (`spec/hackathon/drafts/M5/`). Missions 6 to 9 wait for the client's Mission files (see `MISSIONS-5-9.md`).

## People

- **Owner**: the business owner. Writes every Mission record. Types the Anchor and every declaration. Nobody else names the Anchor, and no AI tool touches owner text (Silver stays manual, V6).
- **Coach**: assigned to the owner. Writes one coach confirmation record per submission. Sees the owner's private fields (V8). Never edits owner records.
- **Administrator**: not defined by the client (D5-4). This build: enrols owners and coaches, runs cohorts and their calendar, issues awards, exports. Sees statuses; opening content is logged.
- **Community**: the client's LMS where the live calls and posts happen. Owners reach the app from a link there. **No owner data flows from the app to the Community** (V3).

## How a mission moves

```
Locked --(previous coach record Confirmed)--> Open --(owner submits; completeness passes)--> Submitted
Submitted --(coach: no fix)--> Confirmed --> next mission Open
Submitted --(coach: fix or flag + feedback)--> Needs resubmission --(owner fixes marked items, within 7 days)--> Resubmitted
Resubmitted --(coach: no fix)--> Confirmed
Resubmitted --(coach: still a fix)--> Needs resubmission (final): next mission stays locked (D4-2)
```

- Submitted work is read-only while under review (L15, D5-3).
- One resubmission per mission (R1). Each submission gets its own coach record (R3).
- Missions 3 and 4 allow one standby week each: an extra 7-day practice period the owner asks for with a note. Never a penalty, never fewer than 3 real runs (S1 to S9).
- An honest result (Not yet clustered, Did not hold, a failure note) is not a fix on its own (K7). Coaches review evidence, not whether the result was good.

## The week

- Daily: the owner's fixed 20-minute slot (D2V5), logging as things happen.
- Weekly: the Inner Circle call (live, outside the app) and a weekly check-in in the app (HK-1, proposed): owner-only fires this week, owner overrides this week, slot days kept, one need from the coach.
- When a mission is complete: submit. Coach target: review within 3 working days (HK-2, shown, never enforced).

## Checkpoints and scores

One reusable scorecard, four stages: **baseline** (Day 1), **checkpoint_1** (end of Mission 3), **checkpoint_2** (Mission 6), **checkpoint_3** (Mission 9, the "final scorecard"). Six parameters scored 0 to 5, total out of 30:

P1 Anchor quality and evidence · P2 MVW quality and test · P3 Authority architecture · P4 Profit visibility evidence · P5 Performance review and action closure · P6 Growth gate and rollback logic

The owner self-rates, the coach confirms, the evidence decides any disagreement; the agreed score is the result. Stage limits block impossible scores (P2 above 2 at Checkpoint 1; P4 above 2, P5 and P6 above baseline at Checkpoint 2; any 5 at Checkpoint 3). A score of 3 or more needs an evidence link at checkpoints.

## Recognition

The **Axis Finisher Award**, issued by the Community, for finishing all nine missions with real evidence. It rests on completion, not on a perfect result. "Day 90" is only an award name; there are no Day 30, 60, 90 or 180 scorecards (U4). The eligibility check (M9-L) is on hold with the client.

## Words the app must use

- "Community", never "Hub" (U1). "The gate", never "Admission Gate".
- Approved names exactly (U2): Seat Cards, Loop Control Record, Failure Group, Pain Scan, Goal Card, Person Register, Engagement Boundary, 5-Why Ladder, Workflow Map, Execution Event, Minimum Viable Workflow, Version A/B, Five Questions, Handover Checks, Test Log.
- Illustrative cases are always labelled illustrative. No fees, and no profit or date promises (U3).
- Checkpoints 1, 2 and 3 only (U4).
- Ground rules: facts, not faults; describe the seat, not the person; staff names only in private fields; money figures stay private; everything is confidential by default.
- Flag messages describe the writing, never the person (F6).
