// The only way the screens reach data: call(functionName, args) for Diamond and hkCall(functionName, args) for the
// Hackathon. Two transports share this shape.
//   http: POST {API_BASE}/call/{fn} (or /hk/call/{fn}) with the session token. The browser never touches the database.
//   demo: the same backends running in the page with sample data (demo build only).
import { ruleIds } from '@diamond/hackathon/config/rule-ids.js';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';
const AUTH_MODE = import.meta.env.VITE_AUTH_MODE || 'dev'; // dev: test-account picker (local); password: email and password (Vercel)

export class ApiError extends Error { constructor(msg, code, details, rules = []) { super(msg); this.code = code; this.details = details; this.rules = rules; } }

// D5-5: the Hackathon's own entry, /hackathon. It shows the Hackathon's sign-in and opens the Hackathon after it.
export const onHackathonPage = () => /^\/hackathon\/?$/.test(location.pathname);
// HK-38: owners see a refusal's words only; coaches and admins also see its rule IDs. The Hackathon shell says who
// is looking.
let hkViewer = null;
export const setHkViewer = role => { hkViewer = role; };
export const isOwnerViewer = () => hkViewer === 'owner';

let token = null;
try { token = sessionStorage.getItem('dg_token'); } catch (e) { token = null; }
const saveToken = t => { token = t; try { t ? sessionStorage.setItem('dg_token', t) : sessionStorage.removeItem('dg_token'); } catch (e) { /* storage unavailable */ } };

function httpTransport() {
  const post = async (path, body) => {
    const res = await fetch(API_BASE + path, { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body || {}) });
    let out; try { out = await res.json(); } catch (e) { out = { ok: false, code: 'bug', error: 'The server sent an unreadable answer (' + res.status + ').' }; }
    return out;
  };
  return {
    mode: AUTH_MODE,
    call: (fn, args) => post('/call/' + fn, args),
    hkCall: (fn, args) => post('/hk/call/' + fn, args),
    accounts: async () => { const r = await fetch(API_BASE + '/dev/accounts'); return r.json(); },
    login: async userId => { const r = await post('/dev/login', { userId }); if (r.ok) saveToken(r.data.token); return r; },
    signIn: async (email, password) => { const r = await post('/auth/login', { email, password }); if (r.ok) saveToken(r.data.token); return r; },
    setPassword: async (link, password, hk) => { const r = await post(hk ? '/hk/auth/set-password' : '/auth/set-password', { token: link, password }); if (r.ok) saveToken(r.data.token); return r; },
    logout: async () => { saveToken(null); }
  };
}

let transport = null;
export async function getTransport() {
  if (transport) return transport;
  if (typeof __DEMO__ !== 'undefined' && __DEMO__) { const { demoTransport } = await import('./demo.js'); transport = await demoTransport(); }
  else transport = httpTransport();
  return transport;
}
export async function call(fn, args) {
  const t = await getTransport();
  const r = await t.call(fn, args || {});
  if (!r.ok) throw new ApiError(r.error || 'Request failed', r.code, r.details);
  return r.data;
}
export async function hkCall(fn, args) {
  const t = await getTransport();
  const r = await t.hkCall(fn, args || {});
  if (!r.ok) { const { ids, text } = ruleIds(r.error || 'Request failed'); throw new ApiError(isOwnerViewer() ? text : r.error || 'Request failed', r.code, r.details, ids); }
  return r.data;
}
