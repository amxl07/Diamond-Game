// Local development server: one process, a JSON file for data, a folder for files, dev sign-in.
//   npm run dev            (from the repo root) starts this on http://localhost:8787
//   SEED=1 npm run dev     loads the sample members first if the data file is empty
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createBackend, buildSeed } from '@diamond/core';
import { createApp } from './app.js';
import { FileStore } from './stores/file-store.js';
import { LocalBlobs } from './blobs/blobs.js';
import { sessions } from './auth/sessions.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(here, '..', '.data');
const store = new FileStore(path.join(dataDir, 'diamond.json'));
const blobs = new LocalBlobs(path.join(dataDir, 'files'));

if (store.empty && process.env.SEED !== '0') {
  console.log('Loading the sample members (set SEED=0 to start empty)…');
  const s = await buildSeed(Date.now());
  store.load(s.store.dump());
  for (const [id, b64] of Object.entries(s.blobs.dump())) await blobs.put(id, b64);
  store.flush();
}

const backend = createBackend({ store, blobs, allowDevLogin: true, allowClock: process.env.ALLOW_CLOCK === '1' });
const auth = sessions({ secret: process.env.DEV_SESSION_SECRET || 'local-dev-secret-change-me' });
const webDist = path.join(here, '..', '..', 'web', 'dist');
const app = createApp({ withBackend: (req, fn) => fn(backend), auth, devLogin: true, jobSecret: process.env.JOB_SECRET || 'local-job', staticDir: fs.existsSync(webDist) ? webDist : null });
const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`Diamond Game API on http://localhost:${port}`));
