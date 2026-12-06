// The outbox (HK-5). Every notice is first an hk_outbox row, then sent at once through the mailer:
//
//   hk_outbox: { to, userId, ownerId, aboutOwners, kind, key, subject, body, status, attempts, lastError, createdAt,
//                sentAt, sentOn, providerId }
//   status: queued  today's sends reached the cap, so it waits for the daily job;
//           sent;
//           failed  the provider refused or did not answer: the daily job tries again, up to MAX_ATTEMPTS in all;
//           held    no key is set (tests, local, a preview without one): nothing leaves the app.
//
// `key` makes a notice once only (a reminder per window, a digest per coach per day), so the daily job can run twice.
// ownerId is the owner a notice is about and aboutOwners the owners a digest names, so erasure finds them (HK-42).
// ctx.mail = { mailer, appUrl, support, cap } comes from the backend (mailFromEnv on the server).
import { istDate, addDays, refuse } from '@diamond/core/lib/util.js';
import { setting } from '../config/settings.js';
import { EMAILS, EMAIL_SIGNOFF, EMAIL_FOOTER, EMAIL_FOOTER_NO_SUPPORT, EMAIL_REMINDERS, fill } from '../config/copy.js';
import { nowIso } from '../engine/access.js';
import { resend } from './resend.js';
import { log } from './log.js';

export const MAX_ATTEMPTS = 3, DEFAULT_CAP = 100; // Resend's free plan: 100 a day
const WARN_SHARE = 0.8; // HK-5: "Pro when a day passes 80 sends", 80 of the free plan's 100
const STATUSES = ['queued', 'sent', 'failed', 'held'];

/* ---------------- configuration (apps/api reads the environment) ---------------- */
// The provider is notify.provider. Without its key the log adapter holds every email. Without HK_MAIL_FROM, Resend's
// shared test sender is used: it delivers only to the Resend account's own address.
const ADAPTERS = {
  resend: env => env.RESEND_API_KEY && resend({ apiKey: env.RESEND_API_KEY, from: env.HK_MAIL_FROM || 'Be The Rod Hackathon <onboarding@resend.dev>' }),
};
// Links go to APP_URL; on Vercel without it, the production domain or this preview's branch address.
const siteOf = env => {
  const host = env.VERCEL_ENV === 'production' ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_BRANCH_URL || env.VERCEL_URL;
  return (env.APP_URL || (host ? 'https://' + host : '')).replace(/\/$/, '');
};
export const mailFromEnv = env => ({
  mailer: ADAPTERS[setting('notify.provider')]?.(env) || log(),
  mailCap: Number(env.HK_MAIL_DAILY_CAP) >= 1 ? Math.floor(Number(env.HK_MAIL_DAILY_CAP)) : DEFAULT_CAP,
  supportEmail: env.HK_SUPPORT_EMAIL || null,
  appUrl: siteOf(env),
});
const mailOf = ctx => ctx.mail || { mailer: log(), appUrl: '', support: null, cap: DEFAULT_CAP };

// Dates in an email read "10 December 2026".
export const longDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/* ---------------- writing and sending ---------------- */
// notify(ctx, kind, user, vars, { ownerId, aboutOwners, key }) -> the row as it stands, or null (no address, or the
// key was sent already). vars.link is a screen ('#/hk/mission/M2'); the email carries APP_URL/hackathon plus it.
export async function notify(ctx, kind, user, vars = {}, { ownerId = null, aboutOwners = null, key = null } = {}) {
  if (!user?.email || user.active === false) return null;
  if (key && (await ctx.store.one('hk_outbox', { key }))) return null;
  const e = EMAILS[kind], { appUrl, support } = mailOf(ctx);
  const v = { ...vars, app: appUrl, ...(vars.link != null ? { link: appUrl + '/hackathon' + vars.link } : {}) };
  const body = [fill(e.body, v), '', EMAIL_SIGNOFF, '', support ? fill(EMAIL_FOOTER, { support }) : EMAIL_FOOTER_NO_SUPPORT, ...(e.reminder ? [EMAIL_REMINDERS] : [])].join('\n');
  const row = await ctx.store.insert('hk_outbox', { to: user.email, userId: user.id, ownerId, ...(aboutOwners ? { aboutOwners } : {}), kind, key,
    subject: fill(e.subject, v), body, status: 'queued', attempts: 0, lastError: null, createdAt: nowIso(ctx), sentAt: null, sentOn: null, providerId: null });
  return deliver(ctx, row);
}

const set = async (ctx, row, patch) => { await ctx.store.update('hk_outbox', row.id, patch); return { ...row, ...patch }; };
// A sign-in link is no one's business once it is in the person's inbox: the stored copy loses its token.
const unlinked = s => s.replace(/(set-password\/)[\w-]+/g, '$1(removed once sent)');

// ponytail: the send happens inside the request's database transaction; if the function then fails with a bug, the
// row rolls back but the email has gone. Send after commit if that ever matters.
export async function deliver(ctx, row) {
  const { mailer, cap, support } = mailOf(ctx);
  if (mailer.held) return set(ctx, row, { status: 'held' });
  const today = istDate(ctx.now());
  if ((await ctx.store.find('hk_outbox', { sentOn: today })).length >= cap) return row.status === 'queued' ? row : set(ctx, row, { status: 'queued' });
  try {
    const out = await mailer.send({ to: row.to, subject: row.subject, text: row.body, replyTo: support || undefined });
    return set(ctx, row, { status: 'sent', attempts: row.attempts + 1, lastError: null, sentAt: nowIso(ctx), sentOn: today, providerId: out?.id ?? null, body: unlinked(row.body) });
  } catch (err) {
    return set(ctx, row, { status: 'failed', attempts: row.attempts + 1, lastError: String(err?.message || err).slice(0, 300) });
  }
}

// The daily job: what waited for the cap, then failures with attempts left, oldest first.
export async function retry(ctx) {
  const rows = [...await ctx.store.find('hk_outbox', { status: 'queued' }), ...(await ctx.store.find('hk_outbox', { status: 'failed' })).filter(r => r.attempts < MAX_ATTEMPTS)]
    .filter(r => r.to && !r.erasedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  let sent = 0;
  for (const r of rows) if ((await deliver(ctx, r)).status === 'sent') sent++;
  return { retried: rows.length, resent: sent };
}

/* ---------------- the admin's Emails page ---------------- */
const view = r => ({ id: r.id, to: r.to, kind: r.kind, subject: r.subject, body: r.body, status: r.status, attempts: r.attempts, lastError: r.lastError, createdAt: r.createdAt, sentAt: r.sentAt });

// ponytail: reads every outbox row; page by createdAt once a cohort's emails run into the thousands.
export async function list(ctx, { status } = {}) {
  if (status && !STATUSES.includes(status)) refuse('input', `Status: ${STATUSES.join(', ')}.`);
  const all = await ctx.store.find('hk_outbox', {}), { mailer, cap } = mailOf(ctx), today = istDate(ctx.now());
  const warnAt = Math.floor(cap * WARN_SHARE);
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(today, -i)).map(on => ({ on, sent: all.filter(r => r.sentOn === on).length }));
  return {
    provider: mailer.name, held: !!mailer.held, cap, warnAt, warn: days.some(d => d.sent > warnAt), days,
    counts: Object.fromEntries(STATUSES.map(s => [s, all.filter(r => r.status === s).length])),
    rows: all.filter(r => !status || r.status === status).reverse().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 400).map(view),
  };
}

// "Send again" on a failed row: one more attempt now, whatever the count.
export async function sendAgain(ctx, { id }) {
  const row = id ? await ctx.store.get('hk_outbox', id) : null;
  if (!row || row.erasedAt || !row.to) refuse('input', 'Choose an email.');
  if (row.status !== 'failed') refuse('rule', 'HK-5 Only an email that failed can be sent again.');
  return view(await deliver(ctx, row));
}
