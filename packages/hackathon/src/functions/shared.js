// Functions every Hackathon role calls, and the /hackathon page's public ones (D5-5).
import { refuse } from '@diamond/core/lib/util.js';
import { ITERATIONS, sha256, randomToken, pbkdf2, makeLink } from '@diamond/core/lib/passwords.js';
import { COPY, SIGN_IN_NOTE, fill } from '../config/copy.js';
import { setting } from '../config/settings.js';
import { audit, nowIso } from '../engine/access.js';
import * as PV from '../engine/privacy.js';
import { notify } from '../notify/outbox.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const LINK_HOURS = 1, LINK_EVERY_MS = 15 * 60000; // D5-5: a link that works for 1 hour, one request per email per 15 minutes
const ROLES = ['owner', 'coach', 'admin'];

export function register(def, { allowDevLogin, supportEmail }) {
  // Who is signed in: the caller's Hackathon role (null if they are not in the Hackathon) and, for an owner, their
  // owner id and cohort. diamondRole tells the web app whether to ask Diamond too (one account across programmes).
  // privacy says whether the current notice is acknowledged (HK-40), and is null while the notice is switched off
  // (HK-66); reminders, for an owner, whether they get the reminder emails (HK-5).
  def('me', 'any', async ctx => {
    const o = ctx.person?.ownerId ? await ctx.store.get('hk_owners', ctx.person.ownerId) : null;
    const ack = ctx.role && setting('privacy.notice') ? await PV.acknowledged(ctx, ctx.user.id) : null;
    return { id: ctx.user.id, name: ctx.user.name, role: ctx.role, ownerId: o?.id ?? null, cohortId: o?.cohortId ?? null, business: o?.business ?? null, diamondRole: ctx.user.role || null, reminders: o ? !o.remindersOff : null,
      privacy: setting('privacy.notice') ? { version: setting('privacy.noticeVersion'), acknowledgedAt: ack?.at ?? null } : null };
  });

  // HK-66: the note under the Hackathon's sign-in form. {support} is HK_SUPPORT_EMAIL; until it is set, the last
  // sentence sends the owner to their coach.
  def('signInNote', 'public', async () => ({ text: [SIGN_IN_NOTE.text, supportEmail ? fill(SIGN_IN_NOTE.erase, { support: supportEmail }) : SIGN_IN_NOTE.eraseNoSupport].join(' ') }));

  // HK-40: the privacy notice, acknowledged once per version before anything else, and always in the account menu.
  def('privacyNotice', ROLES, async ctx => PV.notice(ctx, supportEmail));
  def('acknowledgePrivacy', ROLES, async ctx => { const r = await PV.acknowledge(ctx); return { version: r.version, acknowledgedAt: r.at }; });

  // D5-5: "Email me a sign-in link" on /hackathon. The answer is the same whoever asks, so it says nothing about who is
  // enrolled. Only a Hackathon person gets a link (Diamond's sign-in does not change): a set-password link that works
  // once, for 1 hour, emailed (HK-5).
  // ponytail: an enrolled email takes a few store writes longer to answer than one that is not; equalise if it matters.
  def('requestSignInLink', 'public', async (ctx, a) => {
    const email = String(a.email || '').trim().toLowerCase();
    if (!EMAIL.test(email)) refuse('input', 'Enter a valid email.');
    const user = await ctx.store.one('users', { email });
    const person = user && user.active !== false ? await ctx.store.one('hk_people', { userId: user.id }) : null;
    if (person && !person.erasedAt) {
      const since = new Date(ctx.now() - LINK_EVERY_MS).toISOString();
      const recent = (await ctx.store.find('hk_outbox', { userId: user.id, kind: 'signInLink' })).some(r => r.createdAt > since);
      if (!recent) { const link = await makeLink(ctx, user, { hours: LINK_HOURS }); await notify(ctx, 'signInLink', user, { link: link.path }, { ownerId: person.ownerId }); }
    }
    return { message: COPY.linkAnswer };
  });

  // Choosing a password from a Hackathon link (/hackathon#/set-password/...). The same credentials as Diamond's
  // setPassword (one account across programmes), with the Hackathon's own audit row (HK-36).
  def('setPassword', 'public', async (ctx, a) => {
    const password = String(a.password || '');
    if (password.length < 10 || password.length > 200) refuse('input', 'Use a password of at least 10 characters.');
    const cred = a.token ? await ctx.store.one('credentials', { linkHash: await sha256(String(a.token)) }) : null;
    const user = cred && cred.linkUntil > ctx.now() ? await ctx.store.get('users', cred.id) : null;
    if (!user || user.active === false) refuse('auth', 'This link has expired or was already used. Ask for a new one with “Email me a sign-in link”.');
    const salt = randomToken();
    await ctx.store.update('credentials', cred.id, { salt, iterations: ITERATIONS, hash: await pbkdf2(password, salt, ITERATIONS), linkHash: null, linkUntil: null, setAt: nowIso(ctx) });
    await audit({ ...ctx, user }, 'Set password', user.name);
    return { userId: user.id };
  });

  // Development and demo only: the Hackathon people, for the test-account picker. Never registered in production.
  if (allowDevLogin) def('accounts', 'public', async ctx => {
    const out = [];
    for (const p of await ctx.store.find('hk_people', {})) {
      const u = await ctx.store.get('users', p.userId);
      const o = p.ownerId ? await ctx.store.get('hk_owners', p.ownerId) : null;
      if (u && u.active !== false && !p.erasedAt) out.push({ id: u.id, name: u.name, email: u.email, hkRole: p.role, label: o?.business || '' });
    }
    return out;
  });
}
