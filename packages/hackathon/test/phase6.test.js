// The review's fixes (REVIEW-2026-12-04.md) and the /hackathon entry: labels (HK-35), the Hackathon's own logs
// (HK-36), rule IDs kept from owners (HK-38), demo dates (HK-44), "Email me a sign-in link" (D5-5) and the first
// Hackathon admin on a real database (npm run setup -- ... --hackathon).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackend, MemoryStore, TABLES } from '@diamond/core';
import { world, ok, refused, emptyStore, NOW } from './world.js';
import { doM1 } from './journey.js';
import { HK_TABLES } from '../src/index.js';
import { RECORDS, DAY1, IN_SCOPE } from '../src/config/programme.js';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { COACH_RECORDS } from '../src/config/generated/coach-records.js';
import { COPY, LABELS, ruleIds } from '../src/config/copy.js';
import { publicDef } from '../src/engine/records.js';
import { buildDemoCohort, shiftDates } from '../src/seed/demo-cohort.js';
import { setupHackathonAdmin } from '../src/functions/admin.js';
import { createHackathonBackend } from '../src/backend.js';

test('HK-35 no Hackathon screen model carries a field without a label', async () => {
  assert.equal(Object.keys(LABELS).length, 27);
  // Missions 6 to 9's records are imported, not shown: each gets its words in its mission's session (HK-57).
  const shown = Object.values(RECORDS).filter(def => IN_SCOPE.includes(def.mission) || !/^M\d$/.test(def.mission));
  for (const def of shown) for (const f of publicDef(def).fields) assert.ok(f.label && f.label !== f.name, `${def.record}.${f.name}`);
  for (const id of DAY1) for (const f of WORKSHEETS[id].fields) assert.ok(f.label, `${id}.${f.name}`);
  for (const r of COACH_RECORDS) for (const c of r.checks) assert.ok(c.label, `${r.record}.${c.name}`); // his, for Missions 5 to 9, have theirs
  // What the screens receive: a record's definition and the coach's review evidence.
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  assert.equal(ok(await a('getRecord', { recordId: 'M1-D2', instance: 1 })).def.fields.find(f => f.name === 'scan_id').label, 'Scan');
  ok(await a('submitMission', { missionId: 'M1' }));
  const sid = ok(await w.as('asha')('queue'))[0].submissionId;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sid }));
  for (const c of view.checks) for (const e of c.evidence) assert.ok(e.label && e.label !== e.field, e.ref);
  for (const d of Object.values(view.defs)) for (const f of d.fields) assert.ok(f.label, f.name);
});

test('HK-36 a Hackathon refusal, an admin view and the daily job add no row to Diamond\'s audit or view log, and Diamond\'s auditLog shows no Hackathon row', async () => {
  const w = await world({ fresh: true });
  await w.store.insert('users', { id: 'u_dadmin', name: 'Diamond admin', email: 'dadmin@example.com', role: 'admin', active: true });
  refused(await w.as('b')('getRecord', { recordId: 'M1-A', ownerId: 'own_a' }), 'assign');
  refused(await w.as('none')('home'), 'role');
  ok(await w.as('admin')('ownerFile', { ownerId: 'own_a' }));
  ok(await w.as('admin')('exportOwner', { ownerId: 'own_a' }));
  ok(await w.B.call('dailyJob', '__job__', {}));
  assert.deepEqual([(await w.store.find('audit', {})).length, (await w.store.find('viewLog', {})).length], [0, 0]);
  const hk = ok(await w.as('admin')('auditLog'));
  assert.ok(hk.audit.some(x => x.action === 'Refused getRecord') && hk.audit.some(x => x.action === 'Daily job') && hk.views.some(x => x.what === 'Opened the owner file'));
  const diamond = await createBackend({ store: w.store }).call('auditLog', 'u_dadmin', {});
  assert.ok(diamond.ok);
  assert.deepEqual([diamond.data.audit.length, diamond.data.views.length], [0, 0]);
});

test('HK-38 owners see a refusal\'s words only; the rule IDs stay in the message for coaches, admins and the tests', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const samples = [
    await a('submitMission', { missionId: 'M2' }),                       // P3
    await a('submitMission', { missionId: 'M1' }),                       // P14 and the rest, with the gaps
    await a('lockAnchor', { declaration: COPY.anchorDeclaration }),      // P3 again (Mission 2 locked)
    await w.as('asha')('saveCoachRecord', { submissionId: 'nope' }),     // no ID at all
  ];
  const [p3, p14, , plain] = samples.map(r => ruleIds(r.error));
  assert.deepEqual(p3, { ids: ['P3'], text: 'Mission 2 opens when your coach confirms Mission 1.' });
  assert.ok(p14.ids.includes('P14') && /^Mission 1 is not ready to submit\./.test(p14.text));
  assert.deepEqual(plain.ids, []);
  assert.deepEqual(ruleIds('K3 R5 Write your feedback'), { ids: ['K3', 'R5'], text: 'Write your feedback' });
  assert.deepEqual(ruleIds('SC-S10 HK-40 D4-2 Read it'), { ids: ['SC-S10', 'HK-40', 'D4-2'], text: 'Read it' });
  assert.deepEqual(ruleIds('Mission 2 is open'), { ids: [], text: 'Mission 2 is open' });
  assert.deepEqual(ruleIds('A4 Who I scanned'), { ids: ['A4'], text: 'Who I scanned' });
});

test('HK-44 the demo cohort\'s dates are relative to today, moved in whole weeks, and its story holds', async () => {
  const d = await buildDemoCohort({ store: await emptyStore(), today: '2027-01-20' }); // a Wednesday, six weeks on
  const [cohort] = await d.store.find('hk_cohorts', {});
  assert.equal(cohort.startDate, '2026-12-07', 'five weeks on, still a Monday');
  assert.equal(new Date(d.now()).toISOString().slice(0, 10), '2027-01-14', 'the demo\'s today is in the week before the given day');
  const owners = await d.store.find('hk_owners', {});
  assert.ok(owners.some(o => o.enrolledAt === '2027-01-14'), 'one owner was enrolled on the demo\'s today');
  const home = ok(await d.B.call('home', d.ids.owners[5].userId));
  assert.equal(home.current.missionId, 'M4');
  assert.ok(home.current.standbyUntil >= '2027-01-14');
  assert.deepEqual(shiftDates({ a: '2026-12-10', b: '2026-12-10T04:30:00.000Z', c: 'Order 4501', d: 'S1-01' }, 7), { a: '2026-12-17', b: '2026-12-17T04:30:00.000Z', c: 'Order 4501', d: 'S1-01' });
});

test('D5-5 "Email me a sign-in link" answers the same for anyone; only a Hackathon person gets a 1-hour link, once per 15 minutes', async () => {
  const w = await world({ fresh: true });
  await w.store.insert('users', { id: 'u_member', name: 'Diamond member', email: 'member@example.com', role: 'member', active: true });
  const ask = email => w.B.call('requestSignInLink', null, { email });
  refused(await ask('not an email'), 'input');
  for (const email of ['nobody@example.com', 'member@example.com', 'U_A@example.com']) assert.deepEqual(ok(await ask(email)), { message: COPY.linkAnswer });
  const held = await w.store.find('hk_outbox', { kind: 'signInLink' });
  assert.deepEqual(held.map(r => [r.userId, r.to, r.status]), [['u_a', 'u_a@example.com', 'held']], 'only the Hackathon person, and Diamond\'s sign-in is unchanged');
  assert.ok(!(await w.store.get('credentials', 'u_member')), 'no link for a Diamond-only account');
  const token = held[0].body.match(/set-password\/([\w-]+)/)[1];
  assert.match(held[0].body, /^Choose a new password with this link\. It works once, for 1 hour: \/hackathon#\/set-password\//);
  ok(await ask('u_a@example.com'));
  assert.equal((await w.store.find('hk_outbox', { kind: 'signInLink' })).length, 1, 'one request per email per 15 minutes');
  w.tick(16 / 1440);
  ok(await ask('u_a@example.com'));
  const latest = (await w.store.find('hk_outbox', { kind: 'signInLink' })).at(-1).body.match(/set-password\/([\w-]+)/)[1];
  refused(await w.B.call('setPassword', null, { token, password: 'packaging-2026' }), 'auth', /Email me a sign-in link/); // a new link stops the old one
  w.tick(61 / 1440);
  refused(await w.B.call('setPassword', null, { token: latest, password: 'packaging-2026' }), 'auth'); // 1 hour only
  w.tick(16 / 1440);
  ok(await ask('u_a@example.com'));
  const fresh = (await w.store.find('hk_outbox', { kind: 'signInLink' })).at(-1).body.match(/set-password\/([\w-]+)/)[1];
  assert.equal(ok(await w.B.call('setPassword', null, { token: fresh, password: 'packaging-2026' })).userId, 'u_a');
  assert.equal(ok(await createBackend({ store: w.store }).call('signIn', null, { email: 'u_a@example.com', password: 'packaging-2026' })).userId, 'u_a');
  assert.equal((await w.store.find('audit', {})).length, 0, 'HK-36: nothing in Diamond\'s audit log');
});

test('setup --hackathon makes the first Hackathon admin: an existing account keeps its Diamond role, running it again is safe and gives a new link', async () => {
  const store = new MemoryStore({ users: [{ id: 'u_d', name: 'Deepa', email: 'deepa@example.com', role: 'admin', active: true }] }, [...TABLES, ...HK_TABLES]);
  const first = await setupHackathonAdmin(store, { email: ' Deepa@Example.com ', name: 'Deepa', now: NOW });
  assert.deepEqual([first.user.id, first.added, (await store.get('users', 'u_d')).role], ['u_d', true, 'admin'], 'the Diamond admin role stays');
  assert.match(first.link.path, /^hackathon#\/set-password\/[\w-]{20,}$/);
  const again = await setupHackathonAdmin(store, { email: 'deepa@example.com', name: 'Deepa', now: NOW });
  assert.equal(again.added, false);
  assert.equal((await store.find('hk_people', { userId: 'u_d' })).length, 1);
  assert.notEqual(again.link.path, first.link.path);
  const B = createHackathonBackend({ store, clock: () => NOW });
  refused(await B.call('setPassword', null, { token: first.link.path.split('/').pop(), password: 'a-long-password' }), 'auth', null);
  ok(await B.call('setPassword', null, { token: again.link.path.split('/').pop(), password: 'a-long-password' }));
  ok(await B.call('acknowledgePrivacy', 'u_d'));
  ok(await B.call('createCohort', 'u_d', { name: 'Pilot cohort', startDate: '2027-01-04' }), 'the new admin can add Hackathon people');

  const fresh = await setupHackathonAdmin(store, { email: 'new@example.com', name: 'New Admin', now: NOW });
  assert.deepEqual([fresh.user.role, fresh.added], [null, true], 'a new account has no Diamond role');
  await store.insert('users', { id: 'u_o', name: 'Owner', email: 'owner@example.com', role: null, active: true });
  await store.insert('hk_people', { userId: 'u_o', role: 'owner', ownerId: 'own_x' });
  await assert.rejects(setupHackathonAdmin(store, { email: 'owner@example.com', name: 'Owner', now: NOW }), /one Hackathon role \(HK-29\)/);
  await assert.rejects(setupHackathonAdmin(store, { email: 'nope', name: 'X', now: NOW }), /Usage/);
  assert.equal((await store.find('audit', {})).length, 0);
});
