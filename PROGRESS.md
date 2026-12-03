# Progress

Last updated 27 November 2026.

## Done

- **Rules engine and functions** (`packages/core`). All 30 tests pass (the same tests also pass on Postgres with `npm run test:pg`): the Mission 01 acceptance tests 1 to 11, plus NPR, the ladder, gates, integrity, habits and the web-app functions and password sign-in.
- **API** (`apps/api`).
  - Runs locally with sample data.
  - Deploys to Vercel as one function, with Supabase Postgres for data, Supabase Storage for files and email and password sign-in (`docs/deploy-vercel.md`).
- **Web app** (`apps/web`).
  - Every route for every role opens without errors in headless Chrome, at 390 px and 1280 px, against both the API server and the demo build.
  - Scripted flows pass for:
    - logging and locking an interview;
    - the contradiction suggestion;
    - the bandwidth check;
    - CA upload with a wrong code and then the right one;
    - the CA figure posting a baseline;
    - a review certified Strong;
    - a blind call and a time-locked gate;
    - a partner confirming a witnessed run;
    - attaching evidence to an order.
- **Demo build:** one self-contained HTML file.
- **Docs:** rules, data model, acceptance tests, deployment, build plan, change log.

## Open

1. Replace the placeholders: the six structural absences (P1 manual), the retrieval bank and the bandwidth question wording.
2. Deploy to Vercel and Supabase (`docs/deploy-vercel.md`), then upload and open a file to prove the Storage bucket and key.
3. Re-run the acceptance tests by hand on the deployed project.
4. Later: public holidays in working-day counts; notifications (email or WhatsApp) for the coach alerts; a printable seal certificate.

## Hackathon (Be The Rod, Silver)

Branch `hackathon`. The build kit is in `docs/hackathon/`, `prompts/hackathon/` and `spec/hackathon/source/`.

### Phase 0: spec import (3 December 2026)

- `@diamond/hackathon` workspace (`packages/hackathon`). The root `npm test` runs Diamond's tests and the Hackathon's; `npm run hk:test` runs only the Hackathon's.
- `MemoryStore` and `PgStore` take an optional table list, defaulting to Diamond's `TABLES`. The Hackathon adds `HK_TABLES`. Diamond's 30 tests pass on both stores.
- `npm run hk:import` turns the client's five JSON files into `packages/hackathon/src/config/generated/`: 30 records with 290 fields (2 dropped by DEC-3, 7 Diamond-only fields hidden), 25 worksheets, 10 calculations, 3 shared and 45 custom flags, and the 82 app rules. It also writes the coach records, the Scan Plan, the scorecard and a hash of each source file. Every crosswalk worksheet target resolves. Running it twice changes nothing.
- `npm run hk:matrix` writes `docs/hackathon/RULE-MATRIX.md`: 112 rule IDs (82 app rules, K1 to K11, E1 to E9, scorecard S1 to S10). 49 of them block, and none has a test yet.
- `packages/hackathon/src/config/settings.js` holds every open decision from `DECISIONS.md`. A test keeps the two in step.

### Open

- 27 APP_DERIVED and GAP fields have no client label, for example M2-A `person_ref_a` and M4-E `entry_timestamp`. The screens will need wording for them in Phase 5, and the client should approve it.
- The Hackathon tests don't use a store yet, so `npm run test:pg` doesn't run them. Phase 2 adds them.
- Next: Phase 1, the worksheet engine (`prompts/hackathon/02-phase-1-worksheet-engine.md`).
