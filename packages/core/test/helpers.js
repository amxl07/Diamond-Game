// Shared test setup: build the sample world once, then give each test its own copy.
import { buildSeed } from '../src/seed/sample.js';
import { createBackend } from '../src/backend.js';
import { MemoryStore } from '../src/store/memory-store.js';
import { MemoryBlobs } from '../src/store/memory-blobs.js';

// DIAMOND_TEST_STORE names a module whose makeStore(data) returns another store, so the same tests run
// against Postgres (see apps/api/test). By default the tests use the in-memory store.
const makeStore = process.env.DIAMOND_TEST_STORE ? (await import(process.env.DIAMOND_TEST_STORE)).makeStore : async data => new MemoryStore(data);

export const NOW = Date.parse('2026-11-27T12:00:00+05:30');
let base = null;
export async function world(nowMs = NOW) {
  if (!base) { const s = await buildSeed(NOW); base = { data: s.store.dump(), blobs: s.blobs.dump(), startDates: s.startDates }; }
  const store = await makeStore(base.data), blobs = new MemoryBlobs(base.blobs);
  let clock = nowMs;
  const B = createBackend({ store, blobs, now: () => clock });
  const users = await store.find('users', {});
  const uid = name => { const u = users.find(x => x.name === name); if (!u) throw new Error('No user ' + name); return u.id; };
  const as = name => async (fn, args) => B.call(fn, uid(name), args);
  const mid = name => users.find(x => x.name === name).memberId;
  return { B, store, blobs, as, uid, mid, tick: days => { clock += days * 86400000; }, startDates: base.startDates };
}
export const ok = r => { if (!r.ok) throw new Error(r.code + ': ' + r.error); return r.data; };
