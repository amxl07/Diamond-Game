// makeStore(data) for packages/core/test/helpers.js: a PgStore on PGlite (Postgres in WebAssembly, in this
// process). One database per test file; each world gets its own copy of the table, loaded in one statement.
import { PGlite } from '@electric-sql/pglite';
import { PgStore, SCHEMA } from '../src/stores/pg-store.js';

let db = null, n = 0;
export async function makeStore(data) {
  if (!db) { db = new PGlite(); await db.exec(SCHEMA); }
  const table = 'diamond.w' + ++n;
  await db.exec(`create table ${table} (like diamond.rows including all)`);
  const rows = Object.entries(data).flatMap(([tbl, list]) => list.map(doc => ({ tbl, id: doc.id, doc })));
  await db.query(`insert into ${table} (tbl, id, doc) select x->>'tbl', x->>'id', x->'doc' from json_array_elements($1::json) x`, [JSON.stringify(rows)]);
  return new PgStore(db, table);
}
