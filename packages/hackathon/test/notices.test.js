// The emails (HK-5): every notice is an hk_outbox row first, then sent through the mailer. One test per notice and its
// trigger, reminders off, the daily cap, retries, held without a key, and no owner content in any email.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, checkinsOn, withSetting } from './world.js';
import { doM1, review, through, SENT, sentinelJourney } from './journey.js';
import { mailFromEnv } from '../src/notify/outbox.js';
import { resend } from '../src/notify/resend.js';

const APP = 'https://hk.example';
// A mailer that keeps what it is given; `down` makes the provider refuse.
function mailbox() {
  const box = { sent: [], down: false };
  box.mailer = { name: 'test', async send(m) { if (box.down) throw new Error('Provider down'); box.sent.push(m); return { id: 'em_' + box.sent.length }; } };
  return box;
}
const outbox = (w, where = {}) => w.store.find('hk_outbox', where);
const firstLine = r => r.body.split('\n')[0];
const job = async w => ok(await w.B.call('dailyJob', '__job__', {}));

test('HK-5 the invite goes at enrolment to the owner and the coach, and again from "Send the invite"; its link opens /hackathon and works', async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP, supportEmail: 'help@example.com' }), admin = w.as('admin');
  const coach = ok(await admin('addCoach', { name: 'Chitra Das', email: 'chitra@example.com' }));
  assert.equal(coach.invite, 'sent');
  const enrolled = ok(await admin('enrolOwner', { name: 'Owner C', email: 'c@example.com', business: 'Chandran Prints (illustrative)', cohortId: 'coh_1', coachId: coach.userId }));
  assert.equal(enrolled.invite, 'sent');
  assert.deepEqual(box.sent.map(m => [m.to, m.subject, m.replyTo]), [['chitra@example.com', 'Your place in the Be The Rod Hackathon', 'help@example.com'], ['c@example.com', 'Your place in the Be The Rod Hackathon', 'help@example.com']]);
  const mail = box.sent[1].text;
  assert.match(mail, /^You have been enrolled in the Be The Rod Hackathon\. Set your password with this link\. It works once, for 7 days: https:\/\/hk\.example\/hackathon#\/set-password\/[\w-]+\. After that, sign in at https:\/\/hk\.example\/hackathon\.\n\nTFS Team\n\nQuestions\? Reply to this email or write to help@example\.com\.$/);
  const token = mail.match(/set-password\/([\w-]+)/)[1];
  // What is kept: the row, sent, without the token (it is in the person's inbox only).
  const [row] = await outbox(w, { userId: enrolled.userId });
  assert.deepEqual([row.kind, row.status, row.attempts, row.providerId, row.ownerId, row.sentOn], ['invite', 'sent', 1, 'em_2', enrolled.ownerId, '2026-12-04']);
  assert.ok(!row.body.includes(token) && row.body.includes('set-password/(removed once sent)'));
  assert.equal(ok(await w.B.call('setPassword', null, { token, password: 'chandran-2026' })).userId, enrolled.userId);
  // "Send the invite" again: a new 7-day link, emailed, and shown to the admin.
  const again = ok(await admin('signInLink', { userId: enrolled.userId }));
  assert.deepEqual([again.days, again.email], [7, 'sent']);
  assert.match(again.path, /^hackathon#\/set-password\//);
  assert.equal(box.sent.length, 3);
});

test('HK-5 D5-5 "Email me a sign-in link" emails a Hackathon person a 1-hour link', async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP });
  ok(await w.B.call('requestSignInLink', null, { email: 'u_b@example.com' }));
  assert.deepEqual(box.sent.map(m => m.to), ['u_b@example.com']);
  assert.match(box.sent[0].text, /^Choose a new password with this link\. It works once, for 1 hour: https:\/\/hk\.example\/hackathon#\/set-password\/[\w-]+\. If you did not ask for it, ignore this email\.\n\nTFS Team\n\nQuestions\? Reply to this email\.$/);
  assert.equal(box.sent[0].subject, 'Your sign-in link');
});

test('HK-5 the coach\'s decision tells the owner: feedback ready on Needs resubmission, the next mission open on Confirmed', async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP }), a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  assert.equal(box.sent.length, 0, 'a submission emails no one: the coach hears in the daily digest');
  await review(w, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice.' });
  assert.deepEqual([box.sent[0].to, box.sent[0].subject, box.sent[0].text.split('\n')[0]],
    ['u_a@example.com', 'Your coach has reviewed Mission 1', 'Your coach\'s feedback on Mission 1, Mirror, is ready: https://hk.example/hackathon#/hk/mission/M1']);
  ok(await a('resubmitMission', { missionId: 'M1' }));
  await review(w, 'M1');
  assert.deepEqual([box.sent[1].subject, box.sent[1].text.split('\n')[0]], ['Mission 2 is open', 'Your coach confirmed Mission 1. Mission 2, Anchor, is open: https://hk.example/hackathon#/hk/mission/M2']);
  assert.ok(!box.sent[1].text.includes('turn reminders off'), 'a service notice, not a reminder');
});

test('HK-5 R2 D4-2 the daily job reminds the owner 2 days before the resubmission window closes, tells the coach in the digest, and an extra attempt emails both', async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP }), a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice.' }); // window closes 2026-12-11
  w.tick(4);
  assert.equal((await job(w)).resubmissionReminders, 0, '3 days before: not yet');
  w.tick(1); // 2026-12-09
  const out = await job(w);
  assert.deepEqual([out.resubmissionReminders, out.digests], [1, 1]);
  const [reminder] = await outbox(w, { kind: 'resubmissionDue' });
  assert.deepEqual([reminder.to, reminder.subject, reminder.key], ['u_a@example.com', 'Mission 1: 2 days left to resubmit', 'resubmissionDue:' + (await w.store.one('hk_missions', { ownerId: 'own_a', missionId: 'M1' })).id + ':2026-12-11']);
  assert.equal(reminder.body, 'Your window to resubmit Mission 1 closes on 11 December 2026. Fix what your coach marked, then resubmit: https://hk.example/hackathon#/hk/mission/M1\n\nTFS Team\n\nQuestions? Reply to this email.\nYou can turn reminders off in your account.');
  const [digest] = await outbox(w, { kind: 'digest' });
  assert.deepEqual([digest.to, digest.subject, digest.aboutOwners], ['u_asha@example.com', 'Today in the Hackathon: 1 to review', ['own_a']]);
  assert.match(digest.body, /^Resubmissions due in 2 days:\nOwner A, Mission 1\n\nYour queue: https:\/\/hk\.example\/hackathon#\/hk\n/);
  const again = await job(w);
  assert.deepEqual([again.resubmissionReminders, again.digests], [0, 0], 'a second run on the same day sends nothing twice');

  w.tick(3); // 2026-12-12: the window closed unused (R2); the admin grants the extra attempt (D4-2)
  ok(await w.as('admin')('grantExtraAttempt', { ownerId: 'own_a', missionId: 'M1', reason: 'Away for a family wedding.' }));
  const extra = await outbox(w, { kind: 'extraAttempt' });
  assert.deepEqual(extra.map(r => [r.to, r.subject, firstLine(r)]), [
    ['u_a@example.com', 'Mission 1: one more attempt', 'The programme team has given one more attempt at Mission 1. The new window closes on 19 December 2026: https://hk.example/hackathon#/hk/mission/M1'],
    ['u_asha@example.com', 'Mission 1: one more attempt', 'The programme team has given one more attempt at Mission 1. The new window closes on 19 December 2026: https://hk.example/hackathon#/hk/owner/own_a']]);
  assert.ok(extra.every(r => !r.body.includes('Reason') && !r.body.includes('wedding')), 'the reason stays in the app');
});

test('HK-5 HK-1 the weekly check-in reminder goes on the last day of a week with no check-in; the coach\'s digest names two missed check-ins and new submissions; reminders can be turned off', checkinsOn(async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP }), a = w.as('a'), b = w.as('b');
  ok(await a('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 3, overridesThisWeek: 1, slotDaysKept: 4 }));
  w.tick(1);
  assert.equal((await job(w)).checkinReminders, 0, 'Saturday is not the last day of the week');
  w.tick(1); // Sunday 2026-12-06, the last day of week 1
  assert.equal((await job(w)).checkinReminders, 1);
  const [ci] = await outbox(w, { kind: 'checkin' });
  assert.deepEqual([ci.to, ci.subject, ci.body.split('\n').at(-1)], ['u_b@example.com', 'Your weekly check-in', 'You can turn reminders off in your account.']);
  assert.equal(firstLine(ci), 'This week\'s check-in takes two minutes: https://hk.example/hackathon#/hk/checkin', 'the link opens the check-in screen');

  // Owner B turns reminders off: no more reminders, but service notices still go.
  assert.equal(ok(await b('me')).reminders, true);
  refused(await b('setReminders', { on: 'no' }), 'input');
  refused(await w.as('asha')('setReminders', { on: false }), 'role');
  assert.deepEqual(ok(await b('setReminders', { on: false })), { reminders: false });
  assert.equal(ok(await b('me')).reminders, false);
  w.tick(7); // Sunday 2026-12-13, the last day of week 2: only A is reminded
  assert.equal((await job(w)).checkinReminders, 1);
  assert.deepEqual((await outbox(w, { kind: 'checkin' })).map(r => r.to), ['u_b@example.com', 'u_a@example.com']);
  ok(await w.as('admin')('signInLink', { userId: 'u_b' }));
  assert.equal((await outbox(w, { kind: 'invite', userId: 'u_b' }))[0].status, 'sent', 'an invite is a service notice');

  // Monday 2026-12-14: B has missed two weeks in a row (HK-1); Ben's digest says so, once. A submits Mission 1, so
  // Asha's digest lists a new submission.
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  w.tick(1);
  assert.equal((await job(w)).digests, 2);
  const digest = async coach => (await outbox(w, { kind: 'digest', userId: coach })).at(-1);
  assert.equal((await digest('u_ben')).body.split('\n\nYour queue')[0], 'Owners with two missed check-ins:\nOwner B, Mission 1');
  assert.equal((await digest('u_asha')).body.split('\n\nYour queue')[0], 'New submissions:\nOwner A, Mission 1');
  assert.equal((await digest('u_asha')).subject, 'Today in the Hackathon: 1 to review');
  w.tick(1);
  assert.equal((await job(w)).digests, 0, 'nothing new the next day: no digest');
}));

test('HK-5 the daily cap: past it, emails wait as queued for tomorrow; the admin is warned when a day passes 80% of the cap', async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP, mailCap: 5 }), admin = w.as('admin');
  for (let i = 0; i < 6; i++) ok(await admin('signInLink', { userId: 'u_a' }));
  const page = ok(await admin('outbox'));
  assert.deepEqual([page.counts.sent, page.counts.queued, page.cap, page.warnAt, page.warn, page.days[0]], [5, 1, 5, 4, true, { on: '2026-12-04', sent: 5 }]);
  assert.equal(page.rows[0].status, 'queued', 'newest first');
  assert.deepEqual(ok(await admin('outbox', { status: 'queued' })).rows.map(r => r.status), ['queued']);
  refused(await admin('outbox', { status: 'lost' }), 'input');
  assert.equal((await job(w)).resent, 0, 'still today: it waits');
  w.tick(1);
  assert.deepEqual([(await job(w)).resent, box.sent.length], [1, 6]);
  assert.equal(ok(await admin('outbox')).warn, true, 'the busy day is in the last 7');
  w.tick(7);
  assert.equal(ok(await admin('outbox')).warn, false);
});

test('HK-5 a failed email is retried by the daily job up to 3 attempts, and the admin can send it again', async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP }), admin = w.as('admin');
  box.down = true;
  ok(await admin('signInLink', { userId: 'u_a' }));
  const [row] = await outbox(w);
  assert.deepEqual([row.status, row.attempts, row.lastError], ['failed', 1, 'Provider down']);
  assert.ok(row.body.includes('set-password/') && !row.body.includes('removed'), 'a failed email keeps its link to try again');
  for (const n of [2, 3]) { w.tick(1); assert.equal((await job(w)).retried, 1); assert.equal((await w.store.get('hk_outbox', row.id)).attempts, n); }
  w.tick(1);
  await job(w);
  assert.equal((await w.store.get('hk_outbox', row.id)).attempts, 3, 'three attempts in all');
  refused(await w.as('asha')('outbox'), 'role');
  refused(await w.as('asha')('sendAgain', { id: row.id }), 'role');
  box.down = false;
  const sent = ok(await admin('sendAgain', { id: row.id }));
  assert.deepEqual([sent.status, sent.attempts, sent.lastError], ['sent', 4, null]);
  refused(await admin('sendAgain', { id: row.id }), 'rule', /^HK-5 Only an email that failed/);
  assert.ok((await w.store.find('hk_audit', { action: 'Sent an email again' })).length === 1);
});

test('HK-5 without RESEND_API_KEY every email is held: nothing leaves the app, and the admin can read it', async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  ok(await admin('signInLink', { userId: 'u_a' }));
  const page = ok(await admin('outbox'));
  assert.deepEqual([page.provider, page.held, page.counts.held, page.rows[0].status], ['log', true, 1, 'held']);
  assert.match(page.rows[0].body, /set-password\/[\w-]+\./, 'a held invite keeps its link, so the admin can pass it on by hand');
  w.tick(1);
  assert.equal((await job(w)).retried, 0, 'held is final');

  // The server reads its mail settings from the environment.
  const none = mailFromEnv({});
  assert.deepEqual([none.mailer.name, none.mailer.held, none.mailCap, none.supportEmail, none.appUrl], ['log', true, 100, null, '']);
  const full = mailFromEnv({ RESEND_API_KEY: 're_test', HK_MAIL_FROM: 'Be The Rod Hackathon <notices@mail.example.com>', HK_SUPPORT_EMAIL: 'help@example.com', HK_MAIL_DAILY_CAP: '250', APP_URL: 'https://app.example/' });
  assert.deepEqual([full.mailer.name, full.mailCap, full.supportEmail, full.appUrl], ['resend', 250, 'help@example.com', 'https://app.example']);
  assert.equal(mailFromEnv({ VERCEL_ENV: 'preview', VERCEL_BRANCH_URL: 'dg-git-hackathon-phase6b.vercel.app', VERCEL_URL: 'dg-abc.vercel.app' }).appUrl, 'https://dg-git-hackathon-phase6b.vercel.app');
  assert.equal(mailFromEnv({ VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'dg.example.com', VERCEL_BRANCH_URL: 'x' }).appUrl, 'https://dg.example.com');
});

test('HK-5 the Resend adapter posts to Resend\'s API with the key and throws the provider\'s refusal', async () => {
  const real = globalThis.fetch, calls = [];
  try {
    globalThis.fetch = async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200, json: async () => ({ id: 're_123' }) }; };
    const m = resend({ apiKey: 're_key', from: 'Hackathon <n@mail.example.com>' });
    assert.deepEqual(await m.send({ to: 'a@example.com', subject: 'S', text: 'T', replyTo: 'help@example.com' }), { id: 're_123' });
    assert.equal(calls[0].url, 'https://api.resend.com/emails');
    assert.deepEqual([calls[0].init.method, calls[0].init.headers.Authorization], ['POST', 'Bearer re_key']);
    assert.deepEqual(JSON.parse(calls[0].init.body), { from: 'Hackathon <n@mail.example.com>', to: ['a@example.com'], subject: 'S', text: 'T', reply_to: 'help@example.com' });
    globalThis.fetch = async () => ({ ok: false, status: 403, statusText: 'Forbidden', json: async () => ({ message: 'The domain is not verified.' }) });
    await assert.rejects(m.send({ to: 'a@example.com', subject: 'S', text: 'T' }), /^Error: Resend 403: The domain is not verified\.$/);
  } finally { globalThis.fetch = real; }
});

test('HK-5 HK-42 no owner content in any email: a full journey with a sentinel in every text sends only mission numbers and names; erasure clears the owner from the outbox (with the owner\'s request and export switched on)', checkinsOn(withSetting('erasure.onRequest', true, withSetting('privacy.ownerExport', true, async () => {
  const box = mailbox(), w = await world({ fresh: true, mailer: box.mailer, appUrl: APP });
  const a = await sentinelJourney(w);
  // The coach's decisions: feedback on the resubmission ask, then each next mission (Mission 5 is in the app, HK-47).
  assert.deepEqual((await outbox(w, { userId: 'u_a' })).map(r => r.subject), ['Your coach has reviewed Mission 1', 'Mission 2 is open', 'Mission 3 is open', 'Mission 4 is open', 'Mission 5 is open']);
  for (const d of [1, 2, 7, 7]) { w.tick(d); await job(w); } // to Monday 2026-12-21: A has missed two weeks, so Asha's digest names A
  const req = ok(await a('requestErasure', { note: 'Please erase ' + SENT }));
  ok(await w.as('admin')('scheduleErasure', { requestId: req.id }));
  const [warning] = await outbox(w, { kind: 'erasureWarning' });
  assert.equal(warning.subject, 'Your Hackathon data will be erased on 23 December 2026');
  assert.equal(firstLine(warning), 'As you asked, your Hackathon data will be erased on 23 December 2026 at 12:00 IST. To keep a copy, download it first: https://hk.example/hackathon#/hk/account. If this is a mistake, reply to this email.');
  const all = await outbox(w);
  assert.ok(all.length >= 8 && all.some(r => r.kind === 'digest'));
  assert.ok(!JSON.stringify(all).includes(SENT) && !box.sent.some(m => JSON.stringify(m).includes(SENT)), 'no owner text in any email');
  // The owner's own export holds the emails sent to them, and none sent to their coach.
  assert.ok(JSON.parse(ok(await a('exportMyData')).json).hk_outbox.every(r => r.userId === 'u_a'));

  w.tick(2);
  ok(await w.as('admin')('eraseNow', { requestId: req.id }));
  const after = JSON.stringify(await outbox(w));
  for (const word of ['Owner A', 'u_a@example.com']) assert.ok(!after.includes(word), word + ' is gone from the outbox, the coach\'s digests included');
  assert.ok((await outbox(w, { userId: 'u_asha' })).some(r => r.kind === 'digest' && r.erasedAt && r.body === null));
}))));
