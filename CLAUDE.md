# Working on the Diamond Game

Read `README.md` first. This file holds the rules you must not break when you change the code.

## Invariants

- **One door.** Every read and write goes through `createBackend().call(fn, userId, args)` in `packages/core/src/backend.js`. Each function lists the roles that may call it (check 2) and calls `E.reach(...)` to check that the record is the caller's or assigned to them (check 3). Screens never touch a store.
- **Nothing is deleted.** The store interface has no delete method. Corrections are notes (`addNote`), replacements (`replaceItem`, `replaceArtefact`) or new versions (`restateReading`). Superseded rows stay.
- **Statuses are never set by hand.** The ladder moves only through `submitArtefact`, `withdrawArtefact`, `startReview` and `submitReview`. Gates move only through `blindCall` and `decideGate`. No function, Admin's included, takes a status as input.
- **Results are calculated.** `computeResult` turns four checks plus the Strong box into Not Yet, Meets standard or Strong. NPR words come from `readingWord` and `tryPost`.
- **Points are add-only.** Holds, releases and withdrawals are new rows. Points never change a certification or a seal.
- **Money is whole paise** (safe integers). Ratios are hundredths, from BigInt division, so they are cut and never rounded. Parse money with `parseRupees` and format it with `fmtRupees`.
- **Dates are IST calendar dates** as `YYYY-MM-DD` strings. Use the helpers in `lib/util.js`: `istDate`, `addDays`, `endOfProgrammeMonth`, `fyOf` and `backWorkingDays`.
- **Visibility tiers** are set per item type in `config/items.js`: financial, private, summary and raw. Cluster partners see summary only, and raw only for interviews they joined. Staff names (`staffName` fields) are stripped for them.

## Commands

```bash
npm test                      # must stay green
npm run dev                   # API and built web app, port 8787
npm run dev:web               # Vite with hot reload, port 5173 (needs npm run dev running)
npm run test:pg               # the same tests against Postgres; run it after touching a store
npm run build && npm run build:demo
npm run setup -- you@example.com "Your Name"   # new Supabase database: table and first admin
```

## Adding a function

1. Write it in the right `functions/*.js` with `def(name, roles, async (ctx, args) => …)`.
2. Call `E.reach` before reading another person's records. Refuse with `refuse(code, message)`, using one of the codes `auth`, `role`, `assign`, `input`, `rule` or `rate`.
3. Add a test in `packages/core/test`.
4. Call it from a screen with `useCall(fn, args)` for reads or `useAct()(fn, args, { ok })` for changes.

## Web app conventions

- Hash routes (`#/screen/interviews`) work on static hosting with no rewrites.
- Deployment is Vercel plus Supabase (`docs/deploy-vercel.md`). Uploads are capped at 3 MB (`MAX_UPLOAD`) because Vercel accepts 4.5 MB per request.
- `lib/api.js` picks the transport: HTTP to `VITE_API_BASE`, or the in-browser demo when built with `--mode demo`.
- Item forms are generated from `ITEM_TYPES` field definitions. A new field in `config/items.js` appears in the form, the detail view and the ledger summary without screen changes.
- Copy is plain, sentence case and in the member's terms. A button says what it does ("Submit for review"), and its toast uses the same verb ("Submitted").
- The design system is **Steady** (`docs/design/STEADY.md`), in the client's brand (The Freedom Sequence). Its tokens are at the top of `styles/app.css`: put colours, radii and type there, never loose hex values in screens. A navy frame (sidebar from 960 px, navy header and white tab bar below), indigo for every action and the focus ring, coral for progress and "now" (earned is coral, never text on white; coral ink carries the words), ivory page; green, red and amber keep their status meanings. Hanken Grotesk for headings, nav, buttons and big single figures, Inter for the rest and for figures that line up. Steady's building blocks (next-step panel, ring, segmented bar, check rows, the rod, stat pair, "do this now") are in `components/steady.jsx`. Every role's home has exactly one `NextStep` panel, with that role's most useful action, and cards below it; one main button per screen. The logo is the client's artwork in `assets/brand` (`components/Logo.jsx`, `onNavy` on the frame), never redrawn.
