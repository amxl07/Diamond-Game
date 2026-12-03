# Handover: Pass 2 Bonus 2 finished, Hackathon app spec chat next

## Status
- 25 worksheets built (simulated-browser tests only, never a real browser): Pass 1 (15), Bonus 1 (5), Bonus 2 (5).
- Bonus 2: B2L1 Flow Choice, B2L2 Workflow Map and Execution Events (one PDF per order), B2L3 Bottleneck Note, B2_D2V3 Fix the Flow (D2V3 extended, Lesson 4), B2L5 Test Log and Result. All approved.
- D3V4 and D3V5 (Pass 1) were built but never formally approved. D3V5 choices still pending.
- Bonus 3 to 6: NOT started. Postponed by the owner until after the Hackathon app (Missions 1 to 4).

## Decisions made in this chat (keep)
- Test window default 7 days, extendable to 10 (Bonus sheets). Missions already use 7.
- Minimum 3 real runs for a test log; fewer shows a warning, and a freeze is not possible.
- Rescues escalated by the stated condition are not counted as rescues.
- Result = Held (3+ runs, zero breaks), Did not hold, or Too few runs to say. Freeze only on Held. Failure note always allowed.
- B2L5 has Save progress file and Load progress file (JSON, no validation on save; calculated fields are not saved and must be recalculated after load).
- Event ID format O1-E1 (order, event). Failure Group IDs G1, G2. Field `bottleneck_status` (not `status`: `status` clashes with the page message element id).
- Stages list everywhere: Enquiry, Quotation, Approval, Delivery, Invoicing, Payment, Other step.
- Engine additions: column option "aux" (auto-filled id column does not count as row data).
- Logos: the kit zip had no logos folder; builder/logos was rebuilt from the images embedded in finished files.

## Hackathon decisions (new)
- The Hackathon app does NOT need standalone downloadable PDF worksheets. It needs a machine-readable spec.
- Scope for now: Missions 1 to 4 only.
- Holds LIFTED for Missions 1 to 4: (a) coach confirmation records, (b) the field dictionary. Still on hold: system award record (M9-L), Bonus 1 script trim.
- Build only the new Mission pieces: M1-E Scan Plan, and one reusable checkpoint scorecard (M3-G, M6-I, M9-K).
- Mission-to-worksheet crosswalk: M1 = B1L1, B1L2, B1L3 (+ M1-E new). M2 = B1L4, B1_D2V2. M3 = B2L1, B2L2, B2L3 (+ M3-G new). M4 = B2_D2V3, B2L5.

## Open conflicts in the Mission files (undecided, mostly for Missions 5 to 9)
1. "Hub" / "Witness Leader Hub" in Mission files (M6 to M9): owner rule is "Community". 2. "Admission Gate" in M9-C: approved wording is "the gate". 3. "Six-month review" in M9: owner rule is no Day 180. 4. M7-E NPR wording "pending": formula now confirmed. 5. M3 script says group_id: becomes failure_group_id (applies to M1 to M4 scope). 6. M5 "[Diamond line pending]". 7. Bonus 3, 5, 6 scripts say 10, 10, 30 days: align to 7.

## Files
builder/ (mk.py engine, one build script per worksheet, logos/), html/ (25 worksheets).
Build: `python3 <script>.py` writes to /mnt/user-data/outputs (or $OUT).
