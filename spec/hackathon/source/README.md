# Client source files: the Hackathon specification

These files come from the client's "Hackathon Design" Google Drive folder (shared 29 November 2026, last changed 2 December 2026) and the Master Worksheet List PDF. They are the source of truth for the Hackathon app. **Never edit them by hand.** When the client sends a new version, replace the file, run `npm run hk:import`, and review the diff it reports.

| File | Client name | What it holds |
| --- | --- | --- |
| `freedom_sequence_worksheet_spec.json` | Deliverable 1 | All 25 built worksheets (flagship D1V1 to D3V5, Bonus 1 and 2): fields with kind, data type, required, private, rule text, scan_for_flags, skip_verdict; calculations; custom flags (with the original JavaScript in `custom_logic_source`); blocking rules; export format. Shared flags and privacy rules at the top. |
| `mission_worksheet_crosswalk_M1-M4.json` | Deliverable 2 | The 30 Mission 1 to 4 records, field by field, with their worksheet targets and a status (MATCH, RENAMED, TYPE_DIFF, CHOICES_DIFF, GRANULARITY_DIFF, WS_CALC, APP_DERIVED, GAP, DIAMOND_ONLY, NEW_RECORD, DROPPED). Gaps G1 to G17, decisions DEC-1 to DEC-6, defaults DEF-1 to DEF-4. |
| `new_record_specs_M1E_scorecard.json` | Deliverable 3 | M1-E Scan Plan (rules E1 to E9) and the reusable scorecard (stages baseline, checkpoint_1 to 3; rules S1 to S10; stage limits; rubric; evidence targets). Open points D3-1 to D3-4. |
| `coach_confirmation_records_M1-M4.json` | Deliverable 4 | Coach records M1-F, M2-G, M3-H, M4-H: common fields, checks (pass/fix or pass/flag), rules K1 to K11, the submission interface. Open points D4-1 to D4-4. |
| `app_rules_M1-M4.json` | Deliverable 5 | 82 app rules with IDs (P, L, V, R, S, F, A, U), enforcement (block, warn, show, system, view) and status (Source, Confirmed, Default, Developer). Mission states, prerequisite matrix, privacy matrix. Open points D5-1 to D5-6. |
| `HANDOVER_Pass2_Bonus2_done.md` | Handover note | Scope (Missions 1 to 4 now), decisions made, the Mission-to-worksheet crosswalk, open conflicts for Missions 5 to 9. |
| `Master_Worksheet_List.pdf` and `MASTER_WORKSHEET_LIST.md` | Master Worksheet List | Every Hackathon record M1 to M9 and how it maps to the flagship and bonus worksheets. The `.md` is a transcription. |
| `bonus3/` | Bonus 3 | The five Bonus 3 worksheets (HTML), for Mission 5. Received 4 December 2026. |
| `app_rules_M5-M9.json` | Deliverable 5, Missions 5 to 9 | 81 rules (P15 to P27, L18 to L53, V14 to V20, R8 to R10, S10 to S14, F12 to F17, A8 to A15, U5 to U7), prerequisites, states, money fields, flag words and open points D6-1 to D6-7. Received 8 December 2026. |
| `bonus4/`, `bonus5/`, `bonus6/` | Bonus 4, 5 and 6 | Five worksheets each (HTML), for Missions 6 and 7, 8, and 9. Received 5 to 7 December 2026; each folder's README has the hashes. |
| `mission_records_field_dictionary_M5-M9.json` | Field dictionary, Missions 5 to 9 | 43 records and 463 fields (M5-A to M9-M), from the 'Worksheets (database-ready)' tables of his Mission 5 to 9 files; records without field lists (M6-I, M9-K, M9-L, the coach records); gaps G-a to G-l. Received 14 December 2026 (SHA-256 `5627b749b5157723062dac8677e4e4f5765ef9415fb7440bc0a52176f76ec76c`). |
| `coach_confirmation_records_M5-M9.json` | Coach records, Missions 5 to 9 | M5-I, M6-J, M7-J, M8-H and M9-N: 61 checks, rules K1 to K16, open points D7-1 to D7-3. Received 14 December 2026 in his folder "App and Build Rules - M5 to M9" (SHA-256 `a5951a5f5cf0d4d0fe10c33ddffb0715c5af066f2303c0b425c84b83c68bed62`). |
| `client-scripts/` | His scripts | The scripts that wrote his Mission 5 to 9 files. Never run them. |

Not here: the client's **Mission 1 to 9 files** (session scripts) and the **Codex R1** (Hackathon rules).

His Drive folder "App and Build Rules - M5 to M9" (14 December 2026) is his current set for Missions 5 to 9 (HK-72). Its spreadsheets (`app_rules_M5-M9.xlsx`, `mission_records_field_dictionary_M5-M9.xlsx`, `coach_confirmation_records_M5-M9.xlsx`) are views of the JSON files here and were checked against them; they are not kept. The folder has no rules JSON: its rules spreadsheet matches `app_rules_M5-M9.json` row for row.

Priority when sources disagree (the client's own order): the client's confirmed decisions, then the Codex R1, then the Mission files and scripts, then the worksheets.
