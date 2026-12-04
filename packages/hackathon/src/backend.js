// The Hackathon's one door, the same shape as Diamond's (packages/core/src/backend.js):
//   Check 1, who are you: the user row must exist and be active (the host signed them in).
//   Check 2, your role: the person's Hackathon role (hk_people) must be one the function lists. A person with no
//            Hackathon role reaches nothing (V11).
//   Check 3, assignment: each function reaches an owner's records only through access.reach() (V1, V8).
// Refusals of checks 1 to 3 go to the audit log, marked programme "hackathon". There is no delete anywhere.
import { Refusal, clone } from '@diamond/core/lib/util.js';
import { register as owner } from './functions/owner.js';
import { register as coach } from './functions/coach.js';
import { register as shared } from './functions/shared.js';
import { register as admin } from './functions/admin.js';

const AUDITED = ['auth', 'role', 'assign', 'nofn', 'rate'];

async function who(store, userId) {
  const user = userId ? await store.get('users', userId) : null;
  if (!user || user.active === false) throw new Refusal('auth', 'Sign in first.');
  const person = await store.one('hk_people', { userId: user.id });
  return { user, person, role: person?.role || null };
}

// The context a function receives. Exported for engine tests that take steps no function offers yet.
export async function engineCtx(store, now, userId) {
  return { store, now, ...(await who(store, userId)) };
}

// roles: a list of Hackathon roles; 'any' for anyone signed in, Hackathon role or not (only `me`, which tells the web
// app which programmes a person is in); 'public' for no one signed in (the dev account list); 'job' for the
// scheduled job. `me` is never audited: the web app asks it on every page load.
export function createHackathonBackend({ store, clock = () => Date.now(), allowDevLogin = false }) {
  const FN = {};
  const def = (name, roles, fn) => { if (FN[name]) throw new Error('Duplicate function ' + name); FN[name] = { roles, fn }; };
  owner(def); coach(def); admin(def); shared(def, { allowDevLogin });

  async function call(name, userId, args) {
    const f = FN[name];
    const ctx = { store, now: clock, user: null, person: null, role: null };
    try {
      if (!f) throw new Refusal('nofn', 'No such function. There is no way to do that.');
      if (f.roles === 'job') {
        if (userId !== '__job__') throw new Refusal('role', 'Only the scheduled job does this.');
        Object.assign(ctx, { user: { id: 'job', name: 'Scheduled job' }, role: 'job' });
      } else if (f.roles !== 'public') {
        Object.assign(ctx, await who(store, userId));                                   // check 1
        if (f.roles !== 'any') {
          if (!ctx.role) throw new Refusal('role', 'You are not in the Hackathon.');       // V11
          if (!f.roles.includes(ctx.role)) throw new Refusal('role', 'Your role cannot do this.'); // check 2
        }
      }
      return { ok: true, data: clone(await f.fn(ctx, clone(args || {}))) };
    } catch (e) {
      if (e instanceof Refusal) {
        if (AUDITED.includes(e.code) && name !== 'me') {
          try {
            await store.insert('audit', { userId: ctx.user?.id ?? null, role: ctx.role || 'public', action: 'Refused ' + name, detail: e.code + ': ' + e.message, programme: 'hackathon', at: new Date(clock()).toISOString() });
          } catch (_) { /* the audit must never mask the refusal */ }
        }
        return { ok: false, code: e.code, error: e.message, details: e.details };
      }
      if (typeof console !== 'undefined') console.error('[hackathon] ' + name, e);
      return { ok: false, code: 'bug', error: 'Something went wrong in ' + name + ': ' + e.message };
    }
  }
  return { call, functions: () => Object.keys(FN).sort() };
}
