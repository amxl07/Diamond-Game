# Hackathon build kit: how to use it

This kit adds the Be The Rod Hackathon to the diamondGame repository with Claude Code. It goes with the doc "Be The Rod Hackathon: programme design and build plan".

## What is in it

| Path | What |
| --- | --- |
| `spec/hackathon/source/` | The client's files from the Hackathon Design folder (Deliverables 1 to 5, the handover note) and the Master Worksheet List (PDF and a Markdown transcription). Never edit these. |
| `docs/hackathon/PROGRAMME.md` | The programme in plain words, for Claude Code and for you. |
| `docs/hackathon/ARCHITECTURE.md` | Where everything goes in the repository, the tables, sign-in, flags, tests. |
| `docs/hackathon/DECISIONS.md` | Every decision the build follows (all decided on 5 December 2026), with its setting key. |
| `docs/hackathon/DECISION-LOG-2026-12-05.md` | Why each decision was taken, the research behind it, the privacy notice and the email texts, and the inputs still needed. |
| `docs/hackathon/ACCEPTANCE.md` | Rule-ID tests and end-to-end scenarios that define done. |
| `docs/hackathon/MISSIONS-5-9.md` | What is known about Missions 5 to 9, and the open conflicts. |
| `docs/hackathon/REVIEW-2026-12-04.md` | The review of Phases 0 to 5, with the fixes Phase 6 starts with. |
| `docs/hackathon/MISSION-5-READINESS.md` | What Bonus 3 holds and how it maps to Mission 5 (its questions answered on 5 December 2026). |
| `docs/hackathon/MISSIONS-6-9-READINESS.md` | What the client sent for Missions 5 to 9 (5 to 14 December), the record map, decisions HK-57 to HK-72, and his answers of 12 December. |
| `spec/hackathon/source/bonus3/` to `bonus6/` | The client's Bonus 3 to 6 worksheets (HTML). Never edit these. |
| `spec/hackathon/source/app_rules_M5-M9.json` | The client's rules for Missions 5 to 9. Never edit it. |
| `spec/hackathon/source/mission_records_field_dictionary_M5-M9.json` | The client's records and fields for Missions 5 to 9 (14 December). Never edit it. |
| `spec/hackathon/source/coach_confirmation_records_M5-M9.json` | The client's coach records for Missions 5 to 9 (14 December). Never edit it. His scripts in `spec/hackathon/source/client-scripts/` are never run. |
| `spec/diamond/source/2026-12-09-six-bonuses/` | The client's plan to rebuild the Diamond Game on the Hackathon's records. For discussion only: nothing in the kit builds it. |
| `spec/hackathon/derived/` | Specs read from the client's files by a script, until the client sends his own. |
| `spec/hackathon/drafts/M5/` | The Mission 5 specs (crosswalk, coach record M5-I, rules), approved on 5 December 2026. |
| `packages/hackathon/src/config/settings.js` | The settings, already matching `DECISIONS.md` (the settings test is green). |
| `prompts/hackathon/00-start-here.md` | The master prompt. Paste it at the start of every session. |
| `prompts/hackathon/01` to `10d` | One prompt per phase. From Phase 6 the order is `07`, `07b`, `07a`, `08a`, then `09`, `09a`, `09b`, `10a`, `10b`, `10c`, `10d`. `10-method-missions-6-9.md` is the method each mission prompt follows, not a session of its own. |

## Steps

Phases 0 to 7 (Mission 5), 8 (`09`, the client's rules for Missions 5 to 9), 8a (`09a`, the Bonus 4 to 6 worksheets), 8b (`09b`, his field dictionary and coach records) and 9 for Missions 6 to 8 (`10a` to `10c`) are done. While there are no real users, every phase goes straight to `main` and is tested on the live site and its database (HK-39).

1. **Each phase is one Claude Code session on `main`.** In order:
   - `09-client-rules-m5-m9.md`: the client's rules for Missions 5 to 9; Mission 5 takes his rule IDs.
   - `09a-bonus4-6-worksheets.md`: the Bonus 4 to 6 worksheets in the engine.
   - `09b-client-records-m5-m9.md`: his field dictionary and coach records; Mission 5 in line with them.
   - `10a-mission-6.md`, then `10b-mission-7.md`, `10c-mission-8.md` and `10d-mission-9.md`: each maps his fields to the worksheets, then builds the mission from his files. Each follows `10-method-missions-6-9.md`.
2. **In every session,** paste: "Read prompts/hackathon/00-start-here.md and follow it as your instructions for this session. Then do the phase in prompts/hackathon/<file>."
3. **When it reports green and pushed,** check the phase's "Done when" on the live site, then type `/clear` before the next phase.
4. **Before Part D,** set in Vercel (Production): `RESEND_API_KEY`, `HK_MAIL_FROM`, `HK_SUPPORT_EMAIL` and `APP_URL`.
5. **When the client changes a file in his Drive folder "App and Build Rules - M5 to M9",** put the new JSON in `spec/hackathon/source/`, run `npm run hk:import`, and ask Claude Code to list what changed before changing code (HK-72).
6. **Before the first real cohort enrols,** erase the test people and switch HK-39 back to branches and previews.

## Tips

- If a phase runs long, ask Claude Code to stop at a green point, commit, and continue in a new session with the same phase prompt plus "continue from PROGRESS.md".
- Review the generated `docs/hackathon/RULE-MATRIX.md` after each phase: it is the quickest way to see what is covered, and a good thing to show the client.
- When the client revises a JSON file, replace it in `spec/hackathon/source/`, run `npm run hk:import`, and ask Claude Code to explain the diff before changing code.
