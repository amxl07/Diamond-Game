// The one door. Every request from any screen arrives here as call(functionName, userId, args).
//   Check 1, who are you: the caller's identity was established by the host (password sign-in in
//            production, a signed dev session locally); here the user row must exist and be active.
//   Check 2, your role: each function lists the roles allowed to call it.
//   Check 3, assignment: each function checks the record is yours or assigned to you (engine/core.js reach()).
// Refusals of checks 1–3 are written to the audit log. There is no delete function anywhere.
import { Refusal, clone } from './lib/util.js';
import { register as member } from './functions/member.js';
import { register as staff } from './functions/staff.js';
import { register as admin } from './functions/admin.js';
import * as E from './engine/core.js';

export function createBackend({ store, blobs, now = () => Date.now(), allowDevLogin = false, allowClock = false }) {
  const FN = {};
  const def = (name, roles, fn) => { if (FN[name]) throw new Error('Duplicate function ' + name); FN[name] = { roles, fn }; };
  member(def); staff(def); admin(def);
  // Who is signed in: the screens use it to pick the right home. Returns nothing the caller does not already own.
  def('me', ['member', 'coach', 'partner', 'admin'], async ctx => ({ id: ctx.user.id, name: ctx.user.name, role: ctx.user.role, memberId: ctx.user.memberId || null, demoClock: allowClock }));
  let offsetDays = 0;
  const clock = () => now() + offsetDays * 86400000;

  if (allowDevLogin) {
    // Development and demo only: lists test accounts so a tester can pick one. Never registered in production.
    def('accounts', 'public', async ctx => (await ctx.store.find('users', {})).filter(u => u.active !== false).map(u => ({ id: u.id, name: u.name, role: u.role, label: u.label || '', email: u.email })));
  }
  if (allowClock) {
    def('setClock', ['admin'], async (ctx, a) => {
      const d = Number(a.offsetDays); if (!Number.isInteger(d) || d < 0 || d > 400) throw new Refusal('input', 'Move the demo clock forward 0 to 400 days.');
      offsetDays = d; await E.audit(ctx, 'Demo clock moved', '+' + d + ' days'); return { offsetDays: d, today: E.today(ctx) };
    });
  }

  // One call at a time in this backend, so two calls never interleave their reads and writes. On Vercel each request
  // has its own backend and transaction, and the caller's lock below does the same job across requests.
  let last = Promise.resolve();
  function call(name, userId, args) {
    const run = last.then(() => dispatch(name, userId, args));
    last = run.catch(() => {});
    return run;
  }

  async function dispatch(name, userId, args) {
    const f = FN[name];
    let user = null;
    const ctx = { store, blobs, now: clock, user: null };
    try {
      if (!f) throw new Refusal('nofn', 'No such function. There is no way to do that.');
      if (f.roles !== 'public') {
        if (userId === '__job__') user = { id: 'job', role: 'job', name: 'Scheduled job' };
        else user = userId ? await store.get('users', userId) : null;              // check 1
        if (!user || user.active === false) throw new Refusal('auth', 'Sign in first.');
        if (!f.roles.includes(user.role)) throw new Refusal('role', 'Your role cannot do this.'); // check 2
        ctx.user = user;
        // A person's calls run one after another (two tabs, two quick taps): functions read a row, change it and write
        // it back. A transaction lock in Postgres; nothing on a MemoryStore, where the queue above does it.
        if (user.id !== 'job') await store.lock('user:' + user.id);
      }
      const data = await f.fn(ctx, clone(args || {}));
      return { ok: true, data: clone(data) };
    } catch (e) {
      if (e instanceof Refusal) {
        if (['auth', 'role', 'assign', 'wall', 'nofn', 'rate'].includes(e.code)) {
          try { await store.insert('audit', { userId: user ? user.id : null, role: user ? user.role : 'public', action: 'Refused ' + name, detail: e.code + ': ' + e.message, at: new Date(clock()).toISOString() }); } catch (_) { /* audit must never mask the refusal */ }
        }
        return { ok: false, code: e.code, error: e.message, details: e.details };
      }
      if (typeof console !== 'undefined') console.error('[diamond] ' + name, e); // the details stay in the server log
      return { ok: false, code: 'bug', error: 'Something went wrong on our side. Try again; if it keeps happening, tell the Community.' };
    }
  }
  async function userByEmail(email) { return store.one('users', { email: String(email || '').toLowerCase() }); }
  return { call, functions: () => Object.keys(FN).sort(), userByEmail, today: () => new Date(clock() + 330 * 60000).toISOString().slice(0, 10) };
}
