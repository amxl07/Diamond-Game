# Mission 7 (Freeze): his records against the Bonus 4 worksheets

Not the client's files. `crosswalk_M7.json` maps every field of his Mission 7 records (`mission_records_field_dictionary_M5-M9.json`, 14 December 2026) to the Bonus 4 worksheet field it matches: B4L4 (Reports Versus Reality) and B4L5 (Freeze the Baseline). He had no Bonus worksheets, so he made no crosswalk (his gap G-k). The file is in the shape of his Missions 1 to 4 crosswalk and uses his status words. Where the worksheet's words do not fit his field, or there is no worksheet field, `label` gives the app's words. `percent` marks a figure his dictionary keeps private as money (V14) that is a percentage: private, one decimal, and not rupees.

`check_crosswalk_M7.py` checks that every field is mapped or marked, every worksheet target exists, nothing HK-69 drops is mapped and his money fields are private. His money line names some fields by a word ("amounts", "gaps"), which the script reads as every money field of the record, or the fields that start with the word. Run it after any change:

```
python3 spec/hackathon/derived/M7/check_crosswalk_M7.py
```

The import (`npm run hk:import`) reads the crosswalk, hashes it with the client's files and fails if a target does not resolve.

## His dictionary wins

What the app stores is his. Where the worksheet differs:

| His field | The worksheet | The app |
| --- | --- | --- |
| M7-A `m6_instance_ref` | Not there | A link to the Mission 6 instance with the same order code (A11). L29: both Mission 6 instances must be in the set |
| M7-A `chosen_moment_proven` | The owner answers Yes or No | Worked out "from the proofs and M6-E": the document for the moment chosen in Mission 6 is given and is not "not proven" (HK-77) |
| M7-A `included` | "Yes" or "No: excluded for now" | His boolean: completed and the moment proven (L29, A10) |
| M7-A `exclusion_reason` | "Outside the boundary of my flow" | His "Outside the Engagement Boundary". "Other" is flagged to the coach (L30) |
| M7-A `note` | A note on each instance | His one note for the set |
| M7-B, M7-C `linked_ids` | One optional free-text source | His list of links (A11), one at least: a distortion to rows of M3-D, M4-E, M5-F, M6-F or M6-H; a leak also to the set's instances it appeared in |
| M7-C `dates` | Dates separated by commas | His list, kept as the worksheet's text so B4L4's hint can count the dates against the count |
| M7-C `instances_affected` | Typed | Worked out "out of the set": the instances of the set the leak links to (HK-77) |
| M7-C `incident_or_pattern` | Worked out ("Pattern" or "Incident (not ranked)") | His choice, Incident or Pattern, which must agree with the instances: one is an incident, two or more a pattern (HK-77) |
| M7-C `fix_parked_note` | Flagged for money and names | His flag words too: solution words, with B4L4's own instruction as the message (F12) |
| M7-D Impact Trace | The five questions on each leak's own row | His record: a row per pattern, linked to its leak; none for an incident |
| M7-E `hidden_costs_evidenced`, `hidden_costs_estimate_part` | Typed from the Lesson 3 record | Summed from M6-F's rupees, rows added in Mission 7 included. As in B4L5, the total includes the estimates, which are shown apart (HK-77) |
| M7-E `hidden_cost_coverage` | Typed, other choices | His choices; the owner answers, though his is marked auto: a hidden cost is not tied to an instance of the set, so the app cannot tell (HK-77) |
| M7-E `owner_hours_unpriced` | Typed | M6-F's step-in hours (A12) |
| M7-F `reported_npr` | Typed | Read from Day 1 (D1V3), read-only |
| M7-F `expected_npr` | Typed, with a tick that it was on paper first | Typed once from the paper written in Mission 6, never unsealed (HK-59, HK-69). It cannot be changed once saved. No tick: his records have none |
| M7-F `unsealed_timestamp` | Not there | Not built (HK-69) |
| M7-F `visible_reasons` | Free text | His links to rows of M7-B (A11) |
| M7-F `no_judgement` | B4L5's instruction beside the reflection | His tick |
| M7-G | Six rows named by their lesson | His six names; the app writes the six rows, each linked to the records it reviews |
| M7-H `freeze_declaration` | A tick | The sentence typed (DEC-3, L33) |
| M7-H `freeze_signature` | Not there | Not built (his own drop, G-b) |
| M7-H `correction_notes` | A table of notes after the freeze | His one list; each note dated by the server, added only after the freeze (L34) |
| M7-I `person_type` | "Other (not staff, not a coach)" | His "Other"; neither list holds staff or a coach (L36) |
| M7-I `questions_asked` | Optional | Required, as his |
| M7-I `shared_in_community` | "I have not posted my number" | His question the other way round, which must be No (F13). Not mapped, because the answers run opposite ways |

The worksheets' own fields that his records do not keep are listed in the crosswalk's `worksheet_only_fields`.

## Rules the build needs that he does not state

These are HK-77 in `docs/hackathon/DECISIONS.md`, a default:

- An instance of the set is the Mission 6 instance whose order code it has, ignoring case and spacing. Its moment is proven by the document for the moment chosen in M6-E.
- A leak's instances are the instances of the set it links to. One is an incident, two or more a pattern. The frequency rank is 1 plus the patterns with a higher count.
- The hidden costs are M6-F's rupees, estimates included and shown apart, as in B4L5. Their coverage is the owner's answer.
- The freeze also needs the stack's records from Mission 6 to be complete. It makes Mission 7's records read-only, and the Mission 6 records the number reads (the timeline, the moment, the hidden costs, the commercial decisions). A coach-directed reissue lifts it, and the next freeze is version 2.

If the two Mission 6 instances are no longer among the last five completed, his L29 cannot hold both ways. The app keeps both instances in the set, as L29 says, and the coach sees the set.
