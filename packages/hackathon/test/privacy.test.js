// The privacy set (D5-4): the notice (HK-40), the owner's own export (HK-41), erasure by redaction (HK-42) and
// retention (HK-43). Since 12 December 2026 the Hackathon has a note on its sign-in page instead (HK-66): the notice,
// the owner's export and erasure request, and the retention list are switched off, and their tests switch each back on.
// The admin's erasure stays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABLES, createBackend } from '@diamond/core';
import { world, ok, refused, NOW, withSetting } from './world.js';
import { HK_TABLES } from '../src/index.js';
import { SETTINGS } from '../src/config/settings.js';
import { createHackathonBackend } from '../src/backend.js';
import { doM1, review, SENT, sentinelJourney as journey } from './journey.js';

const ALL = [...TABLES, ...HK_TABLES];
const dump = async store => Object.fromEntries(await Promise.all(ALL.map(async t => [t, await store.find(t, {})])));

test('HK-40 switched on, every Hackathon person acknowledges the privacy notice once per version before anything else', withSetting('privacy.notice', true, async () => {
  const w = await world({ fresh: true });
  const B = createHackathonBackend({ store: w.store, clock: () => NOW, supportEmail: 'help@example.com' });
  const n = ok(await B.call('privacyNotice', 'u_a'));
  assert.equal(n.title, 'Your data in the Be The Rod Hackathon');
  assert.equal(n.button, 'I\'ve read this');
  assert.match(n.sections.find(s => s.heading === 'Your choices.').body, /or email help@example\.com\)/);
  assert.match(ok(await w.as('a')('privacyNotice')).sections[4].body, /or email the programme team\)/, 'no support address set yet');
  refused(await w.as('none')('privacyNotice'), 'role');

  const before = SETTINGS['privacy.noticeVersion'].value;
  try {
    SETTINGS['privacy.noticeVersion'].value = before + 1; // a new version asks again
    for (const who of ['a', 'asha', 'admin']) {
      refused(await w.as(who)(who === 'a' ? 'home' : who === 'asha' ? 'queue' : 'cohorts'), 'rule', /^HK-40 Read the privacy notice first/);
      assert.deepEqual(ok(await w.as(who)('me')).privacy, { version: before + 1, acknowledgedAt: null });
    }
    assert.equal(ok(await w.as('a')('privacyNotice')).acknowledgedAt, null, 'the notice itself is always reachable');
    const ack = ok(await w.as('a')('acknowledgePrivacy'));
    assert.deepEqual(ack, { version: before + 1, acknowledgedAt: new Date(NOW).toISOString() });
    ok(await w.as('a')('acknowledgePrivacy')); // once per version: a second acknowledgement adds nothing
    assert.equal((await w.store.find('hk_privacy', { userId: 'u_a', version: before + 1 })).length, 1);
    ok(await w.as('a')('home'));
    refused(await w.as('asha')('queue'), 'rule', /^HK-40/);
    assert.ok((await w.store.find('hk_audit', {})).every(r => !r.detail.includes('HK-40')), 'not acknowledging yet is not a refusal worth auditing');
  } finally { SETTINGS['privacy.noticeVersion'].value = before; }
}));

test('HK-41 switched on, the owner downloads all of their own Hackathon data as one JSON file, private fields included, and it is logged', withSetting('privacy.ownerExport', true, async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }));
  await review(w, 'M1', { status: 'Needs resubmission', checks: { rules_kept: 'flag' }, coachFeedback: 'Scan 2 asks why twice.' });
  ok(await w.as('b')('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The steel yard' } }));
  const out = ok(await a('exportMyData'));
  assert.equal(out.filename, 'my-hackathon-data-2026-12-04.json');
  const data = JSON.parse(out.json);
  assert.equal(data.owner.id, 'own_a');
  assert.ok(out.json.includes('Suresh Kumar'), 'name_private is the owner\'s own');
  assert.ok(!out.json.includes('own_b') && !out.json.includes('The steel yard'), 'nothing of another owner');
  assert.ok(data.hk_records.length >= 10 && data.hk_missions.length === 1 && data.hk_submissions.length === 1);
  assert.deepEqual(data.hk_coach_records.map(c => [c.status, c.feedback, c.marked.map(m => m.name)]), [['Needs resubmission', 'Scan 2 asks why twice.', ['rules_kept']]]);
  assert.ok(!('checks' in data.hk_coach_records[0]), 'D4-4: the coach\'s own working stays with the coach');
  assert.equal(data.privacy.length, 1);
  assert.equal((await w.store.find('hk_audit', { action: 'Downloaded my data', ownerId: 'own_a' })).length, 1);
  refused(await w.as('asha')('exportMyData', { ownerId: 'own_a' }), 'role');
  refused(await w.as('admin')('exportMyData', { ownerId: 'own_a' }), 'role');
}));

test('HK-42 erasure redacts: a full Mission 1 to 4 journey leaves its structure and no trace of the owner\'s words', withSetting('erasure.onRequest', true, async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  await w.store.insert('users', { id: 'u_diamond', name: 'Diamond admin', email: 'd@example.com', role: 'admin', active: true });
  const a = await journey(w);
  ok(await w.as('b')('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The steel yard' } }));
  ok(await createBackend({ store: w.store }).call('people', 'u_diamond', {})); // a Diamond row (an audit-free read) for the before-and-after check

  const req = ok(await a('requestErasure', { note: 'Please erase ' + SENT }));
  assert.deepEqual([req.status, req.dueBy], ['Requested', '2027-01-03'], 'within erasure.withinDays');
  refused(await a('requestErasure', {}), 'rule', /^HK-42 You have asked already/);
  const before = await dump(w.store);
  assert.ok(JSON.stringify(before).split(SENT).length > 60, 'the sentinel is in the owner\'s rows before');

  refused(await admin('eraseNow', { requestId: req.id }), 'rule', /^HK-42 Schedule the erasure first/);
  const s = ok(await admin('scheduleErasure', { requestId: req.id }));
  assert.equal(s.eraseAt, new Date(Date.parse(s.scheduledAt ?? new Date(NOW).toISOString()) + 48 * 3600000).toISOString());
  assert.equal((await w.store.find('hk_outbox', { kind: 'erasureNotice', userId: 'u_a' })).length, 1, 'the 48-hour warning (HK-5), without the download the owner no longer has (HK-41 off)');
  refused(await admin('eraseNow', { requestId: req.id }), 'rule', /^HK-42 The owner has 48 hours' notice/);
  w.tick(2);
  const done = ok(await admin('eraseNow', { requestId: req.id }));
  assert.equal(done.status, 'Erased');
  assert.ok(done.counts.hk_records >= 20 && done.counts.hk_versions > 0 && done.counts.hk_coach_records === 5 && done.counts.hk_owners === 1 && done.counts.hk_people === 1);

  const after = await dump(w.store);
  const text = JSON.stringify(after);
  assert.ok(!text.includes(SENT), 'the sentinel is nowhere in the store');
  for (const word of ['Suresh Kumar', 'Lakshmi Packaging', 'Kochi', 'Owner A', 'u_a@example.com']) assert.ok(!JSON.stringify(after.hk_records).includes(word) && !JSON.stringify(after.hk_owners).includes(word) && !JSON.stringify(after.users).includes(word), word);
  // Every row is still there, with its structure.
  // The logs grow (the admin's refused "Erase now" tries are in hk_refusals, HK-54); nothing else but the warning email.
  for (const t of ALL) assert.equal(after[t].length - before[t].length, ['hk_audit', 'hk_refusals'].includes(t) ? after[t].length - before[t].length : t === 'hk_outbox' ? 1 : 0, t + ': no row removed or added, but the warning email and the logs');
  const had = new Set(before.hk_refusals.map(r => r.id));
  assert.ok(after.hk_refusals.filter(r => !had.has(r.id)).every(r => r.fn === 'eraseNow' && r.role === 'admin'), 'only the admin\'s refused tries were logged in between');
  const m1 = after.hk_missions.find(m => m.ownerId === 'own_a' && m.missionId === 'M1');
  assert.deepEqual([m1.state, m1.submissionCount, m1.history, typeof m1.erasedAt], ['Confirmed', 2, [], 'string']);
  const rec = after.hk_records.find(r => r.ownerId === 'own_a' && r.recordId === 'M1-C');
  assert.deepEqual([rec.data, rec.rows, rec.flagsOpen, rec.missionId, rec.cohortId], [{}, {}, [], 'M1', 'coh_1']);
  assert.deepEqual(after.hk_owners.find(o => o.id === 'own_a').status, 'Erased');
  // The account had no Diamond role, so it is redacted and signed out for good.
  const u = after.users.find(x => x.id === 'u_a');
  assert.deepEqual([u.name, u.email, u.active], ['Erased account', 'erased+u_a@invalid', false]);
  refused(await w.as('a')('me'), 'auth');
  // One audit row with the counts; earlier audit rows are left for HK-43.
  const row = after.hk_audit.find(x => x.action === 'Erased an owner\'s data');
  assert.deepEqual(row.counts, done.counts);

  // The other owner and every Diamond row are untouched.
  const mineOf = d => JSON.stringify(Object.fromEntries(HK_TABLES.filter(t => t !== 'hk_audit').map(t => [t, d[t].filter(r => r.ownerId === 'own_b' || r.userId === 'u_b' || r.id === 'own_b')])));
  assert.equal(mineOf(after), mineOf(before));
  for (const t of TABLES.filter(t => t !== 'users')) assert.deepEqual(after[t], before[t], t);
  assert.deepEqual(after.users.filter(x => x.id !== 'u_a'), before.users.filter(x => x.id !== 'u_a'));

  // The cohort's counts, the coach's queue and the patterns still work.
  assert.deepEqual(ok(await admin('cohorts')).map(c => [c.id, c.owners]), [['coh_1', 2]]);
  assert.deepEqual(ok(await w.as('asha')('queue')), []);
  assert.deepEqual(ok(await w.as('asha')('owners')), []);
  assert.equal(ok(await w.as('ben')('owners')).length, 1);
  assert.equal(ok(await w.as('asha')('patterns', { cohortId: 'coh_1', missionId: 'M1' })).checks.find(c => c.name === 'rules_kept').flag, 1, 'check outcomes are codes, kept');
  refused(await admin('ownerFile', { ownerId: 'own_a' }), 'assign');
  assert.deepEqual(ok(await admin('erasures')).requests.map(r => [r.status, r.business]), [['Erased', null]]);
}));

test('HK-42 a person with a Diamond role keeps their account; the daily job runs a scheduled erasure; a cancellation needs a reason and comes before the time', withSetting('erasure.onRequest', true, async () => {
  const w = await world({ fresh: true }), admin = w.as('admin'), b = w.as('b');
  await w.store.update('users', 'u_b', { role: 'member' });
  ok(await b('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The steel yard' } }));
  const first = ok(await b('requestErasure', {}));
  ok(await admin('scheduleErasure', { requestId: first.id }));
  refused(await admin('scheduleErasure', { requestId: first.id }), 'rule', /^HK-42 Only a request that is waiting/);
  refused(await admin('cancelErasure', { requestId: first.id, reason: '' }), 'input', /^HK-42 Write why/);
  ok(await admin('cancelErasure', { requestId: first.id, reason: 'The owner wrote to say it was a mistake.' }));
  assert.equal(ok(await b('myErasure')).request.status, 'Cancelled');

  const again = ok(await b('requestErasure', { note: 'Yes, please.' }));
  ok(await admin('scheduleErasure', { requestId: again.id }));
  w.tick(1);
  assert.equal(ok(await w.B.call('dailyJob', '__job__', {})).erased, 0, 'not before the 48 hours');
  w.tick(1);
  refused(await admin('cancelErasure', { requestId: again.id, reason: 'Too late now' }), 'rule', /^HK-42 The erasure time has passed/);
  assert.equal(ok(await w.B.call('dailyJob', '__job__', {})).erased, 1);
  const u = await w.store.get('users', 'u_b');
  assert.deepEqual([u.name, u.email, u.active, u.role], ['Owner B', 'u_b@example.com', true, 'member'], 'the Diamond account stays');
  assert.ok((await w.store.get('hk_people', 'hp_b')).erasedAt);
  assert.equal(ok(await b('me')).role, null, 'no longer in the Hackathon');
  assert.equal((await w.store.get('hk_owners', 'own_b')).business, null);
}));

test('HK-43 switched on, retention: the daily job lists cohorts 12 months after they end, the admin erases them with the notice, and log rows over a year old lose who and the details', withSetting('retention.cohorts', true, async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  refused(await w.as('b')('getRecord', { recordId: 'M1-B', ownerId: 'own_a' }), 'assign'); // an audit row from today
  refused(await admin('eraseCohort', { cohortId: 'coh_1' }), 'rule', /^HK-43 This cohort is not due for erasure/);
  // Cohort 1 starts on 30 November 2026 and ends 13 weeks later, on 1 March 2027. It is due after 1 March 2028.
  w.tick(453); // 1 March 2028
  assert.deepEqual(ok(await admin('erasures')).dueCohorts, []);
  w.tick(1);
  let job = ok(await w.B.call('dailyJob', '__job__', {}));
  assert.deepEqual([job.dueForErasure, job.erased], [1, 0], 'the job only lists: nothing irreversible runs unscheduled');
  assert.deepEqual(ok(await admin('erasures')).dueCohorts.map(c => [c.cohortId, c.endedOn, c.dueSince, c.owners]), [['coh_1', '2027-03-01', '2028-03-01', 2]]);
  // Logs older than retention.logDays lost who and the details; this is the one redaction no person schedules.
  assert.ok(job.logsRedacted >= 1);
  const old = (await w.store.find('hk_audit', { action: 'Refused getRecord' }))[0];
  assert.deepEqual([old.userId, old.detail, old.ownerId, typeof old.redactedAt], [null, null, null, 'string']);
  assert.equal((await w.store.find('hk_audit', { action: 'Daily job' }))[0].userId, 'job', 'today\'s rows keep theirs');

  const out = ok(await admin('eraseCohort', { cohortId: 'coh_1' }));
  assert.equal(out.scheduled, 2);
  assert.deepEqual((await w.store.find('hk_erasure', {})).map(r => [r.source, r.status]), [['retention', 'Scheduled'], ['retention', 'Scheduled']]);
  assert.equal((await w.store.find('hk_outbox', { kind: 'retentionWarning' })).length, 2);
  w.tick(2);
  job = ok(await w.B.call('dailyJob', '__job__', {}));
  assert.deepEqual([job.erased, job.dueForErasure], [2, 0]);
}));

const NOTE = 'What you write here is seen only by you and your coach. The programme admin sees your progress, not your private figures. Other owners never see your work, nothing is posted to the Community for you, and no AI reads it.';

test('HK-66 a new owner signs in to Home with no privacy notice; the sign-in note says who sees their work, with the support address or “ask your coach”', async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  const e = ok(await admin('enrolOwner', { name: 'Test Owner C (illustrative)', email: 'c@example.com', business: 'Chandran Prints (illustrative)', cohortId: 'coh_1', coachId: 'u_asha' }));
  assert.equal(ok(await w.B.call('me', e.userId)).privacy, null, 'no notice to acknowledge (HK-40 off)');
  assert.equal(ok(await w.B.call('home', e.userId)).current.missionId, 'M1');
  assert.equal((await w.store.find('hk_privacy', { userId: e.userId })).length, 0);
  assert.deepEqual(ok(await w.B.call('signInNote', null)), { text: NOTE + ' To have your data erased, ask your coach.' }, 'HK_SUPPORT_EMAIL not set');
  const B = createHackathonBackend({ store: w.store, clock: () => NOW, supportEmail: 'help@example.com' });
  assert.deepEqual(ok(await B.call('signInNote', null)), { text: NOTE + ' To have your data erased, email help@example.com.' });
});

test('HK-66 HK-41 HK-42 HK-43 the owner\'s “Download my data” and “Ask to erase my data” refuse, and no cohort is listed for erasure', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), admin = w.as('admin');
  refused(await a('exportMyData'), 'rule', /^HK-41 Downloading your data is switched off/);
  refused(await a('requestErasure', { note: 'Please' }), 'rule', /^HK-42 Erasure on request is switched off/);
  assert.deepEqual(ok(await a('myErasure')).request, null);
  w.tick(460); // past 1 March 2028, when cohort 1 would be due (HK-43)
  assert.deepEqual(ok(await admin('erasures')).dueCohorts, []);
  assert.equal(ok(await w.B.call('dailyJob', '__job__', {})).dueForErasure, 0);
  refused(await admin('eraseCohort', { cohortId: 'coh_1' }), 'rule', /^HK-43 /);
});

test('HK-66 HK-42 the admin\'s erasure stays: the admin starts it for an owner (an emailed request, or a test person), the owner is told 48 hours before, and then it runs', async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  ok(await w.as('b')('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The steel yard' } }));
  refused(await admin('scheduleErasure', { ownerId: 'own_b', note: '' }), 'input', /^HK-42 Write why/);
  refused(await admin('scheduleErasure', { ownerId: 'own_x', note: 'A test person' }), 'assign');
  refused(await w.as('asha')('scheduleErasure', { ownerId: 'own_b', note: 'A test person' }), 'role');
  const s = ok(await admin('scheduleErasure', { ownerId: 'own_b', note: 'A test person, before the first cohort (HK-39)' }));
  assert.deepEqual([s.status, s.source], ['Scheduled', 'admin']);
  refused(await admin('scheduleErasure', { ownerId: 'own_b', note: 'Again' }), 'rule', /^HK-42 An erasure for this owner is already waiting or scheduled/);
  const [mail] = await w.store.find('hk_outbox', { userId: 'u_b', kind: 'erasureNotice' });
  assert.equal(mail.subject, 'Your Hackathon data will be erased on 6 December 2026');
  assert.doesNotMatch(mail.body, /download/i, 'the owner has no download while HK-41 is off');
  assert.deepEqual(ok(await admin('erasures')).requests.map(r => [r.status, r.source]), [['Scheduled', 'admin']]);
  refused(await admin('eraseNow', { requestId: s.id }), 'rule', /^HK-42 The owner has 48 hours' notice/);
  w.tick(2);
  assert.equal(ok(await admin('eraseNow', { requestId: s.id })).status, 'Erased');
  assert.equal((await w.store.get('hk_owners', 'own_b')).business, null);
  refused(await w.as('b')('me'), 'auth', /Sign in first/); // no Diamond role: the account is redacted too
});
