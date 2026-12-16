# Mission 6 (Truth): his records against the Bonus 4 worksheets

Not the client's files. `crosswalk_M6.json` maps every field of his Mission 6 records (`mission_records_field_dictionary_M5-M9.json`, 14 December 2026) to the Bonus 4 worksheet field it matches: B4L1 (One Flow, One Truth), B4_D3V1 (Step 4: Know Your Number) and B4L3 (Hidden Costs and the Business Energy Audit). He had no Bonus worksheets, so he made no crosswalk (his gap G-k). The file is in the shape of his Missions 1 to 4 crosswalk and uses his status words. Where the worksheet's words do not fit his field, or there is no worksheet field, `label` gives the app's words.

`check_crosswalk_M6.py` checks that every field is mapped or marked, every worksheet target exists, nothing HK-69 drops is mapped and his money fields are private. Run it after any change:

```
python3 spec/hackathon/derived/M6/check_crosswalk_M6.py
```

The import (`npm run hk:import`) reads the crosswalk, hashes it with the client's files and fails if a target does not resolve.

## His dictionary wins

What the app stores is his. Where the worksheet differs:

| His field | The worksheet | The app |
| --- | --- | --- |
| M6-A `start_event`, `end_event` | B4L1 asks where the kept flow starts and ends, once | His: one per candidate, with the worksheet's flags |
| M6-A `stabilised_basis`, `stabilised_evidence_note` | Not there | His fields. A basis is needed when "stabilised" is Yes (L26); "Other evidence" needs its note, and the coach decides (F14) |
| M6-A `m4_flow_ref` | Not there | A link to the Mission 3 Flow Choice, for the candidate that is the flow Mission 4 tested (HK-76) |
| M6-B Expected Figure | B4L1 section 3: written on paper | Not built (HK-59, HK-69). The mission shows the worksheet's own guidance, with Mission 7 for its "Lesson 5" |
| M6-C `real_instance`, `completed` | Not there | His. F13: a real instance; not completed, the coach decides (F14) |
| M6-C `prove_it_asked` | My business partner, A trusted person, Only myself | His choices: Trusted person, Coach, Self only |
| M6-D `point`, `real_date` | Five fixed rows, and one date field per point that may say "not proven" | His: a point and a real date on each row, each point once. A date is proven only with its document (L27) |
| M6-E `chosen_moment` | The order comes in, The invoice goes out, The payment lands, The work is delivered | His: Order, Invoice, Payment, Delivery |
| M6-E `earned_date`, `books_date`, `recorded_before_earned`, `gap_days` | `revgap` from the typed dates | Worked out from instance 1's points, as `revgap` does (L28, A10) |
| M6-E `private_line` | Yes, No or Not proven yet, then where | His one private line (owner and coach) |
| M6-F `linked_event_id`, `linked_run_id`, `linked_override_id` | One free-text source | His three links (A11) |
| M6-F `where_in_accounts` | "I don't know" | His "Don't know" |
| M6-F step-ins | `owner_stepin_count` and `owner_stepin_hours`, typed | The count is summed from M3-F, M4-E and M5-F; the hours are the owner's estimate, never priced (A12, HK-76) |
| M6-G zones | A choice of 0 to 5 | His whole number 0 to 5 |
| M6-H `decision_type`, `inside_seat_limit` | "without revising the price", "No Seat Card existed" | His: "without revising price", "No card existed" |
| M6-H `judged_note_check` | One closing statement for the sheet | His: a tick on each decision |

The worksheets' own fields that his records do not keep are listed in the crosswalk's `worksheet_only_fields`.

## Rules the build needs that he does not state

These are HK-76 in `docs/hackathon/DECISIONS.md`, a default:

- The candidate whose name is the Mission 3 flow's is the flow Mission 4 tested. If that test did not hold, it starts as not stabilised, and "stabilised" on it needs other evidence.
- A date counts as proven only with Yes, the kind of document and its number. "After the session" is a later day (India time) than the point was first saved.
- The moment's dates come from instance 1. An instance is on file (P20) when it is ticked as real and its five points are there.
- The standby week is offered, and allowed, only when no candidate passes its three tests (S10).
- B4L1's and B4L3's hints run on his records, read in the worksheet's names. B4_D3V1's do not, because the dates are held one per point.
