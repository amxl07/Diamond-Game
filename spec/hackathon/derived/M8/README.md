# Mission 8 (Cadence): his records against the Bonus 5 worksheets

Not the client's files. `crosswalk_M8.json` maps every field of his Mission 8 records (`mission_records_field_dictionary_M5-M9.json`, 14 December 2026) to the Bonus 5 worksheet field it matches: B5L1 (Activity Inventory and Loop Choice), B5_D3V2 (Step 5: Keep the Rhythm), B5L3 (Deviation Log), B5L4 (Rhythm Observation Cycle) and B5L5 (Founder Dependence Profile). He had no Bonus worksheets, so he made no crosswalk (his gap G-k). The file is in the shape of his Missions 1 to 4 crosswalk and uses his status words. Where the worksheet's words do not fit his field, or there is no worksheet field, `label` gives the app's words. `app_fields` lists the app's own fields beside his, each with the rule that needs it.

`check_crosswalk_M8.py` checks that every field is mapped or marked, every worksheet target exists, nothing HK-69 drops is mapped and his money fields are private (his money list names none in Mission 8). Run it after any change:

```
python3 spec/hackathon/derived/M8/check_crosswalk_M8.py
```

The import (`npm run hk:import`) reads the crosswalk, hashes it with the client's files and fails if a target does not resolve. HK-69 takes his two M8-H notes about Checkpoint 3 and P5 out at import.

## His dictionary wins

What the app stores is his. Where the worksheet differs:

| His field | The worksheet | The app |
| --- | --- | --- |
| M8-A `moves` | "None of these" | His "None" |
| M8-A `kept` | "Earns a loop" or "Leave it alone" | His boolean, worked out (A10) |
| M8-A `anchor_link`, `link_ref` | Where it sits, and a few words | His choices (M4-G, M5-C, M7-C, Other) and the few words. L38's link to the frozen workflow or a Seat Card is the choice (HK-78) |
| M8-B the three loops | A version picked per loop | One record of three loops, versioned as a whole, as the Seat Cards are (A9, HK-78) |
| M8-B `correction_steps`, `evidence_items` | One per line | His lists, kept as the worksheet's lines; two at least each (L37) |
| M8-B `owner_may_step_in_earlier` | "I will not step in earlier than my escalation condition says" | His question the other way round, which must be No (F13). Not mapped, because the answers run opposite ways |
| M8-B `numbers_count`, `vague_words_found`, `status` | Not there | Worked out: the numbers (two at least, L37), his vague words, and Draft, Presented, In use or Revised when the record is read (HK-78) |
| M8-B `seat_card_ref` | A few words | A link to a Seat Card (A11) |
| M8-B `revision_reason` | Typed for version 2 or later | Written by a revision during the window, with its date (L39) |
| M8-C | One presentation of all three loops, optional | His row per loop: presented with its date and what the team said, or not presented with a note (HK-64). The note is an app field |
| M8-D `planned_runs_per_loop` | One number per loop | His one number for every loop, 3 or more (S13) |
| M8-D `owner_involvement_definition` | Only an addition is typed | Prefilled with his definition; it may be added to, not weakened (HK-78) |
| M8-E `loop_id` | "Loop 1" to "Loop 3" | A link to the loop L1 to L3 (A11) |
| M8-E `lcr_version` | Typed | The version in force when the row was saved (L39) |
| M8-E `observed_at` | Text | A date and time, typed in India time; the time the row was saved is kept beside it, and a later day is back-dated (F14) |
| M8-E `agreed_time`, `time_taken`, `within_agreed_time` | Two numbers and a unit | The agreed time copied from the loop's version, the time taken as a number in the loop's unit, and within it always worked out (HK-70) |
| M8-E `escalated_by_condition` | Three answers | His Yes or No, asked only when escalated |
| M8-E `owner_reason` | "Low confidence in the person" | His "Low confidence" |
| M8-E `closed` | Worked out | Worked out: within the agreed time and evidence attached (L40) |
| M8-F the counts | A table typed per loop | Counted from the Deviation Log, beside the runs the owner types per loop (app fields, HK-78) |
| M8-F `compared_with_baseline` | Day 1 and Bonus 3 counts typed | Read from D1V3 and the Mission 5 handover test (M5-H) |
| M8-F `summary_statements` | Three to five lines; a line with no count blocks | His three to five lines; a line with no count is flagged, never blocked (his flag words) |
| M8-F `quiet_loop_check` | One answer per loop | His one answer for the quiet loops |
| M8-G `cost` | Three Yes or No answers | His one multi-select, read as the three for B5L5's calculation |
| M8-G `escalation_triggers_into_seat` | Typed | Counted from the Seat Cards (M5-C) and the loops (M8-B) that escalate to the seat (HK-78) |
| M8-G `evidence_links`, `linked_ids`, `seat_card_ref` | Words | Links to touchpoints, deviations, overrides, events and Seat Cards (A11) |
| M8-G the Day 1, Mission 5 and window counts | Typed | Read from D1V3, M5-H and M8-F, read-only (L42) |

The worksheets' own fields that his records do not keep are listed in the crosswalk's `worksheet_only_fields`.

## Rules the build needs that he does not state

These are HK-78 in `docs/hackathon/DECISIONS.md`, a default:

- L38's link is the anchor choice: one chosen activity at least is the frozen workflow or a Seat Card.
- The three loops are one record, versioned as a whole. From the window's start (M8-D) a change is a revision: a new version with a dated reason, never a plain edit, and each deviation keeps the version it was logged against.
- Each loop has a presentation row; his presentation answers are asked only of a presentation, and a loop not presented has a note.
- The owner counts each loop's runs. A loop with fewer runs than planned needs a standby week or a note to the coach (P23), and a standby week is offered only when a loop ran fewer than three times (S10). An empty Deviation Log is valid.
- The owner involvement definition is prefilled and may be added to, not weakened.
