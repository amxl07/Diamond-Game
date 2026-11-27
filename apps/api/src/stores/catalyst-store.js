// Catalyst Data Store adapter for the store interface (get, find, one, insert, update; no delete).
//
// Table design: every Diamond table is a Data Store table with
//   id      Text (unique)   our own id, so rows are portable between stores
//   doc     Text            the whole row as JSON
//   plus one indexed Text/Number column per key the engine filters on (see INDEXED below).
// Queries use ZCQL on the indexed columns; any other filter keys are applied in memory.
// Results are cached for the length of one request, keyed by the query, so a screen that asks for the
// same rows twice costs one round trip. Writes update the cache.
//
// VERIFY ON CATALYST (Phase 4): column types and the Text size limit for `doc`; ZCQL's row limit per query
// (paged below at 300); and that Data Store writes are not transactional, so a function that fails halfway
// can leave a partial write. Every engine function writes its most important row last to limit the damage.

export const INDEXED = {
  users: ['email', 'role', 'memberId'], cohorts: [], members: ['status', 'cohortId'], engagements: ['memberId', 'coachId', 'partnerId', 'year', 'status'],
  assignmentLog: ['memberId'], artefacts: ['engagementId', 'memberId', 'type', 'status', 'readingId'], reviews: ['artefactId', 'engagementId'],
  gates: ['engagementId', 'memberId', 'type', 'status'], gateDecisions: ['gateId', 'engagementId'], seals: ['memberId', 'gateId', 'engagementId'],
  items: ['engagementId', 'memberId', 'type'], ledger: ['engagementId', 'memberId', 'sourceId'], notes: ['engagementId', 'itemId'], files: ['memberId', 'engagementId'],
  chains: ['memberId', 'status'], readings: ['memberId', 'chainId', 'caCode', 'status'], caStatements: ['readingId', 'status'], points: ['engagementId', 'memberId'],
  weeks: ['engagementId', 'weekStart'], council: ['memberId'], integrity: ['memberId', 'status'], viewLog: ['memberId'], audit: ['memberId'], settings: [], lists: [], certificates: ['chainId', 'memberId'], throttle: []
};
const PAGE = 300;
const q = v => (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");

export class CatalystStore {
  constructor(catalystApp) {
    this.app = catalystApp;
    this.zcql = catalystApp.zcql();
    this.ds = catalystApp.datastore();
    this.cache = new Map();   // signature -> array of ids
    this.rows = new Map();    // `${table}:${id}` -> { rowid, row }
  }
  async select(table, where) {
    const keys = Object.keys(where).filter(k => INDEXED[table].includes(k) || k === 'id');
    const cond = keys.map(k => `${k} = ${q(where[k])}`).join(' AND ');
    const out = [];
    for (let off = 1; ; off += PAGE) {
      const res = await this.zcql.executeZCQLQuery(`SELECT ROWID, doc FROM ${table}${cond ? ' WHERE ' + cond : ''} LIMIT ${off}, ${PAGE}`);
      const batch = (res || []).map(r => r[table]);
      for (const b of batch) { const row = JSON.parse(b.doc); this.rows.set(table + ':' + row.id, { rowid: b.ROWID, row }); out.push(row); }
      if (batch.length < PAGE) break;
    }
    return out;
  }
  async find(table, where = {}) {
    const sig = table + '|' + JSON.stringify(Object.keys(where).sort().map(k => [k, where[k]]));
    let rows;
    if (this.cache.has(sig)) rows = this.cache.get(sig).map(id => this.rows.get(table + ':' + id).row);
    else { rows = await this.select(table, where); this.cache.set(sig, rows.map(r => r.id)); }
    const keys = Object.keys(where);
    return rows.filter(r => keys.every(k => r[k] === where[k])).map(r => JSON.parse(JSON.stringify(r)));
  }
  async one(table, where) { return (await this.find(table, where))[0] || null; }
  async get(table, id) {
    const hit = this.rows.get(table + ':' + id);
    if (hit) return JSON.parse(JSON.stringify(hit.row));
    const r = await this.select(table, { id });
    return r[0] ? JSON.parse(JSON.stringify(r[0])) : null;
  }
  columns(table, row) {
    const c = { id: row.id, doc: JSON.stringify(row) };
    for (const k of INDEXED[table]) if (row[k] !== undefined && row[k] !== null) c[k] = row[k];
    return c;
  }
  async insert(table, row) {
    const r = JSON.parse(JSON.stringify(row));
    if (!r.id) r.id = table.slice(0, 3) + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const saved = await this.ds.table(table).insertRow(this.columns(table, r));
    this.rows.set(table + ':' + r.id, { rowid: saved.ROWID, row: r });
    for (const [sig, ids] of this.cache) if (sig.startsWith(table + '|')) {
      const where = Object.fromEntries(JSON.parse(sig.slice(table.length + 1)));
      if (Object.keys(where).every(k => r[k] === where[k])) ids.push(r.id);
    }
    return JSON.parse(JSON.stringify(r));
  }
  async update(table, id, patch) {
    let hit = this.rows.get(table + ':' + id);
    if (!hit) { await this.get(table, id); hit = this.rows.get(table + ':' + id); }
    if (!hit) throw new Error(`No row ${id} in ${table}`);
    const next = Object.assign({}, hit.row, JSON.parse(JSON.stringify(patch)), { id });
    await this.ds.table(table).updateRow(Object.assign({ ROWID: hit.rowid }, this.columns(table, next)));
    this.rows.set(table + ':' + id, { rowid: hit.rowid, row: next });
    return JSON.parse(JSON.stringify(next));
  }
}
