// Vercel entry (served by api/index.js): Supabase Postgres for data, Supabase Storage for files, password sign-in.
// Each request runs in one database transaction, so a function that fails halfway leaves nothing half-written.
import { createBackend } from '@diamond/core';
import { createApp } from './app.js';
import { PgStore, connect } from './stores/pg-store.js';
import { SupabaseBlobs } from './blobs/blobs.js';
import { sessions } from './auth/sessions.js';

const pool = connect();
const blobs = new SupabaseBlobs({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, bucket: process.env.STORAGE_BUCKET || 'evidence' });

async function withBackend(req, fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const out = await fn(createBackend({ store: new PgStore(client), blobs }));
    await client.query(out && out.code === 'bug' ? 'rollback' : 'commit'); // refusals commit: they write the audit row
    return out;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export default createApp({ withBackend, auth: sessions({ secret: process.env.SESSION_SECRET }), jobSecret: process.env.CRON_SECRET });
