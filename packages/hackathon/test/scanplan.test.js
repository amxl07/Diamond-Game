// The Scan Plan (M1-E, Deliverable 3, E1 to E9) and the Pain Scan's consent (L1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, register } from './world.js';
import { slot, scanRecord } from './journey.js';
import { SCAN_PLAN } from '../src/config/generated/scan-plan.js';
import { COPY } from '../src/config/copy.js';

const plan = (a, n, values) => a('saveRecord', { recordId: 'M1-E', instance: n, values });
const flags = async (a, n) => ok(await a('getRecord', { recordId: 'M1-E', instance: n })).flagsOpen.map(f => f.key);
const message = key => SCAN_PLAN.custom_flags.find(f => f.key === key).message;

test('E1 a Scan Plan slot names a person from the Person Register', async () => {
  const { as } = await world(), a = as('a');
  refused(await plan(a, 1, { person_ref: 'P3' }), 'input', /^E1 Person from my register: “P3” is not in your Person Register/);
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  assert.equal(ok(await plan(a, 1, { person_ref: 'P3' })).data.person_ref, 'P3');
  refused(await plan(as('b'), 1, { person_ref: 'P3' }), 'input', /^E1 /); // owner B's register is not owner A's
});

test('E2 “I have recorded their consent” is ticked only when the person agreed', async () => {
  const { as } = await world(), a = as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  const first = ok(await plan(a, 1, { person_ref: 'P3' }));
  assert.equal(first.data.consent_status, 'Not yet asked', 'the default');
  refused(await plan(a, 1, { consent_recorded: true }), 'rule', /^E2 /);
  ok(await plan(a, 1, { consent_status: 'Agreed', consent_recorded: true }));
  refused(await plan(a, 1, { consent_status: 'Not yet asked' }), 'rule', /^E2 /, 'unticking comes first');
});

test('E3 L1 a Pain Scan S{n} needs slot n Agreed with consent recorded, and is with the same person', async () => {
  const { as } = await world(), a = as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }), 'rule', /^L1 E3 Pain Scan S1 needs Scan Plan slot 1/);
  ok(await plan(a, 1, { person_ref: 'P3', consent_status: 'Agreed' }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: scanRecord(1) }), 'rule', /^L1 E3/, 'consent not recorded yet');
  ok(await plan(a, 1, { consent_recorded: true, recording_planned: true }));
  refused(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: { ...scanRecord(1), person_ref: 'P5' } }), 'rule', /^E3 Pain Scan S1 is with the person in Scan Plan slot 1, P3/);
  const { person_ref, ...rest } = scanRecord(1);
  assert.equal(ok(await a('saveRecord', { recordId: 'M1-D1', instance: 1, values: rest })).data.person_ref, 'P3', 'the slot\'s person is copied');
  // Once the scan exists, the slot stays as it is.
  refused(await plan(a, 1, { person_ref: 'P5' }), 'rule', /^E3 Pain Scan S1 was made with this person's consent\. Scan Plan slot 1 stays as it is\./);
  refused(await plan(a, 1, { consent_status: 'Declined' }), 'rule', /^E3 /);
  ok(await plan(a, 1, { recording_planned: false }), 'the rest of the slot can change');
});

test('E4 D3-1 a decline keeps no reason; the attempt is kept and the slot reopens as attempt 2, with E9\'s words', async () => {
  const { as } = await world(), a = as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await plan(a, 2, { person_ref: 'P4' }));
  refused(await plan(a, 2, { consent_status: 'Declined', reason: 'Too busy this month' }), 'input', /no field “reason”/);
  const out = ok(await plan(a, 2, { consent_status: 'Declined' }));
  assert.equal(out.notice, COPY.declined);
  assert.equal(COPY.declined, 'If the person says no, thank them. Never press, and never think less of them.'); // E9
  assert.deepEqual(out.data, { scan_no: 2, attempt_no: 2, consent_status: 'Not yet asked' });
  assert.deepEqual(out.attempts.map(x => [x.attempt_no, x.person_ref, x.consent_status, Object.keys(x).length]), [[1, 'P4', 'Declined', 4]], 'no reason is kept');
  const again = ok(await plan(a, 2, slot(2)));
  assert.deepEqual([again.data.attempt_no, again.data.person_ref, again.data.consent_status], [2, 'P4', 'Agreed']);
  ok(await a('saveRecord', { recordId: 'M1-D1', instance: 2, values: scanRecord(2) }), 'the new attempt makes the scan');
  refused(await plan(a, 2, { attempt_no: 1 }), 'input', /no field “attempt_no”/);
});

test('E5 scan_no is unique per owner and runs 1 to 3', async () => {
  const { as, store } = await world(), a = as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  for (const n of [0, 4, null, '1']) refused(await plan(a, n, { person_ref: 'P3' }), 'input', /give a slot number from 1 to 3/);
  ok(await plan(a, 1, { person_ref: 'P3', scan_no: 3 }));
  const twice = ok(await plan(a, 1, { person_ref: 'P4' }));
  assert.equal(twice.data.scan_no, 1, 'the slot number is the app\'s, not typed');
  assert.equal((await store.find('hk_records', { ownerId: 'own_a', recordId: 'M1-E' })).length, 1);
});

test('E6 E7 E8 the Scan Plan warns about the same person twice, the same link in the chain and no recording, and never blocks', async () => {
  const { as } = await world(), a = as('a');
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } })); // P4 and P7 are both at Delivery
  ok(await plan(a, 1, { person_ref: 'P4', consent_status: 'Agreed', consent_recorded: true, recording_planned: true }));
  const two = ok(await plan(a, 2, { person_ref: 'P4' }));
  assert.deepEqual(two.flagsOpen.map(f => [f.key, f.message]), [['same_person', message('same_person')]]);
  assert.deepEqual(await flags(a, 1), ['same_person'], 'slot 1 is told too');
  ok(await plan(a, 2, { person_ref: 'P7' }));
  assert.deepEqual([await flags(a, 1), await flags(a, 2)], [['same_chain_link'], ['same_chain_link']]);
  assert.equal((ok(await a('getRecord', { recordId: 'M1-E', instance: 2 }))).flagsOpen[0].message, message('same_chain_link'));
  ok(await plan(a, 2, { person_ref: 'P5' }));
  assert.deepEqual([await flags(a, 1), await flags(a, 2)], [[], []], 'the warnings clear on both slots');
  const three = ok(await plan(a, 3, { person_ref: 'P6', consent_status: 'Agreed', consent_recorded: true, recording_planned: false }));
  assert.deepEqual(three.flagsOpen.map(f => [f.key, f.field, f.message]), [['no_recording', 'recording_planned', 'No recording planned. Take written notes and write them up within the hour.']]);
  const { person_ref, ...scan3 } = scanRecord(3);
  ok(await a('saveRecord', { recordId: 'M1-D1', instance: 3, values: scan3 }), 'F1: a warning never blocks');
  // A change in the Person Register reaches the warnings: P5 moves to Delivery, where P4 is.
  const reg = ok(await a('getRecord', { recordId: 'M1-C' })).rows.register;
  ok(await a('editRow', { recordId: 'M1-C', table: 'register', rowId: reg[4].rowId, values: { step_in_chain: 'Delivery' } }));
  assert.deepEqual(await flags(a, 2), ['same_chain_link']);
});
