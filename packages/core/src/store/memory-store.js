// The store interface every adapter implements. There is deliberately no delete method:
// nothing in the Diamond Game is ever deleted (Change Log §2.4). Rows are replaced by newer versions.
//
//   get(table, id)            -> row | null
//   find(table, where)        -> rows matching every key in `where` (equality only)
//   one(table, where)         -> first match | null
//   insert(table, row)        -> row (an `id` is assigned if missing)
//   update(table, id, patch)  -> updated row
//   lock(key)                 -> waits until no other transaction holds `key`, then holds it to the end of this one
//                                (Postgres). A no-op here: a backend on a MemoryStore runs one call at a time.
//
// MemoryStore keeps everything in plain objects. It backs the tests, the in-browser demo and
// (with a JSON file underneath) the local development server.
import { randomCode, clone } from '../lib/util.js';

export const TABLES = ['users', 'cohorts', 'members', 'engagements', 'assignmentLog', 'artefacts', 'reviews', 'gates', 'gateDecisions',
  'seals', 'items', 'ledger', 'notes', 'files', 'chains', 'readings', 'caStatements', 'points', 'weeks', 'council', 'integrity',
  'viewLog', 'audit', 'settings', 'lists', 'certificates', 'throttle', 'credentials'];

export const newId = table => table.slice(0, 3) + '_' + Date.now().toString(36) + randomCode(5).toLowerCase();

export class MemoryStore {
  // tables: the tables this store knows. Diamond's by default; the Hackathon adds its own (HK_TABLES).
  constructor(data, tables = TABLES) {
    this.tables = tables;
    this.data = {};
    for (const t of tables) this.data[t] = new Map();
    if (data) this.load(data);
  }
  load(data) { for (const t of this.tables) for (const r of data[t] || []) this.data[t].set(r.id, clone(r)); }
  dump() { const o = {}; for (const t of this.tables) o[t] = [...this.data[t].values()]; return clone(o); }
  table(t) { const m = this.data[t]; if (!m) throw new Error('Unknown table ' + t); return m; }
  async get(t, id) { const r = this.table(t).get(id); return r ? clone(r) : null; }
  async find(t, where = {}) {
    const keys = Object.keys(where); const out = [];
    for (const r of this.table(t).values()) if (keys.every(k => r[k] === where[k])) out.push(clone(r));
    return out;
  }
  async one(t, where) { const r = await this.find(t, where); return r[0] || null; }
  async insert(t, row) {
    const r = clone(row); if (!r.id) r.id = newId(t);
    if (this.table(t).has(r.id)) throw new Error(`Duplicate id ${r.id} in ${t}`);
    this.table(t).set(r.id, r); return clone(r);
  }
  async update(t, id, patch) {
    const cur = this.table(t).get(id); if (!cur) throw new Error(`No row ${id} in ${t}`);
    const next = Object.assign(cur, clone(patch), { id }); return clone(next);
  }
  async lock() {}
}
