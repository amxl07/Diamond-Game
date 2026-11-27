# The Freedom Sequence: Diamond Game

A web app for the twelve-month Diamond Game programme. Owner-operators work through seven steps, earn seven seals at gates their coach decides, keep an Evidence Ledger nothing can delete, and track a Business NPR chain that only counts figures a CA has confirmed.

This repository has three parts. All of the rules live in one of them.

| Part | Folder | What it is |
|---|---|---|
| Rules engine and functions | `packages/core` | Every rule in the Specification, the "one door" dispatcher, and every function the screens call. Plain JavaScript with no dependencies. It runs in Node and in the browser. |
| API | `apps/api` | A thin Express layer. It works out who is calling, passes the call to the one door, and returns the answer. On Vercel it runs as one function, with Supabase Postgres for data, Supabase Storage for files and email and password sign-in. Locally it runs with a JSON file and a test sign-in. |
| Web app | `apps/web` | React 18 and Vite. Four roles: member, coach, Cluster partner and Hub admin, plus a public page for CA statements. Vercel serves it as static files from the same site as the API. |

## Run it

You need Node 20 or later.

```bash
npm install
npm test                 # 30 tests: the Mission 01 acceptance tests, NPR arithmetic, the ladder, gates, habits, sign-in
npm run test:pg          # the same 30 tests against Postgres (PGlite, in-process), through the store Vercel uses
npm run build            # builds the web app into apps/web/dist
npm run dev              # API and web app on http://localhost:8787, loaded with sample members
```

To work on the screens with hot reload, run `npm run dev` in one terminal and `npm run dev:web` in another, then open http://localhost:5173. Vite forwards `/api` to port 8787.

On the sign-in page you pick a test account. The sample data has seven members at different points of the programme, two coaches, two Cluster partners and an admin.

| Account | Shows |
|---|---|
| Ravi Varma | Ahead of plan: decision cards waiting for review, Seats Certified next |
| Divya Nair | Behind: a Not Yet Goal Card, an overdue CA statement, two missed weeks |
| Arjun Pillai | A fix run waiting for witness, leaderboard consent declined |
| Meera Krishnan | A gate that is READY but time-locked until its month ends |
| Sanjay Menon | Interview logs waiting for review |
| Joseph Mathew, Gayathri Das | Year 2. Gayathri's chain reset because an improvement came without a Cycle Closed seal |
| Deepa Raghunath | Coach for five members |
| Thomas Kurian | Cluster partner, with runs to confirm |
| Deepa Raghunath (Admin) | Hub admin |

Useful environment variables for `npm run dev`:

- `DATA_DIR`: where the JSON data and files go (default `apps/api/.data`).
- `SEED=0`: start empty.
- `ALLOW_CLOCK=1`: lets Admin move the clock forward to test dates.
- `DEV_SESSION_SECRET`: signs test sessions.

## The demo build

```bash
npm run build:demo       # apps/web/dist-demo/index.html, one self-contained file
```

The demo runs the same core engine inside the browser on the sample data, and keeps changes in that browser's local storage. Admin can move a demo clock forward. Use it to review the programme on a phone. Never use it for real members.

## Where things are

```
packages/core/src/config/     the programme: steps, gates, artefacts, screens, rubric, points, item fields, habit loop
packages/core/src/engine/     access checks, ledger, ladder, reviews, gates and seals, NPR chain, habit weeks
packages/core/src/functions/  member, coach, partner and admin functions (each checks role and assignment)
packages/core/src/backend.js  the one door
packages/core/test/           acceptance and rule tests
apps/api/src/                 Express app, sessions, file and Postgres stores, local and Supabase file storage, setup script
api/index.js, vercel.json     the Vercel function and project settings
apps/web/src/                 shell, screens per role, components, design system (styles/app.css)
docs/                         plan, data model, rules, acceptance tests, deployment, change log
```

## Before the pilot

Three things are marked as placeholders because the documents supplied did not define them:

1. The six structural absences from the P1 manual. Replace them in Admin, Settings.
2. The retrieval question bank (`packages/core/src/config/habits.js`, `RETRIEVAL`).
3. The wording of the three Monday bandwidth questions (`BANDWIDTH_QUESTIONS` in the same file).

`docs/deploy-vercel.md` walks through deploying on Vercel with Supabase, step by step. `docs/rules.md` records where the Specification left a choice open and what this build chose.
