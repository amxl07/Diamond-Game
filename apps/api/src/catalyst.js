// Catalyst Advanced I/O function entry. Bundled to functions/diamond_api/index.js by `npm run build:function`.
// Catalyst serves this Express app; each request gets its own Catalyst SDK instance, store and blob store.
import catalyst from 'zcatalyst-sdk-node';
import { createBackend } from '@diamond/core';
import { createApp } from './app.js';
import { CatalystStore } from './stores/catalyst-store.js';
import { StratusBlobs } from './blobs/blobs.js';
import { catalystAuth } from './auth/catalyst-auth.js';

const BUCKET = process.env.STRATUS_BUCKET || 'diamond-evidence';

const app = createApp({
  backendFor: async req => {
    if (!req.catalyst) req.catalyst = catalyst.initialize(req);
    return createBackend({ store: new CatalystStore(req.catalyst), blobs: new StratusBlobs(req.catalyst, BUCKET) });
  },
  auth: catalystAuth(),
  jobSecret: process.env.JOB_SECRET,
  staticDir: null
});
export default app;
