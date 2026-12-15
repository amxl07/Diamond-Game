// Where the app stopped someone (HK-54): each refused call with the code rule or input becomes an hk_refusals row of
// content-free facts (the function, the code, the rule IDs, the record, mission, instance and stage, the record's own
// field labels found in the message, and a refused submission's gaps), never the message itself. The pilot page lists
// them. Like the audit log, it is not the owner's data and loses who after retention.logDays (HK-43).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, withSetting } from './world.js';
import { doM1, SENT } from './journey.js';

const rows = w => w.store.find('hk_refusals', {});

test('HK-54 a refused submission is recorded with its rule IDs, mission and gaps, and the same refusal again the same day counts up', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const r = refused(await a('submitMission', { missionId: 'M1' }), 'rule', /^P14 /);
  refused(await a('submitMission', { missionId: 'M1' }), 'rule');
  const [row, ...more] = await rows(w);
  assert.equal(more.length, 0, 'one row, counted twice');
  assert.deepEqual([row.userId, row.role, row.ownerId, row.fn, row.code, row.missionId, row.count, row.day], ['u_a', 'owner', 'own_a', 'submitMission', 'rule', 'M1', 2, '2026-12-04']);
  assert.ok(row.rules.includes('P14'));
  assert.ok(row.gaps.length && row.gaps.every(g => g.rule && g.recordId && 'field' in g && !('message' in g)));
  assert.ok(row.gaps.some(g => g.recordId === 'M1-C'), 'the register was missing');
  assert.ok(!('message' in row) && !JSON.stringify(row).includes(r.error.slice(4, 40)), 'never the message');
  w.tick(1);
  refused(await a('submitMission', { missionId: 'M1' }), 'rule');
  assert.equal((await rows(w)).length, 2, 'a new day starts a new row');
});

test('HK-54 no words: a refusal whose message repeats what the owner typed keeps the field, not the text', async () => {
  const w = await world(), a = w.as('a');
  await doM1(a);
  const contradiction = { entry_code_a: SENT, entry_code_b: 'S2-02', same_subject: 'Yes', both_can_be_true: 'No' };
  const r = refused(await a('saveRecord', { recordId: 'M2-A', values: { contradictions: [contradiction] } }), 'input');
  assert.ok(r.error.includes(SENT), 'the message repeats the typed value');
  const all = await rows(w);
  assert.equal(all.length, 1);
  assert.ok(!JSON.stringify(all).includes(SENT), 'no row holds the typed value');
  assert.deepEqual([all[0].fn, all[0].code, all[0].recordId], ['saveRecord', 'input', 'M2-A']);
  assert.ok(all[0].fields.includes('entry_code_a'), 'the field, found by its own label');
});

test('HK-54 access refusals stay in the audit log only; successful calls and the job record nothing', async () => {
  const w = await world({ fresh: true });
  refused(await w.as('a')('pilotMeasures'), 'role');
  ok(await w.as('a')('home'));
  ok(await w.B.call('dailyJob', '__job__', {}));
  assert.equal((await rows(w)).length, 0);
  assert.ok((await w.store.find('hk_audit', {})).some(x => x.action === 'Refused pilotMeasures'));
});

test('HK-54 HK-41 HK-43 the refusal log is not the owner\'s data: their export leaves it out, and after retention.logDays it loses who (the export switched on)', withSetting('privacy.ownerExport', true, async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  refused(await a('submitMission', { missionId: 'M1' }), 'rule');
  const mine = JSON.parse(ok(await a('exportMyData')).json);
  assert.ok(!('hk_refusals' in mine));
  w.tick(366);
  ok(await w.B.call('dailyJob', '__job__', {}));
  const [row] = await rows(w);
  assert.deepEqual([row.userId, row.ownerId, row.key, !!row.redactedAt, row.fn, row.count], [null, null, null, true, 'submitMission', 1]);
}));

test('HK-54 D5-4 the pilot page lists where the app stopped people and what was missing at submission', async () => {
  const w = await world({ fresh: true }), a = w.as('a'), b = w.as('b');
  refused(await a('submitMission', { missionId: 'M1' }), 'rule');
  refused(await a('submitMission', { missionId: 'M1' }), 'rule');
  refused(await b('submitMission', { missionId: 'M1' }), 'rule');
  const p = ok(await w.as('admin')('pilotMeasures', { cohortId: 'coh_1' }));
  const submit = p.stops.find(s => s.fn === 'submitMission');
  assert.deepEqual([submit.what, submit.missionId, submit.tries, submit.people], ['Submit a mission', 'M1', 3, 2]);
  assert.ok(submit.rules.some(x => x.id === 'P14' && x.text));
  const register = p.missing.find(m => m.recordId === 'M1-C');
  assert.deepEqual([register.title, register.tries, register.people], ['Person Register', 3, 2]);
});
