# Phase 5: API and web app

**Goal:** owners, coaches and admins use the Hackathon in the browser, on phones and laptops, in the same web app as Diamond.

## Read

- `ARCHITECTURE.md`: "Identity and sign-in", "API", "Web".
- `apps/api/src/app.js`, `apps/api/src/vercel.js`, `apps/web/src/App.jsx`, `apps/web/src/lib/api.js`, `apps/web/src/components/*`, `apps/web/src/styles/app.css`, `apps/web/PRODUCT.md`.
- `docs/hackathon/PROGRAMME.md` "Words the app must use".

## API

1. `POST /api/hk/call/:fn`: same `auth.resolve`, same `withBackend` transaction, the Hackathon backend over `PgStore` with `[...TABLES, ...HK_TABLES]`. Same status codes.
2. `GET /api/hk/jobs/daily` with the CRON secret: close check-in weeks, expire resubmission windows, end standby weeks, raise coach alerts. Add it to `vercel.json` schedules.
3. Dev server: seed the Hackathon demo cohort beside Diamond's sample data; the test-account picker lists Hackathon accounts too.

## Web

1. **Shell.** After sign-in, call Diamond `me` and Hackathon `me` together. One programme: go straight in. Both: a small programme switcher in the account menu. Hackathon routes live under `#/hk/...` in `apps/web/src/hackathon/`.
2. **Look.** Reuse the components and tokens. Add the Hackathon accent: navy `#16223c` for text, indigo `#5457e7` for actions, coral `#f28c72` for flags. Self-hosted Inter, as Diamond. Large touch targets; works on low-end Android phones and slow connections.
3. **The Rod** (the one signature element). A vertical line with nine stations in three month groups; Checkpoints 1, 2 and 3 as rings on the line. Confirmed stations solid, the current one highlighted with its state, locked ones outlined. Text labels beside each station, never colour alone. On the owner home and the coach's owner view.
4. **Owner screens.**
   - Home: the current mission, its state and the one next action; what is still missing before submit; the coach's latest feedback and which checks need fixing; this week's check-in; the Rod.
   - Mission: records in order as cards (complete, missing, flagged counts); Submit, with an optional note to the coach; Ask for a standby week (Missions 3 and 4).
   - Record editor, generated from the config: fields, row tables as stacked cards on phones, calculated fields shown read-only, flags under each field as the owner types (debounced) and on save, never blocking. Save each field on blur with a local draft until the server confirms. Versions for the Anchor and Version B; typed declarations for lock and freeze.
   - Day 1: upload the flagship worksheet JSON files or type the items.
   - Scorecards: baseline and checkpoints, earlier scores beside, evidence links picked from the owner's own records.
5. **Coach screens.** Queue (oldest first, days waiting against the 3-working-day target); Review (two panes: the owner's records with open flags and system prompts on the left; the checks with their criteria on the right; Confirm enabled only when K1 and K2 allow); Owners (each against the cohort calendar, standby used, resubmission clocks, two missed check-ins); Patterns (fix and flag counts per check, no names); Scorecard agreement.
6. **Admin screens.** Cohorts with their calendar (default from HK-7), enrol owners, add coaches, assign, make sign-in links, settings (read from `settings.js`, showing each decision ID), owners stuck after a resubmission (D4-2), export one owner's data, audit and view log.
7. **Copy.** Use the client's labels, rule text and messages from the generated config. "Community", never "Hub". Buttons say what they do and toasts use the same verb.

## Tests

A Playwright walk (as Diamond's) of every Hackathon route at 390 px and 1280 px for owner, coach and admin with no console errors. Scripted flows: a full Mission 1 from enrolment to Confirmed; a resubmission; a refused Anchor lock that succeeds after the coach's checks pass; a Mission 4 test restart after a Version B edit; a standby week. Diamond's walk still passes.

## Done when

The walk and flows pass against the local server and the demo data; screenshots of the owner home and the coach review at both widths are saved in `docs/hackathon/screens/`.

Commit: `hackathon: API and web app (Phase 5)`.
