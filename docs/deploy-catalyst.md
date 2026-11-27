# Deploying to Zoho Catalyst

The app deploys as two pieces in one Catalyst project:

- **API:** the Advanced I/O function `diamond_api`, an Express app.
- **Web app:** the React/Vite build, on Slate. Web Client Hosting works too; see step 6.

Items marked **VERIFY** depend on your Catalyst project and SDK version. They could not be confirmed without a live project.

## 1. Create the project resources

1. **Data Store.** Create one table per name in `TABLES`, listed in `packages/core/src/store/memory-store.js`. Give each table these columns:

   | Column | Type | Notes |
   |---|---|---|
   | `id` | Text | Unique, mandatory |
   | `doc` | Text | Holds the whole row as JSON |
   | One per key in `INDEXED[table]` | Text, or BigInt for numbers such as `year` | Listed in `apps/api/src/stores/catalyst-store.js` |

   - **VERIFY** the maximum length of a Text column. The largest rows are artefacts with history and items with long text, typically under 20 KB. If the limit is lower, store `doc` in Stratus and keep a pointer instead.
   - **VERIFY** ZCQL's row limit per query. The adapter pages 300 rows at a time with `LIMIT offset, count`.
2. **Stratus.** Create a private bucket called `diamond-evidence`, or set `STRATUS_BUCKET`. Keep public access off. Files are read only through the `openFile` function, which checks access and logs every open.
   - **VERIFY** that `bucket.getObject` returns an async-iterable stream in your SDK version (`apps/api/src/blobs/blobs.js`).
3. **Authentication.** Turn on Catalyst Authentication with email sign-in. Admin adds each person in the app (People, then Enrol a member or Add staff) with the same email they will sign in with. The API matches the Catalyst user to an app user by email, so an unknown email is treated as signed out.
   - **VERIFY** that `userManagement().getCurrentUser()` returns `email_id`. Catalyst's FAQ notes it can return null for unauthenticated requests, and the adapter treats that as signed out.

## 2. Build and deploy the function

```bash
npm install
npm test
npm run build:function        # bundles apps/api + packages/core into functions/diamond_api/dist/app.cjs
cd functions/diamond_api && npm install --omit=dev   # installs zcatalyst-sdk-node next to the bundle
cd ../.. && catalyst deploy --only functions
```

Set the function's environment variables in the console:

- `STRATUS_BUCKET`
- `JOB_SECRET`: a long random value

Advanced I/O functions time out at 30 seconds. The heaviest call is the coach dashboard, which refreshes every assigned member. If it gets slow with many members, run `dailyJob` (step 4) and later make the dashboard read the cached gate states.

## 3. Seed the first admin

Add the first Admin row to the `users` table in the console. Set `id`, plus `doc` as follows:

```json
{"id":"u_admin","email":"you@yourhub.in","name":"Your name","role":"admin","active":true}
```

Also set the indexed columns `email` and `role`. Admin adds everyone else from the People page.

## 4. Schedule the daily job

Create a Catalyst Cron or Job Scheduling entry that sends `POST /server/diamond_api/api/jobs/daily` every night with the header `x-job-secret: <JOB_SECRET>`. It does three things:

- closes finished habit weeks, which writes the habit points;
- refreshes gate readiness;
- keeps the coach alerts current.

## 5. Build the web app

Create `apps/web/.env.production`:

```
VITE_API_BASE=/server/diamond_api/api
VITE_AUTH_MODE=catalyst
VITE_LOGIN_URL=/__catalyst/auth/login
```

**VERIFY** both paths. Use your function's real URL prefix, and the hosted sign-in path shown in your project's Authentication settings.

```bash
npm run build                 # apps/web/dist
```

## 6. Host the web app

- **Slate.** Create a Slate app with the React/Vite framework preset, point it at `apps/web`, and use build command `npm run build` with output folder `dist`. The app uses hash routes, so it needs no rewrite rules.
  - **VERIFY** that the Slate domain and the function domain share the Catalyst sign-in cookie. If they are different domains, the API sees every request as signed out.
- **Web Client Hosting.** This is the safe fallback for the cookie question. Copy `apps/web/dist` into the project's `client` folder and run `catalyst deploy --only client`. The pages and `/server/...` then share one domain.

## 7. Before members use it

- Replace the placeholder structural absences (Admin, then Settings), the retrieval bank and the bandwidth questions. See `docs/rules.md`.
- Run the Mission 01 acceptance tests against the deployed project by hand, using the steps in `docs/acceptance-tests.md`.
- Check that the test sign-in route `/api/dev/*` returns 404 in production. It is mounted only by `apps/api/src/server.js`, never by the Catalyst entry.
