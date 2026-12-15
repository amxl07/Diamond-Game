// The privacy set (D5-4): the notice (HK-40), the owner's own export (HK-41), erasure on request (HK-42) and
// retention (HK-43). Erasure redacts: every row keeps its structure and loses its content. No row is ever removed.
// Since 12 December 2026 the notice, the owner's export and request, and the retention list are switched off (HK-66):
// the admin starts an erasure (startFor), for an owner who emailed or a test person before the first cohort (HK-39).
//
//   hk_privacy: { userId, version, at }
//   hk_erasure: { ownerId, userId, cohortId, source ('request', 'admin' or 'retention'), note, status, requestedAt, dueBy,
//                 scheduledAt, scheduledBy, eraseAt, cancelledAt, cancelledBy, cancelReason, erasedAt, counts }
//   status: Requested -> Scheduled -> Erased, or Cancelled before the erasure time.
import { refuse, istDate, addDays, addMonths } from '@diamond/core/lib/util.js';
import { HK_TABLES } from '../index.js';
import { setting } from '../config/settings.js';
import { PRIVACY_NOTICE, fill } from '../config/copy.js';
import { audit, nowIso } from './access.js';
import { ownerView } from './coach.js';
import { notify, longDate } from '../notify/outbox.js';

const istTime = iso => new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(11, 16);

/* ---------------- the notice (HK-40) ---------------- */
export const acknowledged = (ctx, userId) => ctx.store.one('hk_privacy', { userId, version: setting('privacy.noticeVersion') });

export async function notice(ctx, supportEmail) {
  const ack = await acknowledged(ctx, ctx.user.id);
  const support = supportEmail || 'the programme team';
  return { version: setting('privacy.noticeVersion'), title: PRIVACY_NOTICE.title, button: PRIVACY_NOTICE.button,
    sections: PRIVACY_NOTICE.sections.map(([heading, body]) => ({ heading, body: fill(body, { support }) })), acknowledgedAt: ack?.at ?? null };
}
export async function acknowledge(ctx) {
  const found = await acknowledged(ctx, ctx.user.id);
  return found || ctx.store.insert('hk_privacy', { userId: ctx.user.id, version: setting('privacy.noticeVersion'), at: nowIso(ctx) });
}

/* ---------------- the owner's own export (HK-41) ---------------- */
// Everything the owner wrote, private fields included (they are the owner's). Of the coach records, what the owner
// sees anyway (D4-4); the coach's hints stay with the coach. Logs are not the owner's data.
const NOT_BY_OWNER = ['hk_people', 'hk_cohorts', 'hk_owners', 'hk_audit', 'hk_view_log', 'hk_privacy', 'hk_refusals'];
export async function exportMine(ctx, owner) {
  if (!setting('privacy.ownerExport')) refuse('rule', 'HK-41 Downloading your data is switched off for this programme.');
  const out = { exportedAt: nowIso(ctx), owner, privacy: await ctx.store.find('hk_privacy', { userId: owner.userId }) };
  for (const t of HK_TABLES.filter(t => !NOT_BY_OWNER.includes(t))) {
    const rows = await ctx.store.find(t, { ownerId: owner.id });
    out[t] = t === 'hk_coach_records' ? rows.map(ownerView).filter(Boolean) : t === 'hk_outbox' ? rows.filter(r => r.userId === owner.userId) : rows; // the emails to the owner, not to their coach
  }
  await audit(ctx, 'Downloaded my data', '', owner.id);
  return { filename: `my-hackathon-data-${istDate(ctx.now())}.json`, json: JSON.stringify(out, null, 2) };
}

/* ---------------- erasure (HK-42) ---------------- */
const OPEN = ['Requested', 'Scheduled'];
const requestOf = async (ctx, id) => (id ? await ctx.store.get('hk_erasure', id) : null) || refuse('input', 'Choose a request.');
const text = (v, what) => (typeof v === 'string' && v.trim().length >= 3 ? v.trim() : refuse('input', `HK-42 Write ${what}.`));

export async function request(ctx, owner, { note }) {
  if (!setting('erasure.onRequest')) refuse('rule', 'HK-42 Erasure on request is switched off for this programme.');
  if ((await ctx.store.find('hk_erasure', { ownerId: owner.id })).some(r => OPEN.includes(r.status)))
    refuse('rule', 'HK-42 You have asked already. We email you 48 hours before anything is erased.');
  if (note != null && typeof note !== 'string') refuse('input', 'Your note is text.');
  const row = await ctx.store.insert('hk_erasure', { ownerId: owner.id, userId: owner.userId, cohortId: owner.cohortId, source: 'request', note: note?.trim() || null,
    status: 'Requested', requestedAt: nowIso(ctx), dueBy: addDays(istDate(ctx.now()), setting('erasure.withinDays')) });
  await audit(ctx, 'Asked to erase my data', '', owner.id);
  return mine(row);
}

// HK-42, HK-66: the admin starts an erasure for an owner, with the reason (an emailed request, a test person). It is
// scheduled at once, so the owner is told 48 hours before, and it can be cancelled until then.
export async function startFor(ctx, owner, { note }) {
  if ((await ctx.store.find('hk_erasure', { ownerId: owner.id })).some(r => OPEN.includes(r.status)))
    refuse('rule', 'HK-42 An erasure for this owner is already waiting or scheduled. Schedule or cancel that one.');
  const why = text(note, 'why this owner\'s data is erased');
  const row = await ctx.store.insert('hk_erasure', { ownerId: owner.id, userId: owner.userId, cohortId: owner.cohortId, source: 'admin', note: why,
    status: 'Requested', requestedAt: nowIso(ctx), dueBy: addDays(istDate(ctx.now()), setting('erasure.withinDays')) });
  const out = await scheduleRow(ctx, row);
  await audit(ctx, 'Scheduled an erasure', `Runs ${out.eraseAt}`, owner.id);
  return out;
}
const mine = r => r && { id: r.id, status: r.status, requestedAt: r.requestedAt, dueBy: r.dueBy, eraseAt: r.eraseAt ?? null };
export async function myRequest(ctx, owner) {
  const list = (await ctx.store.find('hk_erasure', { ownerId: owner.id })).sort((a, b) => (a.requestedAt < b.requestedAt ? 1 : -1));
  return { request: mine(list[0] || null) };
}

// The admin's list: what is waiting, scheduled or done, with its due date (erasure.withinDays).
export async function requests(ctx) {
  const owners = await ctx.store.find('hk_owners', {});
  return (await ctx.store.find('hk_erasure', {})).map(r => ({ id: r.id, ownerId: r.ownerId, business: owners.find(o => o.id === r.ownerId)?.business ?? null, source: r.source,
    status: r.status, requestedAt: r.requestedAt, dueBy: r.dueBy, eraseAt: r.eraseAt ?? null, erasedAt: r.erasedAt ?? null, counts: r.counts ?? null, canEraseNow: r.status === 'Scheduled' && Date.parse(r.eraseAt) <= ctx.now() }))
    .sort((a, b) => (OPEN.includes(b.status) - OPEN.includes(a.status)) || String(a.dueBy).localeCompare(String(b.dueBy)));
}

// The admin confirms: the erasure runs erasure.noticeHours from now, and the owner is told (the warning email).
async function scheduleRow(ctx, r) {
  const eraseAt = new Date(ctx.now() + setting('erasure.noticeHours') * 3600000).toISOString();
  await ctx.store.update('hk_erasure', r.id, { status: 'Scheduled', scheduledAt: nowIso(ctx), scheduledBy: ctx.user.id, eraseAt });
  const user = await ctx.store.get('users', r.userId);
  // The warning offers the download only while the owner has one (HK-41); otherwise the plain notice (HK-66).
  const kind = r.source === 'retention' ? 'retentionWarning' : r.source === 'request' && setting('privacy.ownerExport') ? 'erasureWarning' : 'erasureNotice';
  await notify(ctx, kind, user, { date: longDate(istDate(Date.parse(eraseAt))), time: istTime(eraseAt), link: '#/hk/account' }, { ownerId: r.ownerId });
  return { ...r, status: 'Scheduled', eraseAt };
}
export async function schedule(ctx, { requestId }) {
  const r = await requestOf(ctx, requestId);
  if (r.status !== 'Requested') refuse('rule', 'HK-42 Only a request that is waiting can be scheduled.');
  const out = await scheduleRow(ctx, r);
  await audit(ctx, 'Scheduled an erasure', `Runs ${out.eraseAt}`, r.ownerId);
  return out;
}
export async function cancel(ctx, { requestId, reason }) {
  const r = await requestOf(ctx, requestId);
  if (!OPEN.includes(r.status)) refuse('rule', 'HK-42 Only a request that is waiting or scheduled can be cancelled.');
  if (r.status === 'Scheduled' && Date.parse(r.eraseAt) <= ctx.now()) refuse('rule', 'HK-42 The erasure time has passed. It can no longer be cancelled.');
  const cancelReason = text(reason, 'why the erasure is cancelled');
  await ctx.store.update('hk_erasure', r.id, { status: 'Cancelled', cancelledAt: nowIso(ctx), cancelledBy: ctx.user.id, cancelReason });
  await audit(ctx, 'Cancelled an erasure', '', r.ownerId);
  return { ...r, status: 'Cancelled' };
}
export async function eraseNow(ctx, { requestId }) {
  const r = await requestOf(ctx, requestId);
  if (r.status !== 'Scheduled') refuse('rule', 'HK-42 Schedule the erasure first: the owner is told 48 hours before.');
  if (Date.parse(r.eraseAt) > ctx.now()) refuse('rule', `HK-42 The owner has ${setting('erasure.noticeHours')} hours' notice. You can erase from ${istDate(Date.parse(r.eraseAt))} at ${istTime(r.eraseAt)} IST.`);
  return run(ctx, r);
}
// The daily job: every scheduled erasure whose time has come. A person scheduled each one.
export async function runDue(ctx) {
  const due = (await ctx.store.find('hk_erasure', { status: 'Scheduled' })).filter(r => Date.parse(r.eraseAt) <= ctx.now());
  for (const r of due) await run(ctx, r);
  return due.length;
}

// A row keeps its structure (ids, state and codes, dates, counts and yes or no) and loses its content and history:
// text becomes null, lists and objects become empty. A coach record keeps its check outcomes, which are codes, so the
// cohort's patterns still count (K9).
const KEEP = new Set(['id', 'ownerId', 'userId', 'cohortId', 'missionId', 'recordId', 'recordKey', 'submissionId', 'versionId', 'lastSubmissionId', 'standbyId',
  'coachId', 'state', 'status', 'stage', 'recordCode', 'role', 'source', 'testId', 'pinnedBy', 'worksheetId', 'checks', 'kind']);
const DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z)?$/;
const keeps = (k, v) => KEEP.has(k) || v === null || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && DATE.test(v));
export const redacted = (row, at) => ({ ...Object.fromEntries(Object.entries(row).map(([k, v]) => [k, keeps(k, v) ? v : Array.isArray(v) ? [] : typeof v === 'object' ? {} : null])), erasedAt: at });

async function run(ctx, r) {
  const owner = await ctx.store.get('hk_owners', r.ownerId), at = nowIso(ctx), counts = {};
  const rows = [];
  for (const t of HK_TABLES.filter(t => !NOT_BY_OWNER.includes(t))) for (const row of await ctx.store.find(t, { ownerId: owner.id })) rows.push([t, row]);
  for (const t of ['hk_people', 'hk_privacy']) for (const row of await ctx.store.find(t, { userId: owner.userId })) rows.push([t, row]);
  // A coach's digest names the owner (HK-5). ponytail: reads every outbox row; index aboutOwners if that grows.
  for (const row of (await ctx.store.find('hk_outbox', {})).filter(x => x.aboutOwners?.includes(owner.id))) rows.push(['hk_outbox', row]);
  rows.push(['hk_owners', owner]);
  for (const [t, row] of rows) {
    if (row.erasedAt) continue;
    const { id, ...patch } = redacted(row, at);
    await ctx.store.update(t, id, t === 'hk_owners' ? { ...patch, status: 'Erased' } : patch);
    counts[t] = (counts[t] || 0) + 1;
  }
  // The account is redacted only if the person has no Diamond role (one account across programmes).
  const user = await ctx.store.get('users', owner.userId);
  const account = !user.role;
  if (account) {
    await ctx.store.update('users', user.id, { name: 'Erased account', email: `erased+${user.id}@invalid`, label: '', active: false, erasedAt: at });
    if (await ctx.store.get('credentials', user.id)) await ctx.store.update('credentials', user.id, { salt: null, hash: null, iterations: null, linkHash: null, linkUntil: null });
  }
  await ctx.store.update('hk_erasure', r.id, { status: 'Erased', erasedAt: at, counts });
  await audit(ctx, 'Erased an owner\'s data', `${Object.values(counts).reduce((a, b) => a + b, 0)} rows redacted${account ? ', and the account' : ''}`, owner.id, { counts });
  return { id: r.id, status: 'Erased', erasedAt: at, counts, account };
}

/* ---------------- retention (HK-43) ---------------- */
// A cohort is due for erasure retention.monthsAfterCohortEnd months after it ends (its start plus 13 weeks). The daily
// job only counts the due cohorts; a person erases them, with the 48-hour notice.
export const cohortEnd = c => addDays(c.startDate, 13 * 7);
export async function dueCohorts(ctx) {
  if (!setting('retention.cohorts')) return []; // HK-66: the list is switched off
  const today = istDate(ctx.now()), out = [];
  for (const c of await ctx.store.find('hk_cohorts', {})) {
    const endedOn = cohortEnd(c), dueSince = addMonths(endedOn, setting('retention.monthsAfterCohortEnd'));
    if (!(dueSince < today)) continue;
    const owners = (await ctx.store.find('hk_owners', { cohortId: c.id })).filter(o => !o.erasedAt);
    if (owners.length) out.push({ cohortId: c.id, name: c.name, endedOn, dueSince, owners: owners.length });
  }
  return out;
}
export async function eraseCohort(ctx, { cohortId }) {
  if (!setting('retention.cohorts')) refuse('rule', 'HK-43 Erasing a cohort after its retention time is switched off for this programme. Erase an owner from the Erasure page.');
  if (!(await dueCohorts(ctx)).some(c => c.cohortId === cohortId)) refuse('rule', `HK-43 This cohort is not due for erasure: that is ${setting('retention.monthsAfterCohortEnd')} months after it ends.`);
  const today = istDate(ctx.now());
  let scheduled = 0;
  for (const o of (await ctx.store.find('hk_owners', { cohortId })).filter(o => !o.erasedAt)) {
    const open = (await ctx.store.find('hk_erasure', { ownerId: o.id })).find(r => OPEN.includes(r.status));
    if (open?.status === 'Scheduled') continue;
    await scheduleRow(ctx, open || await ctx.store.insert('hk_erasure', { ownerId: o.id, userId: o.userId, cohortId, source: 'retention', note: null, status: 'Requested', requestedAt: nowIso(ctx), dueBy: today }));
    scheduled++;
  }
  await audit(ctx, 'Scheduled a cohort\'s erasure', `${scheduled} owners`);
  return { cohortId, scheduled };
}

// Audit, view-log and refusal-log rows (HK-54) are kept retention.logDays, then lose who and the details (DPDP Rule
// 8(3)). This runs by itself: it is the one redaction no person schedules.
const REDACT = {
  hk_audit: { userId: null, ownerId: null, toUserId: null, detail: null, counts: null },
  hk_view_log: { userId: null, ownerId: null, ref: null },
  hk_refusals: { userId: null, ownerId: null, key: null },
};
// ponytail: reads every log row each day; add an index on `at` (or a cursor) if the logs grow past a few thousand.
export async function redactLogs(ctx) {
  const cutoff = new Date(ctx.now() - setting('retention.logDays') * 86400000).toISOString(), at = nowIso(ctx);
  let n = 0;
  for (const t of Object.keys(REDACT)) for (const r of await ctx.store.find(t, {})) {
    if (r.redactedAt || r.at >= cutoff) continue;
    await ctx.store.update(t, r.id, { ...REDACT[t], redactedAt: at });
    n++;
  }
  return n;
}
