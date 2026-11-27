// One-time setup for a new Supabase database: creates the table, adds the first admin and prints their
// sign-in link. Safe to run again: the table is only created if missing, and an existing admin just gets a new link.
//   npm run setup -- you@example.com "Your Name"
// Reads DATABASE_URL and APP_URL from the .env file at the repo root.
import { createBackend } from '@diamond/core';
import { PgStore, SCHEMA, connect } from './stores/pg-store.js';

const [rawEmail, name] = process.argv.slice(2);
const email = String(rawEmail || '').trim().toLowerCase();
if (!email.includes('@') || !name) { console.error('Usage: npm run setup -- you@example.com "Your Name"'); process.exit(1); }

const pool = connect();
try {
  await pool.query(SCHEMA);
  const store = new PgStore(pool);
  const admin = (await store.one('users', { email })) || await store.insert('users', { email, name, role: 'admin', active: true, label: '' });
  if (admin.role !== 'admin') throw new Error(email + ' already has an account with the role ' + admin.role + '.');
  const out = await createBackend({ store, blobs: null }).call('passwordLink', admin.id, { userId: admin.id });
  if (!out.ok) throw new Error(out.error);
  const site = (process.env.APP_URL || 'https://YOUR-SITE.vercel.app').replace(/\/$/, '');
  console.log(`Admin: ${admin.name} <${admin.email}>\nOpen this link to choose your password. It works once, for ${out.data.days} days:\n\n${site}/${out.data.path}\n`);
} finally {
  await pool.end();
}
