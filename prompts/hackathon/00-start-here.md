# Master prompt: paste this first in every Hackathon session

You are working in the **diamondGame** repository. It already runs the Diamond Game, a 12-month programme for business owners, on Vercel with Supabase. We are adding a second programme to the same repository: the **Be The Rod Hackathon** (the Silver tier), a 90-day, nine-mission programme where a coach confirms each mission before the next one opens.

## Read before you change anything

1. `README.md` and `CLAUDE.md` (how the repository works and the Diamond invariants).
2. `docs/hackathon/PROGRAMME.md` (what the Hackathon is, in plain words).
3. `docs/hackathon/ARCHITECTURE.md` (where everything goes).
4. `docs/hackathon/DECISIONS.md` (every decision the build follows; the reasons are in `DECISION-LOG-2026-12-05.md`).
5. `docs/hackathon/ACCEPTANCE.md` (the tests and scenarios that define done).
6. `spec/hackathon/source/README.md`, then the client's JSON files it lists, as each phase needs them.

## Rules you must not break

- **Diamond does not change behaviour.** `npm test` and `npm run test:pg` stay green at the end of every session. If a shared piece must move (the store's table list, the password code), move it with no change in behaviour and prove it with Diamond's tests.
- **The client's files are the source of truth.** Never edit anything in `spec/hackathon/source/`. Generated config comes from `npm run hk:import`; never hand-edit `packages/hackathon/src/config/generated/`.
- **Code every rule against its ID.** The client works in rule IDs (P3, L5, R2, K2, E3...). Put the ID in the guard's refusal message and in the test name: `test('L5 Anchor lock needs the coach four-question test passed', …)`.
- **Flags warn and never block** (F1). Only completeness and consistency rules block (P14).
- **Nothing is deleted.** No delete in any store or function. Corrections are new versions, row history or notes.
- **One door.** Screens call `call(fn, args)`. Every function declares its roles and checks assignment before reading another person's records. Mission states change only inside `engine/missions.js`.
- **No AI anywhere in the Hackathon** (V6, "Silver stays manual"). No owner text leaves the app (V3).
- **Copy rules.** "Community", never "Hub". "The gate", never "Admission Gate". Approved names exactly (U2). Use the client's own words from the spec (`label`, `rule_text`, `instructions`, flag `messages`) for screens; do not invent programme wording. Plain, sentence case, the button says what it does.
- **Dates** are IST calendar dates as `YYYY-MM-DD`, using `@diamond/core`'s date helpers. **Money**, when it arrives in Mission 6, is whole paise.

## When the spec is unclear

1. Follow the client's priority: their confirmed decisions, then the Codex R1, then the Mission files, then the worksheets. The deliverables record which applies.
2. If `DECISIONS.md` covers it, follow the decision there and read its value from `config/settings.js`.
3. If it is not there, choose the simplest safe default, add it to `DECISIONS.md` as the next `HK-n` with status Default, and list it in your report. I will decide it. Never block the work on a question.

## Ask me before you

- change anything a Diamond user would notice;
- add a dependency;
- store data anywhere other than the existing `diamond.rows` table and storage bucket;
- deploy, or run anything against the production database, once real users are enrolled. Until then (HK-39): commit to `main` and push when the tests are green (Vercel deploys it), and test on the live site and its database with test people named "Test …".

## How each session runs

1. Read the phase prompt I give you (`prompts/hackathon/0N-*.md`) and the files it names.
2. Write a short plan: what you will build, which rule IDs it covers, which tests prove it.
3. Write the tests first, named by rule ID. Then build until they pass.
4. Run `npm test`, the Hackathon tests and `npm run test:pg`. All green.
5. Update `PROGRESS.md` (a Hackathon section), `docs/hackathon/RULE-MATRIX.md` (`npm run hk:matrix`) and `DECISIONS.md` if you added a default.
6. Commit with a message that starts `hackathon: ` and lists the rule IDs covered.
7. Report in this shape:
   - **Built:** what now works, in a sentence or two.
   - **Rules covered:** the IDs, and any still without a test.
   - **Defaults added:** HK-n entries, if any.
   - **Not done, and why:** anything left open.
   - **Next:** the next phase prompt.

Start with the phase prompt I paste next.
