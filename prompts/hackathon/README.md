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

Phases 0 to 5 are done. From here:

1. **Unzip this kit at the root of your clone,** on `main`, and don't commit it yourself. It replaces `settings.js`, `DECISIONS.md` and some prompts, and adds the rest; tests stay green. The Phase 6 session commits it on its branch first.
2. **Each phase is one Claude Code session, on its own branch** (the prompt names it):
   - `07-phase-6-pilot.md`: review fixes and the 5 December decisions.
   - `07b-phase-6b-notices-and-pilot.md`: emails, pilot measures, and the three-person pilot on the preview.
   - `07a-bonus3-worksheets.md`: the Bonus 3 worksheets in the engine.
   - `08a-mission-5.md`: Mission 5 from the approved draft.
3. **In every session,** paste: "Read prompts/hackathon/00-start-here.md and follow it as your instructions for this session. Then do the phase in prompts/hackathon/<file>."
4. **When it reports green,** open the branch's Vercel preview and check the phase's "Done when". Then ask Claude Code to merge into `main` and push. Type `/clear` before the next phase.
5. **Before Phase 6b,** set up the inputs at the end of `DECISION-LOG-2026-12-05.md`: a second Supabase project for previews, a Resend key, a sender domain and a support email.
6. **When the client sends Mission 6 to 9,** run `08-phase-7-next-mission.md` once per mission.

## Tips

- If a phase runs long, ask Claude Code to stop at a green point, commit, and continue in a new session with the same phase prompt plus "continue from PROGRESS.md".
- Review the generated `docs/hackathon/RULE-MATRIX.md` after each phase: it is the quickest way to see what is covered, and a good thing to show the client.
- When the client revises a JSON file, replace it in `spec/hackathon/source/`, run `npm run hk:import`, and ask Claude Code to explain the diff before changing code.
