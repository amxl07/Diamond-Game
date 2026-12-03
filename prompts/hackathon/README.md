# Hackathon build kit: how to use it

This kit adds the Be The Rod Hackathon to the diamondGame repository with Claude Code. It goes with the doc "Be The Rod Hackathon: programme design and build plan".

## What is in it

| Path | What |
| --- | --- |
| `spec/hackathon/source/` | The client's files from the Hackathon Design folder (Deliverables 1 to 5, the handover note) and the Master Worksheet List (PDF and a Markdown transcription). Never edit these. |
| `docs/hackathon/PROGRAMME.md` | The programme in plain words, for Claude Code and for you. |
| `docs/hackathon/ARCHITECTURE.md` | Where everything goes in the repository, the tables, sign-in, flags, tests. |
| `docs/hackathon/DECISIONS.md` | Every decided rule and every open question with the default the build uses. |
| `docs/hackathon/ACCEPTANCE.md` | Rule-ID tests and end-to-end scenarios that define done. |
| `docs/hackathon/MISSIONS-5-9.md` | What is known about Missions 5 to 9, and the open conflicts. |
| `prompts/hackathon/00-start-here.md` | The master prompt. Paste it at the start of every session. |
| `prompts/hackathon/01` to `08` | One prompt per phase, in order. |

## Steps

1. Unzip the kit at the root of your diamondGame clone. It only adds files under `spec/`, `docs/hackathon/` and `prompts/hackathon/`; it changes nothing that exists.
2. Commit the kit on a new branch: `git checkout -b hackathon && git add spec docs/hackathon prompts/hackathon && git commit -m "hackathon: add the build kit"`.
3. Open Claude Code in the repository. Paste `00-start-here.md`, then `01-phase-0-spec-import.md`. Let it finish the phase, read its report, and check the tests are green.
4. Start a fresh session for each next phase (00 again, then the next prompt). One phase per session keeps the context clean.
5. Before Phase 6, settle the open decisions with the client (the Decisions section of the doc lists them, first six first).
6. When the client sends the Mission 5 to 9 files, run `08-phase-7-next-mission.md` once per mission.

## Tips

- If a phase runs long, ask Claude Code to stop at a green point, commit, and continue in a new session with the same phase prompt plus "continue from PROGRESS.md".
- Review the generated `docs/hackathon/RULE-MATRIX.md` after each phase: it is the quickest way to see what is covered, and a good thing to show the client.
- When the client revises a JSON file, replace it in `spec/hackathon/source/`, run `npm run hk:import`, and ask Claude Code to explain the diff before changing code.
