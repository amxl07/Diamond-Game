// The functions the screens need beyond the rules: record definitions and link choices, the coach's owner file,
// the admin's cohorts, people, coach assignment, sign-in links, export and audit, the daily job and the dev accounts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackend } from '@diamond/core';
import { world, ok, refused, register, emptyStore, checkinsOn } from './world.js';
import { through, doM1, doM2, confirmEntries, contradiction } from './journey.js';
import { createHackathonBackend } from '../src/backend.js';
import { buildDemoCohort } from '../src/seed/demo-cohort.js';

test('A4 P5 L4 the record editor gets its definition from the config and the choices for each link it may use', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  const blank = ok(await a('getRecord', { recordId: 'M2-A' }));
  assert.equal(blank.def.title, 'Contradiction Log');
  assert.ok(blank.def.fields.some(f => f.name === 'entry_code_a' && f.table === 'contradictions' && f.label));
  assert.ok(!blank.def.fields.some(f => f.name === 'ai_suggested'), 'Diamond-only fields are hidden (V6)');
  assert.deepEqual(blank.def.tables.map(t => t.name), ['contradictions']);
  assert.deepEqual(blank.options['contradictions.entry_code_a'], [], 'P5: no entry is confirmed yet');
  await confirmEntries(a, [1]);
  const opts = ok(await a('getRecord', { recordId: 'M2-A' })).options['contradictions.entry_code_a'];
  assert.deepEqual(opts.map(o => o.value), ['S1-01', 'S1-02', 'S1-03']);
  assert.match(opts[0].label, /^S1-01: I only hear about rush orders/);
  await doM2(a);
  ok(await a('addRow', { recordId: 'M2-A', table: 'contradictions', values: { ...contradiction('S1-03', 'S2-01'), same_subject: 'No' } }));
  assert.deepEqual(ok(await a('getRecord', { recordId: 'M2-C' })).options['chain.contradiction_id'].map(o => o.value), ['C1', 'C2', 'C3'], 'L4: C4 is not a contradiction');
  assert.equal(ok(await w.as('asha')('getRecord', { recordId: 'M2-A', ownerId: 'own_a' })).options, undefined, 'choices are for the owner');
});

test('K10 the coach\'s owner file shows the missions, what is missing, scorecards, check-ins and reviews; the admin\'s view is logged', checkinsOn(async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M1');
  ok(await a('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 2, overridesThisWeek: 1, slotDaysKept: 5 }));
  const file = ok(await w.as('asha')('ownerFile', { ownerId: 'own_a' }));
  assert.equal(file.owner.business, 'Lakshmi Packaging (illustrative)');
  assert.deepEqual(file.missions.slice(0, 3).map(m => [m.missionId, m.state]), [['M1', 'Confirmed'], ['M2', 'Open'], ['M3', 'Locked']]);
  assert.equal(file.current.missionId, 'M2');
  assert.ok(file.current.missing.length > 0);
  assert.deepEqual(file.reviews.map(r => [r.missionId, r.status]), [['M1', 'Confirmed']]);
  assert.equal(file.checkins.checkins.length, 1);
  refused(await w.as('ben')('ownerFile', { ownerId: 'own_a' }), 'assign');
  refused(await a('ownerFile', { ownerId: 'own_a' }), 'role');
  ok(await w.as('admin')('ownerFile', { ownerId: 'own_a' }));
  assert.ok((await w.store.find('hk_view_log', { userId: 'u_admin', ownerId: 'own_a' })).some(v => v.what === 'Opened the owner file'));
  const list = ok(await w.as('asha')('owners'));
  assert.deepEqual(list.map(o => [o.ownerId, o.current.missionId, o.current.calendar]), [['own_a', 'M2', null]], 'cohort 1 has no calendar in the test world');
}));

test('HK-29 HK-7 the admin lists cohorts and people, assigns a coach, and makes a sign-in link that signs the person in', async () => {
  const w = await world({ fresh: true }), admin = w.as('admin');
  const cohort = ok(await admin('createCohort', { name: 'Cohort 2 (illustrative)', startDate: '2026-12-07' }));
  assert.deepEqual(ok(await admin('cohorts')).map(c => [c.name, c.owners]), [['Cohort 1 (illustrative)', 2], ['Cohort 2 (illustrative)', 0]]);
  const people = ok(await admin('people'));
  assert.deepEqual([people.coaches.map(c => [c.name, c.owners]), people.owners.map(o => o.business), people.admins.map(x => x.name)],
    [[['Asha', 1], ['Ben', 1]], ['Lakshmi Packaging (illustrative)', 'Varma Steel (illustrative)'], ['Admin']]);
  refused(await admin('assignCoach', { ownerId: 'own_a', coachId: 'u_asha' }), 'input', /already assigned/);
  ok(await admin('assignCoach', { ownerId: 'own_a', coachId: 'u_ben' }));
  assert.equal((await w.store.get('hk_owners', 'own_a')).coachHistory[0].coachId, 'u_asha');
  refused(await w.as('asha')('getRecord', { recordId: 'M1-A', ownerId: 'own_a' }), 'assign', null);
  ok(await w.as('ben')('getRecord', { recordId: 'M1-A', ownerId: 'own_a' }));
  refused(await admin('signInLink', { userId: 'u_nobody' }), 'input');
  const link = ok(await admin('signInLink', { userId: 'u_a' }));
  assert.match(link.path, /^hackathon#\/set-password\/[\w-]{20,}$/, 'D5-5: the link opens the /hackathon page');
  assert.equal(link.days, 7);
  // The password is chosen through the Hackathon (its own audit row), and the sign-in is Diamond's own, unchanged:
  // one account across programmes.
  const diamond = createBackend({ store: w.store });
  assert.equal(ok(await w.B.call('setPassword', null, { token: link.path.split('/').pop(), password: 'packaging-2026' })).userId, 'u_a');
  assert.equal((await w.store.find('audit', {})).length, 0, 'HK-36: nothing in the Diamond audit log');
  assert.equal(ok(await diamond.call('signIn', null, { email: 'u_a@example.com', password: 'packaging-2026' })).userId, 'u_a');
  refused(await w.as('asha')('signInLink', { userId: 'u_a' }), 'role');
  void cohort;
});

test('D5-4 HK-12 the admin exports one owner\'s data as JSON, without staff names, and the export is logged', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await doM1(a);
  const out = ok(await w.as('admin')('exportOwner', { ownerId: 'own_a' }));
  assert.match(out.filename, /^hackathon-own_a-2026-12-04\.json$/);
  const data = JSON.parse(out.json);
  assert.ok(data.hk_records.length >= 10);
  assert.ok(!out.json.includes('Suresh Kumar'), 'name_private stays out');
  assert.ok(data.hk_records.find(r => r.recordId === 'M1-C').rows.register.length === 8);
  assert.ok((await w.store.find('hk_view_log', { userId: 'u_admin' })).some(v => v.what === 'Exported the owner\'s data'));
  refused(await w.as('asha')('exportOwner', { ownerId: 'own_a' }), 'role');
  const log = ok(await w.as('admin')('auditLog'));
  assert.ok(log.audit.some(x => x.action === 'Exported an owner\'s data' && x.who === 'Admin' && x.business === 'Lakshmi Packaging (illustrative)'));
  assert.ok(log.views.some(x => x.what === "Exported the owner's data"));
});

test('HK-1 the daily job counts what needs someone today and keeps the count in the audit log; only the job runs it', checkinsOn(async () => {
  const w = await world({ fresh: true });
  refused(await w.as('admin')('dailyJob'), 'role');
  w.tick(14); // two programme weeks ended with no check-in
  const out = ok(await w.B.call('dailyJob', '__job__', {}));
  assert.deepEqual(out, { on: '2026-12-18', checkinAlerts: 2, resubmissionCases: 0, standbyEnded: 0, erased: 0, dueForErasure: 0, logsRedacted: 0,
    retried: 0, resent: 0, resubmissionReminders: 0, checkinReminders: 0, digests: 0 });
  const row = (await w.store.find('hk_audit', { action: 'Daily job' }))[0];
  assert.equal(row.userId, 'job');
}));

test('V11 the dev account list shows the Hackathon people only when dev sign-in is on', async () => {
  const d = await buildDemoCohort({ store: await emptyStore() });
  const off = createHackathonBackend({ store: d.store });
  refused(await off.call('accounts', null, {}), 'nofn');
  const on = createHackathonBackend({ store: d.store, allowDevLogin: true });
  const list = ok(await on.call('accounts', null, {}));
  assert.deepEqual(['admin', 'coach', 'owner'].map(r => list.filter(x => x.hkRole === r).length), [1, 2, 11]);
  assert.ok(list.filter(x => x.hkRole === 'owner').every(x => x.label.endsWith('(illustrative)')));
  void register;
});

test('P14 an owner\'s record lists what is left on it, the same items the home counts, and each save updates the list', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const person = (n, extra = {}) => ({ function: 'Dispatch ' + n, step_in_chain: 'Delivery', what_they_touch: 'Order book', ...extra });
  const seven = ok(await a('saveRecord', { recordId: 'M1-C', values: { register: Array.from({ length: 7 }, (_, i) => person(i, i < 2 ? { almost_forgotten: 'Yes' } : {})) } }));
  const home = ok(await a('home')).current.missing.filter(g => g.recordId === 'M1-C');
  assert.deepEqual(seven.left.map(g => g.message), home.map(g => g.message), 'the record and the home agree');
  assert.deepEqual(seven.left.map(g => g.message), ['Person Register: Register: 8 complete needed, 7 so far.', 'Person Register: Tick “the function I almost forgot” for one person at most.']);
  const eight = ok(await a('addRow', { recordId: 'M1-C', table: 'register', values: person(7) })).record;
  assert.deepEqual(eight.left.map(g => g.message), ['Person Register: Tick “the function I almost forgot” for one person at most.']);
  const done = ok(await a('editRow', { recordId: 'M1-C', table: 'register', rowId: eight.rows.register[1].rowId, values: { almost_forgotten: null } })).record; // un-ticked: its only choice is Yes
  assert.deepEqual(done.left, []);
  assert.deepEqual(ok(await a('getRecord', { recordId: 'M1-E', instance: 2 })).left.map(g => g.message), ['Scan Plan (slot 2): not started.'], 'an instance has its own');
  assert.ok(!('left' in ok(await w.as('asha')('getRecord', { ownerId: 'own_a', recordId: 'M1-C' }))), 'the owner\'s list only');
  const w2 = await world({ fresh: true });
  await through(w2, 'M1');
  assert.deepEqual(ok(await w2.as('a')('getRecord', { recordId: 'M1-C' })).left, [], 'nothing is listed once the mission is confirmed');
});
