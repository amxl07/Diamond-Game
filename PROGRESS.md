# Progress

Last updated 27 November 2026.

## Done

- **Rules engine and functions** (`packages/core`). All 28 tests pass: the Mission 01 acceptance tests 1 to 11, plus NPR, the ladder, gates, integrity, habits and the web-app functions.
- **API** (`apps/api`).
  - Runs locally with sample data.
  - Bundles to `functions/diamond_api/dist/app.cjs` (about 220 KB), and the bundle loads as a Catalyst Advanced I/O function module.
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
2. Confirm the Catalyst VERIFY items on a real project (`docs/deploy-catalyst.md`): Text column limit, ZCQL paging, the Stratus stream, `getCurrentUser`, the sign-in URL, and whether Slate and the function share the sign-in cookie.
3. Re-run the acceptance tests by hand on the deployed project.
4. Later: public holidays in working-day counts; notifications (email or WhatsApp) for the coach alerts; a printable seal certificate.
