// Demo build only: the real core backend runs inside the page on sample data, kept in this browser.
// It exists so the programme can be reviewed on a phone without a server. Never use it for real members.
import { createBackend, MemoryStore, MemoryBlobs, buildSeed } from '@diamond/core';

const KEY = 'dg_demo_v1';
export async function demoTransport() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  let store, blobs;
  if (saved && saved.data) { store = new MemoryStore(saved.data); blobs = new MemoryBlobs(saved.blobs); }
  else { const s = await buildSeed(Date.now()); store = s.store; blobs = s.blobs; }
  const backend = createBackend({ store, blobs, allowDevLogin: true, allowClock: true });
  let user = null;
  try { user = sessionStorage.getItem('dg_demo_user'); } catch (e) { user = null; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ data: store.dump(), blobs: blobs.dump() })); } catch (e) { /* storage full or blocked: the demo still runs for this visit */ } };
  return {
    mode: 'demo',
    call: async (fn, args) => { const r = await backend.call(fn, fn === 'accounts' ? null : user, args); persist(); return r; },
    accounts: () => backend.call('accounts', null, {}),
    setPassword: async () => ({ ok: false, error: 'The demo has no passwords. Go back and choose who to be.' }),
    login: async id => { user = id; try { sessionStorage.setItem('dg_demo_user', id); } catch (e) { /* ignore */ } return { ok: true }; },
    logout: async () => { user = null; try { sessionStorage.removeItem('dg_demo_user'); } catch (e) { /* ignore */ } },
    reset: async () => { try { localStorage.removeItem(KEY); sessionStorage.removeItem('dg_demo_user'); } catch (e) { /* ignore */ } location.hash = ''; location.reload(); }
  };
}
