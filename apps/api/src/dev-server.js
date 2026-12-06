// Local development server: one process, a JSON file for data, a folder for files, dev sign-in.
//   npm run dev            (from the repo root) starts this on http://localhost:8787
//   SEED=1 npm run dev     loads the sample members first if the data file is empty, and the Hackathon's demo
//                          cohort if it has no Hackathon people yet
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createBackend, buildSeed, TABLES } from '@diamond/core';
import { createHackathonBackend, HK_TABLES } from '@diamond/hackathon';
import { buildDemoCohort } from '@diamond/hackathon/seed/demo-cohort.js';
import { mailFromEnv } from '@diamond/hackathon/notify/outbox.js';
import { createApp } from './app.js';
import { FileStore } from './stores/file-store.js';
import { LocalBlobs } from './blobs/blobs.js';
import { sessions } from './auth/sessions.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(here, '..', '.data');
const store = new FileStore(path.join(dataDir, 'diamond.json'), [...TABLES, ...HK_TABLES]);
const blobs = new LocalBlobs(path.join(dataDir, 'files'));

if (store.empty && process.env.SEED !== '0') {
  console.log('Loading the sample members (set SEED=0 to start empty)…');
  const s = await buildSeed(Date.now());
  store.load(s.store.dump());
  for (const [id, b64] of Object.entries(s.blobs.dump())) await blobs.put(id, b64);
  store.flush();
}
if (!(await store.find('hk_people', {})).length && process.env.SEED !== '0') {
  console.log('Loading the Hackathon demo cohort…');
  await buildDemoCohort({ store });
  store.flush();
}

const backend = createBackend({ store, blobs, allowDevLogin: true, allowClock: process.env.ALLOW_CLOCK === '1' });
const port = Number(process.env.PORT || 8787);
// Emails are held unless RESEND_API_KEY is set (HK-5); links point at this server.
const hk = createHackathonBackend({ store, allowDevLogin: true, ...mailFromEnv({ APP_URL: 'http://localhost:' + port, ...process.env }) });
const auth = sessions({ secret: process.env.DEV_SESSION_SECRET || 'local-dev-secret-change-me' });
const webDist = path.join(here, '..', '..', 'web', 'dist');
const app = createApp({ withBackend: (req, fn) => fn(backend), withHk: (req, fn) => fn(hk), auth, devLogin: true, jobSecret: process.env.JOB_SECRET || 'local-job', staticDir: fs.existsSync(webDist) ? webDist : null });
app.listen(port, () => console.log(`Diamond Game API on http://localhost:${port}`));
