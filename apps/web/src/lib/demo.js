// Demo build only: the real backends run inside the page on sample data, kept in this browser: Diamond's sample
// members and the Hackathon's demo cohort in one store. It exists so the programmes can be reviewed on a phone
// without a server. Never use it for real people.
import { createBackend, MemoryStore, MemoryBlobs, buildSeed, TABLES } from '@diamond/core';
import { createHackathonBackend, HK_TABLES } from '@diamond/hackathon';
import { buildDemoCohort } from '@diamond/hackathon/seed/demo-cohort.js';

const KEY = 'dg_demo_v1';
const ALL = [...TABLES, ...HK_TABLES];
export async function demoTransport() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  let store, blobs;
  if (saved && saved.data) { store = new MemoryStore(saved.data, ALL); blobs = new MemoryBlobs(saved.blobs); }
  else { const s = await buildSeed(Date.now()); store = new MemoryStore(s.store.dump(), ALL); blobs = s.blobs; }
  if (!(await store.find('hk_people', {})).length) await buildDemoCohort({ store }); // also for demo data saved before the Hackathon
  const backend = createBackend({ store, blobs, allowDevLogin: true, allowClock: true });
  const hk = createHackathonBackend({ store, allowDevLogin: true });
  let user = null;
  try { user = sessionStorage.getItem('dg_demo_user'); } catch (e) { user = null; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ data: store.dump(), blobs: blobs.dump() })); } catch (e) { /* storage full or blocked: the demo still runs for this visit */ } };
  return {
    mode: 'demo',
    call: async (fn, args) => { const r = await backend.call(fn, fn === 'accounts' ? null : user, args); persist(); return r; },
    hkCall: async (fn, args) => { const r = await hk.call(fn, user, args); persist(); return r; },
    accounts: async () => { // Diamond's accounts, with each person's Hackathon role beside it (as the dev server does)
      const d = await backend.call('accounts', null, {}), h = await hk.call('accounts', null, {});
      const roles = new Map((h.ok ? h.data : []).map(x => [x.id, x]));
      return d.ok ? { ok: true, data: d.data.map(u => (roles.has(u.id) ? { ...u, hkRole: roles.get(u.id).hkRole, hkLabel: roles.get(u.id).label } : u)) } : d;
    },
    setPassword: async () => ({ ok: false, error: 'The demo has no passwords. Go back and choose who to be.' }),
    login: async id => { user = id; try { sessionStorage.setItem('dg_demo_user', id); } catch (e) { /* ignore */ } return { ok: true }; },
    logout: async () => { user = null; try { sessionStorage.removeItem('dg_demo_user'); } catch (e) { /* ignore */ } },
    reset: async () => { try { localStorage.removeItem(KEY); sessionStorage.removeItem('dg_demo_user'); } catch (e) { /* ignore */ } location.hash = ''; location.reload(); }
  };
}
