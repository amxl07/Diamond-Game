// One-time setup for a new Supabase database: creates the table, adds the first admin and prints their
// sign-in link. Safe to run again: the table is only created if missing, and an existing admin just gets a new link.
//   npm run setup -- you@example.com "Your Name"                the first Diamond admin
//   npm run setup -- you@example.com "Your Name" --hackathon    the first Hackathon admin: the account with that email,
//                                                               keeping any Diamond role, or a new one with none
// Reads DATABASE_URL and APP_URL from the .env file at the repo root.
import { createBackend, TABLES } from '@diamond/core';
import { HK_TABLES } from '@diamond/hackathon';
import { setupHackathonAdmin } from '@diamond/hackathon/functions/admin.js';
import { PgStore, SCHEMA, connect } from './stores/pg-store.js';

const args = process.argv.slice(2), hackathon = args.includes('--hackathon');
const [rawEmail, name] = args.filter(a => a !== '--hackathon');
const email = String(rawEmail || '').trim().toLowerCase();
if (!email.includes('@') || !name) { console.error('Usage: npm run setup -- you@example.com "Your Name" [--hackathon]'); process.exit(1); }

const site = (process.env.APP_URL || 'https://YOUR-SITE.vercel.app').replace(/\/$/, '');
const pool = connect();
try {
  await pool.query(SCHEMA);
  if (hackathon) {
    const { user, added, link } = await setupHackathonAdmin(new PgStore(pool, 'diamond.rows', [...TABLES, ...HK_TABLES]), { email, name });
    console.log(`Hackathon admin: ${user.name} <${user.email}>${added ? '' : ' (already the admin)'}${user.role ? `, keeping the Diamond role ${user.role}` : ''}\nOpen this link to choose your password. It works once, for ${link.days} days:\n\n${site}/${link.path}\n`);
  } else {
    const store = new PgStore(pool);
    const admin = (await store.one('users', { email })) || await store.insert('users', { email, name, role: 'admin', active: true, label: '' });
    if (admin.role !== 'admin') throw new Error(email + ' already has an account with the role ' + admin.role + '.');
    const out = await createBackend({ store, blobs: null }).call('passwordLink', admin.id, { userId: admin.id });
    if (!out.ok) throw new Error(out.error);
    console.log(`Admin: ${admin.name} <${admin.email}>\nOpen this link to choose your password. It works once, for ${out.data.days} days:\n\n${site}/${out.data.path}\n`);
  }
} finally {
  await pool.end();
}
