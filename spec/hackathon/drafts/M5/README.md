# Mission 5 (Chair): approved draft specs

**Approved on 5 December 2026.** These are not the client's own files: they were written on 4 December 2026 from the Bonus 3 worksheets, because no Mission 5 file was available, and approved as drafted. Open points M5-Q1 to M5-Q12 are decided: each carries its `decision` in `app_rules_M5.draft.json`, the crosswalk's `decisions` lists them, and `docs/hackathon/DECISIONS.md` has them under Mission 5. Rules that were Default are now Confirmed. The readable version, with the 12 decisions for the client, is the doc "Mission 5 (Chair): draft specification for approval".

| File | Shape of | Holds |
| --- | --- | --- |
| `mission_worksheet_crosswalk_M5.draft.json` | `mission_worksheet_crosswalk_M1-M4.json` (Deliverable 2) | Records M5-A to M5-H (109 fields) and M5-I; gaps G18 to G26; worksheet-only fields |
| `coach_confirmation_record_M5.draft.json` | `coach_confirmation_records_M1-M4.json` (Deliverable 4) | M5-I: 12 checks with criteria, evidence and hints; its fields |
| `app_rules_M5.draft.json` | `app_rules_M1-M4.json` (Deliverable 5) | 26 rules (P15 to P18, L18 to L25, A8 to A14, S10, S11, F12 to F14, V14, U5); open points M5-Q1 to M5-Q12 |

The client's status words apply: **Source** means stated in Bonus 3 or the Master Worksheet List; **Default** means proposed, pending the client. Two keys are new and not in his format:

- `label_proposed`: a label for a field that has no worksheet source.
- `table_proposed`: the row table a field belongs to, where its only worksheet target sits in another table. This is for B3L3's answers, which go on each Seat Card.

## Rule IDs (HK-58, 15 December 2026)

The client's own rules for Missions 5 to 9 (`spec/hackathon/source/app_rules_M5-M9.json`) rank above these drafts. The app uses his rule IDs: each draft rule maps to his rule with the same meaning, or stays as DR1 to DR4 where his rules have none (the table is at the end of `docs/hackathon/MISSION-5-READINESS.md`). These files keep the draft's own IDs.

## His records replace the crosswalk and the coach record (HK-71, 16 December 2026)

The client's field dictionary and coach records for Missions 5 to 9 (14 December) rank above these drafts. `import-spec.mjs` reads his files for Mission 5's records and M5-I, with `spec/hackathon/derived/M5/crosswalk_M5.json` for the worksheets' words. Of these drafts it still reads only `app_rules_M5.draft.json`, for DR1 to DR4. The crosswalk and the coach record stay here as history: nothing is deleted. The differences are listed in `docs/hackathon/MISSION-5-READINESS.md`.

## Checked

- `tools/check_m5_drafts.py` passes:
  - every worksheet target resolves in `spec/hackathon/derived/bonus3_worksheet_spec.derived.json` or Deliverable 1 (D1V3);
  - every `mission_type` is one `import-spec.mjs` can read;
  - every coach check cites a real field;
  - every Bonus 3 field is carried or listed as worksheet-only;
  - no rule ID collides with Missions 1 to 4.
- The repo's own `scripts/hackathon/import-spec.mjs` was run over a scratch copy with these files merged in, and with `'M5-I': 'D4'` added to `DIRECT`. Result: 39 records, no missing worksheet targets. The rule matrix gains 26 rules, 7 of which block (P15, P16, P17, L18, L20, L24, V14).

## Next

Build Mission 5 with `prompts/hackathon/08a-mission-5.md`, after Phase 6a. If the client later sends his own Mission 5 files, they go in `spec/hackathon/source/` and win over these; list the differences first.
