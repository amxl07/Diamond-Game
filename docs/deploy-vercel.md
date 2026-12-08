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
| Hackathon emails | Resend's HTTP API, through an outbox in the same table | `packages/hackathon/src/notify/` (HK-5) |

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
| `APP_URL` | recommended: your site's address, `https://<your-site>`. Links in the Hackathon's emails start with it. Without it, production uses Vercel's production domain and a preview its branch address |
| `HK_SUPPORT_EMAIL` | the Hackathon's support address: reply-to on its emails, in the emails' footer and in its privacy notice ("email …"). Until it is set, the notice says "email the programme team" |
| `RESEND_API_KEY` | the Hackathon's email key (section 5). Without it, every email is held in the outbox and nothing is sent |
| `HK_MAIL_FROM` | the sender, for example `Be The Rod Hackathon <notices@mail.example.com>`, on a domain verified in Resend |
| `HK_MAIL_DAILY_CAP` | optional, default 100 (Resend's free plan): emails past it in a day wait for the next day |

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

Then put the plain link `https://<your-site>/hackathon` in the Community. It shows the Hackathon's sign-in and opens the Hackathon after it, also for people who are in Diamond too. Its "Email me a sign-in link" lets Hackathon people choose a new password themselves (a link for 1 hour, one request per email every 15 minutes). While `RESEND_API_KEY` is not set, that email is held: read it on the Hackathon's **Emails** page and pass the link on by hand.

## 4. Add people

In **People**, add staff and enrol members as before. To let someone sign in, choose **Make sign-in link** (in the member's Actions menu, or next to a staff name), copy the link and send it to them yourself by email or WhatsApp. The link works once, for 7 days. The same button resets a forgotten password.

## 5. The Hackathon's emails (HK-5)

The Hackathon emails its people: invites, sign-in links, feedback ready, the next mission open, an extra attempt, the erasure warning, two reminders owners can turn off, and a daily digest for each coach. Every email is first a row in the outbox (the admin's **Emails** page), then sent through Resend's HTTP API. Nothing else is installed.

1. Make a Resend account (the free plan sends 100 emails a day, 3,000 a month).
2. In Resend, **Domains**, add a subdomain of the sender's domain, for example `mail.<client domain>`, and add the DNS records it shows (SPF, DKIM; add a DMARC record too). Wait until Resend says Verified.
3. **API Keys**, create a key with sending access. Put it in Vercel as `RESEND_API_KEY`, with `HK_MAIL_FROM` (for example `Be The Rod Hackathon <notices@mail.<client domain>>`), `HK_SUPPORT_EMAIL` and `APP_URL`. Redeploy.
4. As the Hackathon admin, **People**, **Send the invite** to yourself. The **Emails** page shows it as Sent, and it arrives.

Without a verified domain, leave `HK_MAIL_FROM` out: Resend's test sender then delivers only to the address of your Resend account, and other emails show as Failed with Resend's reason.

Check the sender's domain letter by letter after every change to `HK_MAIL_FROM`: a domain Resend has not verified fails every email ("Resend 403: The … domain is not verified"), and a changed variable needs a redeploy. Then send one email (step 4, or "Email me a sign-in link" on `/hackathon` for yourself) and look at its row on the **Emails** page. A failed one can be sent again from there once the variable is fixed.

- **The daily job** (01:30 IST) sends the reminders and the coaches' digests, and tries failed emails again (3 attempts in all). The admin can **Send again** a failed email at any time.
- **The cap.** Past `HK_MAIL_DAILY_CAP` emails in a day, the rest wait as Waiting for the next day's job. When a day passes 80% of the cap, the Emails page says so: upgrade to Resend Pro, or switch the provider (another adapter beside `notify/resend.js`, chosen by `notify.provider`).
- **Content.** Emails name only the mission (and, in a coach's digest, the owner). No owner text is ever in an email.

### Running the daily job by hand

Schedules run only on production, at 01:30 IST. To run the Hackathon's job now (to test the digest and reminders), open the Vercel project's **Settings**, **Cron Jobs** (or **Schedules**) and click **Run** on `hk-daily-job` (`/api/hk/jobs/daily`), not `daily-job`, which is Diamond's. Or, with the secret at hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<your-site>/api/hk/jobs/daily
```

A secret saved as a Sensitive variable in Vercel cannot be read back, by anyone: keep `CRON_SECRET` somewhere safe when you make it, or use the Run button.

### Previews

While there are no real users, changes go straight to `main` and are tested on the live site (HK-39), so previews need no variables. Before the first real cohort, give previews their own database: set the variables above for **Preview** only, with `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` of a second Supabase project, never production's. If a preview has Vercel Authentication on, people following an emailed link must be signed in to Vercel too.

## 6. Check before real members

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
