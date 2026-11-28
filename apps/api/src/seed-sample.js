// Loads a small sample world so every state of the app can be seen: four members, their coach and their Cluster
// partner, all sharing one password. No sample admin. Every row carries sample: true, so it can be removed with
//   delete from diamond.rows where doc->>'sample' = 'true';
//   npm run seed:sample            (reads DATABASE_URL, and optionally SUPABASE_URL + SUPABASE_SECRET_KEY, from .env)
import { buildSeed, MemoryStore, createBackend } from '@diamond/core';
import { SCHEMA, connect } from './stores/pg-store.js';
import { SupabaseBlobs } from './blobs/blobs.js';

const MEMBERS = ['Ravi Varma', 'Divya Nair', 'Arjun Pillai', 'Joseph Mathew'];
const STAFF = { u_coach: 'deepa.coach@example.in', u_pn: 'thomas.partner@example.in' };
const PASSWORD = process.env.SAMPLE_PASSWORD || 'DiamondSample26';

const seed = await buildSeed(Date.now());
const all = seed.store.dump();
const memberIds = new Set(all.members.filter(m => MEMBERS.includes(m.name)).map(m => m.id));
const engIds = new Set(all.engagements.filter(e => memberIds.has(e.memberId)).map(e => e.id));
const readingIds = new Set(all.readings.filter(r => memberIds.has(r.memberId)).map(r => r.id));
const cohortIds = new Set(all.members.filter(m => memberIds.has(m.id)).map(m => m.cohortId));
const keep = (t, r) => {
  if (t === 'users') return memberIds.has(r.memberId) || r.id in STAFF;
  if (t === 'cohorts') return cohortIds.has(r.id);
  if (t === 'members') return memberIds.has(r.id);
  if (['settings', 'lists', 'throttle', 'credentials'].includes(t)) return false;
  if (r.memberId) return memberIds.has(r.memberId);
  if (r.engagementId) return engIds.has(r.engagementId);
  if (r.readingId) return readingIds.has(r.readingId);
  return false;
};
const subset = {};
for (const [t, rows] of Object.entries(all)) subset[t] = rows.filter(r => keep(t, r));
for (const u of subset.users) if (STAFF[u.id]) u.email = STAFF[u.id];
for (const c of subset.cohorts) c.name = 'Sample: ' + c.name;

// Passwords through the core's own functions, with a throwaway admin that is not saved.
const store = new MemoryStore(Object.assign({}, subset, { users: subset.users.concat({ id: 'tmp_admin', name: 'Setup', role: 'admin', active: true, email: 'setup@example.in' }) }));
const B = createBackend({ store, blobs: null });
for (const u of subset.users) {
  const link = await B.call('passwordLink', 'tmp_admin', { userId: u.id });
  const set = link.ok && await B.call('setPassword', null, { token: link.data.path.split('/').pop(), password: PASSWORD });
  if (!set || !set.ok) throw new Error('Could not set a password for ' + u.name);
}
subset.credentials = (await store.find('credentials', {}));

const pool = connect();
try {
  await pool.query(SCHEMA);
  const emails = subset.users.map(u => u.email);
  const { rows: clash } = await pool.query(`select doc->>'email' as email from diamond.rows where tbl = 'users' and doc->>'email' = any($1)`, [emails]);
  if (clash.length) throw new Error('Sample already loaded (' + clash.map(r => r.email).join(', ') + '). Remove it first.');
  const client = await pool.connect();
  try {
    await client.query('begin');
    for (const [t, rows] of Object.entries(subset)) {
      if (!rows.length) continue;
      const json = JSON.stringify(rows.map(doc => ({ tbl: t, id: doc.id, doc: Object.assign(doc, { sample: true }) })));
      await client.query(`insert into diamond.rows (tbl, id, doc) select x->>'tbl', x->>'id', x->'doc' from json_array_elements($1::json) x`, [json]);
    }
    await client.query('commit');
  } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }

  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const files = subset.files.map(f => f.id), bytes = seed.blobs.dump();
  if (process.env.SUPABASE_URL && key) {
    const blobs = new SupabaseBlobs({ url: process.env.SUPABASE_URL, key, bucket: process.env.STORAGE_BUCKET || 'evidence' });
    for (const id of files) if (bytes[id]) await blobs.put(id, bytes[id]);
    console.log(`Uploaded ${files.length} sample files.`);
  } else console.log(`Skipped ${files.length} sample files: add SUPABASE_URL and SUPABASE_SECRET_KEY to .env to upload them.`);

  console.log(`Loaded ${Object.values(subset).reduce((n, r) => n + r.length, 0)} rows. Sign in with these, password ${PASSWORD}:`);
  for (const u of subset.users) console.log(`  ${u.role.padEnd(8)} ${u.name.padEnd(16)} ${u.email}`);
} finally {
  await pool.end();
}
