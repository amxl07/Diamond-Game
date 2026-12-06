// Who may read or write what, through the one door (V1, V2, V8, V11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, register } from './world.js';

test('me returns the caller\'s Hackathon role, owner id and business, and whether they also have a Diamond role', async () => {
  const { as, store } = await world();
  assert.deepEqual(ok(await as('a')('me')), { id: 'u_a', name: 'Owner A', role: 'owner', ownerId: 'own_a', cohortId: 'coh_1', business: 'Lakshmi Packaging (illustrative)', diamondRole: null, reminders: true, privacy: { version: 1, acknowledgedAt: '2026-11-30T04:30:00.000Z' } });
  assert.deepEqual(ok(await as('asha')('me')), { id: 'u_asha', name: 'Asha', role: 'coach', ownerId: null, cohortId: null, business: null, diamondRole: null, reminders: null, privacy: { version: 1, acknowledgedAt: '2026-11-30T04:30:00.000Z' } });
  await store.update('users', 'u_b', { role: 'member' }); // one account across programmes
  assert.equal(ok(await as('b')('me')).diamondRole, 'member');
  refused(await as('a')('noSuchFunction'), 'nofn');
  refused(await as('nobody')('me'), 'auth');
});

test('V11 HK-36 a person with no Hackathon role reaches nothing, and the refusal is in the Hackathon audit log; me only says they are not in it', async () => {
  const { as, store } = await world();
  refused(await as('none')('getRecord', { recordId: 'M1-C' }), 'role');
  assert.equal(ok(await as('none')('me')).role, null);
  const audit = await store.find('hk_audit', { userId: 'u_none' });
  assert.equal(audit.length, 1, 'me is asked on every page load, so it writes no audit row');
  assert.match(audit[0].action, /^Refused getRecord/);
  assert.equal((await store.find('audit', {})).length, 0, 'nothing in the Diamond audit log');
});

test('V1 an owner reads and writes only their own records', async () => {
  const { as, store } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The packaging unit in Kochi' } }));
  refused(await as('b')('getRecord', { recordId: 'M1-B', ownerId: 'own_a' }), 'assign');
  refused(await as('b')('getRecord', { id: rec.id }), 'assign');
  refused(await as('b')('getMission', { missionId: 'M1', ownerId: 'own_a' }), 'assign');
  refused(await as('b')('saveRecord', { recordId: 'M1-B', ownerId: 'own_a', values: { business_in_scope: 'Not mine' } }), 'assign');
  refused(await as('b')('listVersions', { recordId: 'M2-F', ownerId: 'own_a' }), 'assign');
  // B's own copy of the same record is a different record; A's is untouched.
  ok(await as('b')('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The steel yard' } }));
  assert.equal(ok(await as('a')('getRecord', { recordId: 'M1-B' })).data.business_in_scope, 'The packaging unit in Kochi');
  const audit = await store.find('hk_audit', { userId: 'u_b' });
  assert.equal(audit.filter(r => r.detail.startsWith('assign')).length, 5);
});

test('V8 a coach reads only the owners assigned to them, private fields included, and writes none of it', async () => {
  const { as } = await world();
  ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  const seen = ok(await as('asha')('getRecord', { recordId: 'M1-C', ownerId: 'own_a' }));
  assert.equal(seen.rows.register[0].data.name_private, 'Suresh Kumar');
  refused(await as('ben')('getRecord', { recordId: 'M1-C', ownerId: 'own_a' }), 'assign');
  refused(await as('ben')('getMission', { missionId: 'M1', ownerId: 'own_a' }), 'assign');
  refused(await as('asha')('saveRecord', { recordId: 'M1-B', ownerId: 'own_a', values: { business_in_scope: 'Coach text' } }), 'role');
  refused(await as('asha')('editRow', { recordId: 'M1-C', ownerId: 'own_a', table: 'register', rowId: seen.rows.register[0].rowId, values: { function: 'x' } }), 'role');
});

test('V2 an admin sees statuses; opening content is logged and leaves out private names', async () => {
  const { as, store } = await world();
  ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  const mission = ok(await as('admin')('getMission', { missionId: 'M1', ownerId: 'own_a' }));
  assert.equal(mission.records.find(r => r.recordId === 'M1-C').saved.length, 1);
  assert.equal((await store.find('hk_view_log', { ownerId: 'own_a' })).length, 0, 'a status view is not logged');
  const rec = ok(await as('admin')('getRecord', { recordId: 'M1-C', ownerId: 'own_a' }));
  assert.ok(rec.rows.register.every(r => !('name_private' in r.data)));
  assert.equal(rec.rows.register[0].data.function, 'Prepares the enquiry paperwork');
  const log = await store.find('hk_view_log', { ownerId: 'own_a' });
  assert.equal(log.length, 1);
  assert.equal((await store.find('viewLog', {})).length, 0, 'nothing in the Diamond view log');
  assert.equal(log[0].userId, 'u_admin');
  refused(await as('admin')('saveRecord', { recordId: 'M1-B', ownerId: 'own_a', values: { business_in_scope: 'x' } }), 'role');
});

test('V6 Diamond-only fields stay empty and hidden', async () => {
  const { as } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M2-B', values: { ai_suggested: true, issues: [{ issue_line: 'No written rule decides which order ships first' }] } }));
  assert.ok(!('ai_suggested' in rec.data));
});
