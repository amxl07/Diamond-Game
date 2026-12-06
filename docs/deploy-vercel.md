# Deploy on Vercel with Supabase

The web app and the API run on one Vercel project. Supabase holds the data (Postgres) and the uploaded files (a private Storage bucket). People sign in with email and password.

| Piece | Where | Code |
|---|---|---|
| Web app | Vercel static files, built from `apps/web` | `vercel.json` (`buildCommand`, `outputDirectory`) |
| API | One Vercel Function serving every `/api` request | `api/index.js` → `apps/api/src/vercel.js` |
| Data | Supabase Postgres, one table `diamond.rows` | `apps/api/src/stores/pg-store.js` |
| Files | Supabase Storage, private bucket `evidence` | `SupabaseBlobs` in `apps/api/src/blobs/blobs.js` |
| Sign-in | Email and password, checked by the core | `signIn`, `setPassword`, `passwordLink` in `packages/core/src/functions/admin.js` |
| Daily job | Vercel Schedules, 01:00 IST | `schedules` in `vercel.json` → `GET /api/jobs/daily` |
| Hackathon | The same function, table, sign-in and secret | `POST /api/hk/call/:fn`; its daily job at 01:30 IST → `GET /api/hk/jobs/daily`; its own page `/hackathon` (a rewrite in `vercel.json`) |

## 1. Create the Supabase project

1. Create a project and keep the database password. Set `regions` in `vercel.json` to the Vercel region nearest the database, or every query crosses the world.
   The DiamondGame project is in Tokyo (`ap-northeast-1`), so `regions` is `hnd1`. Mumbai (`ap-south-1`, Vercel `bom1`) would be closer to members in India.
2. **Storage**, New bucket: name it `evidence`, leave **Public** off. Leave the allowed file types empty and the size limit at 3 MB or more.
   (Done for DiamondGame: the table is migration `diamond_rows`, and the bucket has a 5 MB limit.)
3. Collect three values:
   - **Connect**, **Transaction pooler** (port 6543): the connection string, with your database password in it. This is `DATABASE_URL`.
   - **Project Settings**, **Data API**: the project URL. This is `SUPABASE_URL`.
   - **Project Settings**, **API Keys**: the secret key (`sb_secret_…`, or the legacy `service_role` key). This is `SUPABASE_SECRET_KEY`. It bypasses every Supabase permission, so it goes only into Vercel, never into the web app or git.

## 2. Create the Vercel project

1. **Add New**, **Project**, import the GitHub repository. Leave the root directory as the repo root and the framework preset as Other; `vercel.json` sets the build.
2. Under **Environment Variables**, add:

| Name | Value |
|---|---|
| `DATABASE_URL` | the transaction pooler connection string |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | the secret key |
| `SESSION_SECRET` | a random string of 32 characters or more (signs sign-in sessions) |
| `CRON_SECRET` | another random string (Vercel Schedules sends it to the daily job) |
| `DATABASE_CA` | recommended: the text of Supabase's certificate (**Database settings**, **SSL configuration**, Download certificate). With it, the API checks it is talking to your database. Without it, the connection is still encrypted. |

| `HK_SUPPORT_EMAIL` | the Hackathon's support address, shown in its privacy notice ("email …"). Until it is set, the notice says "email the programme team" |

   Make the random strings with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Deploy. Open `https://<your-site>/api/health`; it should answer `{"ok":true}`.

## 3. Create the table and the first admin

On your computer, in the repo:

```bash
cp .env.example .env        # then fill in DATABASE_URL and APP_URL (your Vercel site)
npm install
npm run setup -- you@example.com "Your Name"
```

This creates the table (only if it is missing), adds you as admin and prints a sign-in link. Open it, choose a password, and you are in. Running it again is safe; it prints a new link.

### The first Hackathon admin

Only a Hackathon admin can add Hackathon people, so the first one comes from the same script:

```bash
npm run setup -- you@example.com "Your Name" --hackathon
```

It uses the account with that email if there is one, and keeps its Diamond role (an admin of both programmes uses one account). Otherwise it makes an account with no Diamond role. It adds you as the Hackathon admin and prints a link to `https://<your-site>/hackathon#/set-password/…`. Open it, choose a password, read the privacy notice, and you are in the Hackathon. Running it again is safe: it prints a new link, and the earlier link stops working.

Then put the plain link `https://<your-site>/hackathon` in the Community. It shows the Hackathon's sign-in and opens the Hackathon after it, also for people who are in Diamond too. Its "Email me a sign-in link" lets Hackathon people choose a new password themselves (a link for 1 hour, one request per email every 15 minutes). Until the emails come (Phase 6b), that link is written to the Hackathon's **Audit** page instead of being sent, so pass it on by hand.

## 4. Add people

In **People**, add staff and enrol members as before. To let someone sign in, choose **Make sign-in link** (in the member's Actions menu, or next to a staff name), copy the link and send it to them yourself by email or WhatsApp. The link works once, for 7 days. The same button resets a forgotten password.

## 5. Check before real members

- Upload a file as a member and open it as their coach. This proves the Storage bucket and key.
- Run the acceptance tests 1 to 8 by hand on the deployed site with real test logins (`docs/acceptance-tests.md`).
- After a day, open **Schedules** in the Vercel project to see the daily job's last run. It runs only on the production deployment.
- Use Vercel's Pro plan. The Hobby plan is for non-commercial use only.

## Limits

- **Files are up to 3 MB.** Vercel accepts at most 4.5 MB per request, and a file grows by a third when sent as base64. Larger files would need uploads straight to Storage with signed URLs.
- **Sessions last 12 hours.** A new password does not end sessions that are already open; they expire on their own.
- **Sign-in lockout is per email:** five wrong passwords lock that email for 15 minutes. If the sign-in page is ever attacked, add a rate limit by IP in Vercel's Firewall.
- **Each request is one transaction.** If a function fails halfway, nothing it wrote is kept. Refusals still keep their audit row.

## Running locally

Nothing changes: `npm run dev` uses a JSON file in `apps/api/.data` and the test-account picker. `npm run test:pg` runs every core test again against Postgres (PGlite, in-process) through the same store the deployed API uses.
