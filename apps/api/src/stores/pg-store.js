// Postgres store (Supabase). Same interface as MemoryStore: get, find, one, insert, update, and no delete.
//
// One table holds every row: (tbl, id) is the key and doc is the whole row as JSON. doc is `json` rather than
// `jsonb` so key order survives (some screens list stored objects, like review checks, in the order saved).
// The GIN index on doc::jsonb makes find() an indexed containment query. The table lives in its own schema
// with row level security on and no policies, so Supabase's public Data API cannot reach it; this server
// connects as the table owner, which RLS does not restrict.
import pg from 'pg';
import { TABLES, newId, util } from '@diamond/core';

export const SCHEMA = `
create schema if not exists diamond;
create table if not exists diamond.rows (
  seq bigint generated always as identity,
  tbl text not null,
  id text not null,
  doc json not null,
  primary key (tbl, id)
);
create index if not exists rows_doc on diamond.rows using gin ((doc::jsonb) jsonb_path_ops);
alter table diamond.rows enable row level security;`;

export class PgStore {
  // db: anything with query(sql, params) -> { rows }: a pg pool or client, or PGlite in the tests.
  // tables: the tables this store knows. Diamond's by default; the Hackathon adds its own (HK_TABLES).
  constructor(db, table = 'diamond.rows', tables = TABLES) { this.db = db; this.t = table; this.tables = tables; }
  check(t) { if (!this.tables.includes(t)) throw new Error('Unknown table ' + t); }
  async get(t, id) {
    this.check(t);
    const { rows } = await this.db.query(`select doc from ${this.t} where tbl = $1 and id = $2`, [t, id]);
    return rows[0] ? rows[0].doc : null;
  }
  async find(t, where = {}) {
    this.check(t);
    const { rows } = await this.db.query(`select doc from ${this.t} where tbl = $1 and doc::jsonb @> $2::jsonb order by seq`, [t, JSON.stringify(where)]);
    const keys = Object.keys(where); // containment also matches inside arrays; keep MemoryStore's exact equality
    return rows.map(r => r.doc).filter(r => keys.every(k => r[k] === where[k]));
  }
  async one(t, where) { return (await this.find(t, where))[0] || null; }
  async insert(t, row) {
    this.check(t);
    const r = util.clone(row); if (!r.id) r.id = newId(t);
    await this.db.query(`insert into ${this.t} (tbl, id, doc) values ($1, $2, $3)`, [t, r.id, JSON.stringify(r)]);
    return util.clone(r);
  }
  async update(t, id, patch) {
    this.check(t);
    const { rows } = await this.db.query(`select doc from ${this.t} where tbl = $1 and id = $2 for update`, [t, id]);
    if (!rows[0]) throw new Error(`No row ${id} in ${t}`);
    const next = Object.assign(rows[0].doc, util.clone(patch), { id });
    await this.db.query(`update ${this.t} set doc = $3 where tbl = $1 and id = $2`, [t, id, JSON.stringify(next)]);
    return util.clone(next);
  }
  // Held until the transaction ends (each Vercel request is one), so two requests that read, change and write back the
  // same rows run one after the other. A transaction-level lock, so it works through Supabase's transaction pooler.
  async lock(key) { await this.db.query('select pg_advisory_xact_lock(hashtext($1))', [key]); }
}

// A small pool per Vercel instance. Use Supabase's transaction pooler URL (port 6543): it shares a few real
// connections between every instance, and node-postgres's unnamed statements work through it.
export function connect(url = process.env.DATABASE_URL || process.env.POSTGRES_URL) {
  if (!url) throw new Error('Set DATABASE_URL to the Supabase transaction pooler connection string.');
  const u = new URL(url);
  u.searchParams.delete('sslmode'); // node-postgres would let it override the ssl setting below
  // Supabase signs its certificate with its own CA. Put that certificate in DATABASE_CA to verify the server;
  // without it the connection is still encrypted, but the server's identity is not checked.
  const ssl = ['localhost', '127.0.0.1'].includes(u.hostname) ? false : process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA } : { rejectUnauthorized: false };
  return new pg.Pool({ connectionString: u.href, ssl, max: 5 });
}
