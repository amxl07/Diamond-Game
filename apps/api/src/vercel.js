// Vercel entry (served by api/index.js): Supabase Postgres for data, Supabase Storage for files, password sign-in.
// Each request runs in one database transaction, so a function that fails halfway leaves nothing half-written.
// Diamond and the Hackathon share the table (diamond.rows), the users and the sign-in; each has its own backend.
import { createBackend, TABLES } from '@diamond/core';
import { createHackathonBackend, HK_TABLES } from '@diamond/hackathon';
import { mailFromEnv } from '@diamond/hackathon/notify/outbox.js';
import { createApp } from './app.js';
import { PgStore, connect } from './stores/pg-store.js';
import { SupabaseBlobs } from './blobs/blobs.js';
import { sessions } from './auth/sessions.js';

const pool = connect();
const blobs = new SupabaseBlobs({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, bucket: process.env.STORAGE_BUCKET || 'evidence' });

async function inTransaction(make, fn) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    const out = await fn(make(client));
    await client.query(out && out.code === 'bug' ? 'rollback' : 'commit'); // refusals commit: they write the audit row
    return out;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

const withBackend = (req, fn) => inTransaction(client => createBackend({ store: new PgStore(client), blobs }), fn);
// The Hackathon's emails (HK-5): Resend when RESEND_API_KEY is set, otherwise held; HK_MAIL_FROM, HK_SUPPORT_EMAIL,
// HK_MAIL_DAILY_CAP and APP_URL (or Vercel's own URL) as notify/outbox.js reads them.
const mail = mailFromEnv(process.env);
const withHk = (req, fn) => inTransaction(client => createHackathonBackend({ store: new PgStore(client, 'diamond.rows', [...TABLES, ...HK_TABLES]), ...mail }), fn);

export default createApp({ withBackend, withHk, auth: sessions({ secret: process.env.SESSION_SECRET }), jobSecret: process.env.CRON_SECRET });
