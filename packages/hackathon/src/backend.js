// The Hackathon's one door, the same shape as Diamond's (packages/core/src/backend.js):
//   Check 1, who are you: the user row must exist and be active (the host signed them in).
//   Check 2, your role: the person's Hackathon role (hk_people) must be one the function lists. A person with no
//            Hackathon role reaches nothing (V11).
//   Check 3, assignment: each function reaches an owner's records only through access.reach() (V1, V8).
//   Then the privacy notice, while it is switched on: a Hackathon person reaches nothing else until they have
//            acknowledged its current version (HK-40). Since 12 December 2026 it is off: a note on the sign-in page
//            says the same (HK-66).
// Refusals of checks 1 to 3 go to the Hackathon's own audit log, hk_audit (HK-36). Rule and input refusals, where the
// app stopped someone, go to hk_refusals as content-free facts (HK-54, engine/refusals.js). There is no delete anywhere.
import { Refusal, clone } from '@diamond/core/lib/util.js';
import { setting } from './config/settings.js';
import { register as owner } from './functions/owner.js';
import { register as coach } from './functions/coach.js';
import { register as shared } from './functions/shared.js';
import { register as admin } from './functions/admin.js';
import { log } from './notify/log.js';
import { DEFAULT_CAP } from './notify/outbox.js';
import { record as recordRefusal, RECORDED } from './engine/refusals.js';

const AUDITED = ['auth', 'role', 'assign', 'nofn', 'rate'];

const NO_NOTICE = ['me', 'privacyNotice', 'acknowledgePrivacy']; // HK-40: what a person reaches before acknowledging

async function who(store, userId) {
  const user = userId ? await store.get('users', userId) : null;
  if (!user || user.active === false) throw new Refusal('auth', 'Sign in first.');
  const found = await store.one('hk_people', { userId: user.id });
  const person = found && !found.erasedAt ? found : null; // HK-42: an erased owner is no longer in the Hackathon
  return { user, person, role: person?.role || null };
}

// The context a function receives. Exported for engine tests that take steps no function offers yet.
export async function engineCtx(store, now, userId) {
  return { store, now, ...(await who(store, userId)) };
}

// roles: a list of Hackathon roles; 'any' for anyone signed in, Hackathon role or not (only `me`, which tells the web
// app which programmes a person is in); 'public' for no one signed in (the dev account list); 'job' for the
// scheduled job. `me` is never audited: the web app asks it on every page load. supportEmail (HK_SUPPORT_EMAIL) goes
// into the privacy notice and the emails' footer. mailer, appUrl and mailCap send the emails (HK-5; mailFromEnv in
// notify/outbox.js reads them from the environment). Without a mailer every email is held: nothing leaves the app.
export function createHackathonBackend({ store, clock = () => Date.now(), allowDevLogin = false, supportEmail = null, mailer = log(), appUrl = '', mailCap = DEFAULT_CAP }) {
  const mail = { mailer, appUrl, support: supportEmail, cap: mailCap };
  const FN = {};
  const def = (name, roles, fn) => { if (FN[name]) throw new Error('Duplicate function ' + name); FN[name] = { roles, fn }; };
  owner(def); coach(def); admin(def); shared(def, { allowDevLogin, supportEmail });

  // One call at a time in this backend. On Vercel each request has its own backend and transaction, and own() locks
  // the owner in the database; the dev server, the demo and the tests share one backend with no transactions, so this
  // stops two calls from interleaving their reads and writes there.
  let last = Promise.resolve();
  function call(name, userId, args) {
    const run = last.then(() => dispatch(name, userId, args));
    last = run.catch(() => {});
    return run;
  }

  async function dispatch(name, userId, args) {
    const f = FN[name];
    const ctx = { store, now: clock, mail, user: null, person: null, role: null };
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
        if (setting('privacy.notice') && ctx.role && !NO_NOTICE.includes(name) && !(await store.one('hk_privacy', { userId: ctx.user.id, version: setting('privacy.noticeVersion') })))
          throw new Refusal('rule', 'HK-40 Read the privacy notice first, then carry on.');
      }
      return { ok: true, data: clone(await f.fn(ctx, clone(args || {}))) };
    } catch (e) {
      if (e instanceof Refusal) {
        if (AUDITED.includes(e.code) && name !== 'me') {
          try {
            await store.insert('hk_audit', { userId: ctx.user?.id ?? null, role: ctx.role || 'public', action: 'Refused ' + name, detail: e.code + ': ' + e.message, at: new Date(clock()).toISOString() });
          } catch (_) { /* the audit must never mask the refusal */ }
        }
        if (RECORDED.includes(e.code)) {
          try { await recordRefusal(ctx, name, e, args); } catch (_) { /* nor must the refusal log (HK-54) */ }
        }
        return { ok: false, code: e.code, error: e.message, details: e.details };
      }
      if (typeof console !== 'undefined') console.error('[hackathon] ' + name, e); // the details stay in the server log
      return { ok: false, code: 'bug', error: 'Something went wrong on our side. Try again; if it keeps happening, tell the programme team.' };
    }
  }
  return { call, functions: () => Object.keys(FN).sort() };
}
