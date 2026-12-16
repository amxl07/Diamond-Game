# Mission 9 (Climb): his records against the Bonus 6 worksheets

Not the client's files. `crosswalk_M9.json` maps every field of his Mission 9 records (`mission_records_field_dictionary_M5-M9.json`, 14 December 2026) to the Bonus 6 worksheet field it matches: B6L1 (Ideas and Principle Check), B6L2 (Initiative Statement and the gate), B6_D3V3 (Initiative Lock Sheet and Rollback Trigger Card), B6L4 (Window Rules, Progress Log and Strain Log), B6L5 (Pace Review and Result Record) and D3V5 (Diamond Interest). He had no Bonus worksheets, so he made no crosswalk (his gap G-k). The file is in the shape of his Missions 1 to 4 crosswalk and uses his status words. Where the worksheet's words do not fit his field, or there is no worksheet field, `label` gives the app's words. `app_fields` lists the app's own fields beside his, each with the rule that needs it.

`check_crosswalk_M9.py` checks that every field is mapped or marked, every worksheet target exists, nothing HK-69 drops is mapped and his money fields are private. The starting values are private (V14) but not rupees, so they are marked `not_rupees`. Run it after any change:

```
python3 spec/hackathon/derived/M9/check_crosswalk_M9.py
```

The import (`npm run hk:import`) reads the crosswalk, hashes it with the client's files and fails if a target does not resolve. HK-69 takes his M9-N `scorecard_confirmed` check out at import (no final scorecard, HK-65), and his `award_check_reviewed` is inactive (HK-63), so the coach sees eleven checks.

## His dictionary wins

What the app stores is his. Where the worksheet differs:

| His field | The worksheet | The app |
| --- | --- | --- |
| M9-A `principle_most_likely_broken` | "One improvement at a time" | His "One at a time" |
| M9-B `source_record` | Its own list | His choices, naming M7-C and M8-G |
| M9-C `stopped_by_question` | The question's words | Its number, 1 to 5 |
| M9-C `sheet_status` | Not there | Worked out: Go is "Can lock", Not yet is "Waiting" (L43) |
| M9-D the three numbers | Three fixed sets of fields (perf_, health_, learn_) | His row per number; the app writes the three rows, Performance, Health and Learning, each once |
| M9-D `starting_value` | A number | Private (V14), a number of any kind, never rupees |
| M9-D `starting_value_source` | A record | A record; "memory" is refused at submission and at the lock (F13) |
| M9-D `first_review` | Text | A day of the window, 1 to 10, never a date (A14) |
| M9-D `dated_notes` | One note box | A list of dated notes on each number, added only after the lock (L46) |
| M9-D `initiative_ref`, `anchor_ref`, `flow_ref`, `baseline_ref`, `seat_ref` | Text | Links: the statement, the locked Anchor version (M2-F), the flow kept in Mission 6, the frozen baseline (M7-H, cited and never recalculated, L48) and a Seat Card the owner picks (A11) |
| M9-D `lock_declaration` | A ticked sentence | The owner types it (DEC-3, L45); no signature (his drop) |
| M9-D `status` | Not there | Draft, Waiting (the gate said not yet) or Locked (HK-79) |
| M9-E `locked_with_sheet` | Not there | Written by the lock (L45) |
| M9-F `window_start` | Text | A date |
| M9-F `owner_stepin_definition` | Only an addition is typed | Prefilled; it may be added to, not weakened (HK-79) |
| M9-F `second_initiative_blocked` | Ticked | Always true (L47) |
| M9-G, M9-H `entry_id` | Not there | PL1, PL2 and SL1, SL2: row codes |
| M9-G, M9-H `entry_datetime` | Text | A date and time, typed in India time; the time the row was saved is kept beside it, and a later day is back-dated (F14) |
| M9-H `occurrence_count`, `once_or_pattern` | Worked out | Worked out: the running count of its category, a pattern from the third (A10) |
| M9-H `rollback_condition_met` | Not there | Checked against the card: for a trigger counted in entries, met when the category reaches its number; otherwise the pace review answers (HK-79) |
| M9-I `q1_strain_increased` | Yes or No with evidence | His answer from the Strain Log, in words |
| M9-I `q2_temporary_or_recurring`, `q3_...` | Adds "No strain to judge"; Yes or No | His two answers; his adds Partly (G-f) |
| M9-I `evidence_refs` | Text | Links to log entries (A11) |
| M9-J `per_number_rows` | A table typed per number | Worked out from three result rows (an app table): each locked number beside what was observed, its direction and whether it went as expected (L50) |
| M9-J `nothing_rewritten` | Ticked | Calculated: no version of the sheet or card after the lock (L50) |
| M9-M the questions | Adds "Not sure" | His Yes or No; all optional, never reviewed or scored (L53) |
| M9-M `contact_consent` | Not there | Nobody follows up unless it is ticked; the admin sees only those owners and the next step they chose (L53) |

The worksheets' own fields that his records do not keep are listed in the crosswalk's `worksheet_only_fields`.

## Rules the build needs that he does not state

These are HK-79 in `docs/hackathon/DECISIONS.md`, a default:

- The sheet and card lock together, with the statement and the gate they rest on, by the owner's typed sentence, once the baseline is frozen, the gate says go and both are complete. After it, a change is a dated note on a number, never an edit; an attempted edit is refused and kept for the coach.
- The window, the logs, the pace review and the result open only after the lock (P25). The window is 7 days until the owner chooses 7 to 10.
- After a "not yet" gate, the mission is complete with the ideas, the statement and the gate; the sheet waits.
- A standby week in Mission 9 extends the window, so it is offered once the window has started (S10).
- The owner's step-in definition is prefilled with the app's words, "Stepping back into the work this initiative hands to a seat.", until the client gives his.
