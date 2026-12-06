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
| `spec/hackathon/source/bonus3/` | The client's Bonus 3 worksheets (HTML). Never edit these. |
| `spec/hackathon/derived/` | Specs read from the client's files by a script, until the client sends his own. |
| `spec/hackathon/drafts/M5/` | The Mission 5 specs (crosswalk, coach record M5-I, rules), approved on 5 December 2026. |
| `packages/hackathon/src/config/settings.js` | The settings, already matching `DECISIONS.md` (the settings test is green). |
| `prompts/hackathon/00-start-here.md` | The master prompt. Paste it at the start of every session. |
| `prompts/hackathon/01` to `08a` | One prompt per phase. From Phase 6 the order is `07`, `07b`, `07a`, `08a`. |

## Steps

Phases 0 to 6 are done, and Phase 6b Parts A to C. While there are no real users, every phase goes straight to `main` and is tested on the live site and its database (HK-39).

1. **Each phase is one Claude Code session on `main`.** In order:
   - `07b-phase-6b-notices-and-pilot.md`, Part D only: the pilot on the live site.
   - `07a-bonus3-worksheets.md`: the Bonus 3 worksheets in the engine.
   - `08a-mission-5.md`: Mission 5 from the approved draft.
2. **In every session,** paste: "Read prompts/hackathon/00-start-here.md and follow it as your instructions for this session. Then do the phase in prompts/hackathon/<file>."
3. **When it reports green and pushed,** check the phase's "Done when" on the live site, then type `/clear` before the next phase.
4. **Before Part D,** set in Vercel (Production): `RESEND_API_KEY`, `HK_MAIL_FROM`, `HK_SUPPORT_EMAIL` and `APP_URL`.
5. **When the client sends Mission 6 to 9,** run `08-phase-7-next-mission.md` once per mission.
6. **Before the first real cohort enrols,** erase the test people and switch HK-39 back to branches and previews.

## Tips

- If a phase runs long, ask Claude Code to stop at a green point, commit, and continue in a new session with the same phase prompt plus "continue from PROGRESS.md".
- Review the generated `docs/hackathon/RULE-MATRIX.md` after each phase: it is the quickest way to see what is covered, and a good thing to show the client.
- When the client revises a JSON file, replace it in `spec/hackathon/source/`, run `npm run hk:import`, and ask Claude Code to explain the diff before changing code.
