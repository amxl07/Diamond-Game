// Versions, pins, locks and freezes (A2, L6, L8, L9, L12, L17). Lock, freeze and pin are engine steps here: their
// guards (the coach's four-question test, a Held result, the test start gate) come in Phases 3 and 4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, register, anchor, versionB, testRules, run, NOW } from './world.js';
import { engineCtx } from '../src/backend.js';
import * as V from '../src/engine/versions.js';
import { named } from './journey.js';

const owner = async (w, who = 'u_a') => engineCtx(w.store, () => NOW, who);

test('A2 every edit to the Anchor draft saves a new version, and nothing is overwritten', async () => {
  const w = await world(), a = w.as('a');
  const v1 = ok(await a('saveRecord', { recordId: 'M2-F', values: anchor('Orders wait because nobody owns the date') }));
  assert.equal(v1.versionNo, 1);
  assert.equal(v1.data.version_no, 1);
  const v2 = ok(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'Urgent orders have no written rule for who sets the dispatch date' } }));
  assert.equal(v2.versionNo, 2);
  const same = ok(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'Urgent orders have no written rule for who sets the dispatch date' } }));
  assert.equal(same.versionNo, 2, 'a save that changes nothing is not a new version');
  const list = ok(await a('listVersions', { recordId: 'M2-F' }));
  assert.deepEqual(list.map(v => v.versionNo), [1, 2]);
  assert.equal(list[0].data.anchor_text, 'Orders wait because nobody owns the date');
  assert.equal(list[1].data.anchor_text, 'Urgent orders have no written rule for who sets the dispatch date');
  assert.equal(list[0].data.version_no, 1);
  // The coach reads the same versions; owner B reads none of them (V1).
  assert.equal(ok(await w.as('asha')('listVersions', { recordId: 'M2-F', ownerId: 'own_a' })).length, 2);
  refused(await w.as('b')('listVersions', { recordId: 'M2-F', ownerId: 'own_a' }), 'assign');
});

test('A2 Version B saves a new version on each edit', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB('Urgent orders wait for the owner to set a date') }));
  ok(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch lead' } }));
  const list = ok(await a('listVersions', { recordId: 'M4-A' }));
  assert.deepEqual(list.map(v => [v.versionNo, v.data.line3_owning_role]), [[1, 'Dispatch desk'], [2, 'Dispatch lead']]);
});

test('L6 after the Anchor is locked the sentence is read-only; a change is a new, dated version with a reason', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M2-F', values: anchor() }));
  refused(await a('saveRecord', { recordId: 'M2-F', values: { lock_status: 'Locked' } }), 'rule', /L5/);
  const locked = await V.lock(await owner(w), 'own_a', { declaration: 'I name this Anchor in my own words' });
  assert.equal(locked.data.lock_status, 'Locked');
  assert.equal(locked.data.lock_timestamp, new Date(NOW).toISOString());
  assert.equal(locked.lock.versionNo, 1);
  refused(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'A quiet edit' } }), 'rule', /L6/);
  refused(await a('recordChange', { recordId: 'M2-F', values: { anchor_text: 'Urgent orders have no written cut-off for the dispatch date' } }), 'input', /reason/i);
  w.tick(3);
  const changed = ok(await a('recordChange', { recordId: 'M2-F', values: { anchor_text: 'Urgent orders have no written cut-off for the dispatch date' }, reason: 'The coach call showed the cut-off is the missing piece' }));
  assert.equal(changed.versionNo, 2);
  assert.equal(changed.data.lock_status, 'Locked', 'the record stays locked');
  assert.deepEqual(changed.changeLog.map(c => [c.versionNo, c.on, c.reason]), [[2, '2026-12-07', 'The coach call showed the cut-off is the missing piece']]);
  const list = ok(await a('listVersions', { recordId: 'M2-F' }));
  assert.equal(list[0].data.anchor_text, anchor().anchor_text, 'the locked version stays as it was');
  assert.equal(list[1].reason, 'The coach call showed the cut-off is the missing piece');
  refused(await a('recordChange', { recordId: 'M1-B', values: { exclusions: 'x' }, reason: 'y' }), 'rule', /not locked/);
});

test('L6 the Flow Choice links to the locked Anchor version', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M2-F', values: anchor() }));
  const before = ok(await a('saveRecord', { recordId: 'M3-A', values: { flow_name: 'Urgent orders' } }));
  assert.equal(before.data.anchor_version_ref ?? null, null, 'no link while the Anchor is a draft');
  await V.lock(await owner(w), 'own_a', { declaration: 'I name this Anchor in my own words' });
  const flow = ok(await a('saveRecord', { recordId: 'M3-A', values: { anchor_version_ref: 'typed', starts_at: 'Enquiry' } }));
  const versions = ok(await a('listVersions', { recordId: 'M2-F' }));
  assert.equal(flow.data.anchor_version_ref, versions[0].id);
  assert.equal(flow.linked[versions[0].id].data.anchor_text, anchor().anchor_text);
});

test('L8 Version B line 1 is copied from the Bottleneck Note; an edit to it saves a version and flags the coach', async () => {
  const w = await world(), a = w.as('a');
  const note = ok(await a('saveRecord', { recordId: 'M3-F', values: { bottleneck_sentence: 'Urgent orders wait for the owner to set a dispatch date' } }));
  ok(await a('saveRecord', { recordId: 'M3-A', values: { flow_name: 'Urgent orders' } }));
  const v1 = ok(await a('saveRecord', { recordId: 'M4-A', values: versionB() }));
  assert.equal(v1.data.line1_bottleneck, 'Urgent orders wait for the owner to set a dispatch date');
  assert.equal(v1.data.bottleneck_ref, note.id);
  assert.equal(v1.linked[note.id].recordId, 'M3-F');
  assert.ok(!v1.flagsOpen.some(f => f.key === 'L8'));
  const v2 = ok(await a('saveRecord', { recordId: 'M4-A', values: { line1_bottleneck: 'Urgent orders wait for the owner to set a dispatch date.' } }));
  assert.equal(v2.versionNo, 2);
  const flag = v2.flagsOpen.find(f => f.key === 'L8');
  assert.equal(flag.field, 'line1_bottleneck');
  assert.equal(flag.coach, true);
  const owners = ok(await a('getRecord', { recordId: 'M4-A' }));
  assert.ok(owners.flagsOpen.some(f => f.key === 'L8'), 'the owner sees it too: nothing is hidden from the owner');
});

test('L9 starting the test pins the current versions; a later edit asks to confirm, makes a new version and restarts the test', async () => {
  const w = await world(), a = w.as('a');
  await named(a);
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB('Urgent orders wait for the owner') }));
  ok(await a('saveRecord', { recordId: 'M4-B', values: { five_questions: [{ step: 'Approval', q1_owner_one_seat: 'Dispatch desk' }] } }));
  ok(await a('saveRecord', { recordId: 'M4-D', values: testRules() }));
  const pinned = await V.pin(await owner(w), 'own_a', 'T1', ['M4-A', 'M4-B', 'M4-C', 'M4-D']);
  assert.deepEqual(pinned.map(p => [p.recordId, p.versionNo]), [['M4-A', 1], ['M4-B', 1], ['M4-D', 1]], 'a record not yet written is not pinned');

  refused(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch lead' } }), 'rule', /L9/);
  refused(await a('addRow', { recordId: 'M4-B', table: 'five_questions', values: { step: 'Delivery' } }), 'rule', /L9/);
  const changed = ok(await a('saveRecord', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch lead' }, confirmRestart: true }));
  assert.equal(changed.versionNo, 2);
  assert.equal(changed.restartsTest, 'T1');
  assert.equal(changed.pinnedBy, null);
  const list = ok(await a('listVersions', { recordId: 'M4-A' }));
  assert.deepEqual(list.map(v => [v.versionNo, v.pinnedBy, v.data.line3_owning_role]), [[1, 'T1', 'Dispatch desk'], [2, null, 'Dispatch lead']]);
  // The Five Questions became versioned when pinned: an added row makes version 2, and version 1 keeps its rows.
  const fq = ok(await a('addRow', { recordId: 'M4-B', table: 'five_questions', values: { step: 'Delivery' }, confirmRestart: true }));
  assert.equal(fq.record.versionNo, 2);
  const fqv = ok(await a('listVersions', { recordId: 'M4-B' }));
  assert.equal(fqv[0].rows.five_questions.length, 1);
  assert.equal(fqv[1].rows.five_questions.length, 2);
  // Runs logged while the test runs are never pinned: the log is added to as runs happen.
  ok(await a('saveRecord', { recordId: 'M4-E', values: { test_log: [run('2026-12-04')] } }));
});

test('L9 a pinned rescue definition may be added to but not weakened', async () => {
  const w = await world(), a = w.as('a');
  await named(a);
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await a('saveRecord', { recordId: 'M4-D', values: testRules() }));
  await V.pin(await owner(w), 'own_a', 'T1', ['M4-D']);
  refused(await a('saveRecord', { recordId: 'M4-D', values: { rescue_definition: 'Any time I set the date' }, confirmRestart: true }), 'rule', /L9 .*added to/);
  const out = ok(await a('saveRecord', { recordId: 'M4-D', values: { rescue_definition: 'Any time I step in to set a dispatch date myself. Also any call I make to the transporter.' }, confirmRestart: true }));
  assert.equal(out.versionNo, 2);
});

test('L12 after the freeze the workflow is read-only; a change is a dated decision with a reason in the change log', async () => {
  const w = await world(), a = w.as('a');
  await named(a);
  ok(await a('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await a('saveRecord', { recordId: 'M4-A', values: versionB('Urgent orders wait for the owner') }));
  ok(await a('saveRecord', { recordId: 'M4-C', values: { handover_checks: [{ from_step: 'Approval', to_step: 'Delivery' }] } }));
  ok(await a('saveRecord', { recordId: 'M4-D', values: testRules() }));
  ok(await a('saveRecord', { recordId: 'M4-G', values: { freeze_declaration: 'This is now my official way of working.' } }));
  const g = await V.freeze(await owner(w), 'own_a');
  assert.equal(g.data.status, 'Frozen');
  assert.equal(g.data.frozen_version_no, 1);
  assert.equal(g.data.freeze_timestamp, new Date(NOW).toISOString());
  for (const [recordId, args] of [['M4-A', { values: { line3_owning_role: 'x' } }], ['M4-D', { values: { test_length_days: 10 } }], ['M4-G', { values: { what_broke: 'x' } }]])
    refused(await a('saveRecord', { recordId, ...args, confirmRestart: true }), 'rule', /L12/);
  const rows = ok(await a('getRecord', { recordId: 'M4-C' })).rows.handover_checks;
  refused(await a('editRow', { recordId: 'M4-C', table: 'handover_checks', rowId: rows[0].rowId, values: { what_transferred: 'x' } }), 'rule', /L12/);
  refused(await a('withdrawRow', { recordId: 'M4-C', table: 'handover_checks', rowId: rows[0].rowId, reason: 'x' }), 'rule', /L12/);
  w.tick(10);
  const changed = ok(await a('recordChange', { recordId: 'M4-A', values: { line3_owning_role: 'Dispatch lead' }, reason: 'The dispatch desk was renamed' }));
  assert.equal(changed.versionNo, 2);
  const after = ok(await a('getRecord', { recordId: 'M4-G' }));
  assert.equal(after.data.status, 'Frozen');
  assert.equal(after.data.change_log.length, 1);
  const entry = after.linked[after.data.change_log[0]];
  assert.equal(entry.reason, 'The dispatch desk was renamed');
  assert.equal(entry.recordId, 'M4-A');
  assert.equal(entry.on, '2026-12-14');
  refused(await a('saveRecord', { recordId: 'M4-G', values: { change_log: [] } }), 'rule', /L12/);
});

test('L17 a coach-directed reissue keeps version 1 visible beside version 2, with the reason', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M2-F', values: anchor() }));
  await V.lock(await owner(w), 'own_a', { declaration: 'I name this Anchor in my own words' });
  refused(await a('directReissue', { recordId: 'M2-F', reason: 'x' }), 'role');
  refused(await w.as('ben')('directReissue', { ownerId: 'own_a', recordId: 'M2-F', reason: 'Not in the owner\'s words' }), 'assign');
  refused(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M2-F' }), 'input', /reason/i);
  refused(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M1-B', reason: 'x' }), 'rule');
  const re = ok(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M2-F', reason: 'The sentence is the coach\'s words, not the owner\'s' }));
  assert.equal(re.data.lock_status, 'Draft');
  const v2 = ok(await a('saveRecord', { recordId: 'M2-F', values: { anchor_text: 'We have no written rule for who decides the dispatch date of an urgent order' } }));
  assert.equal(v2.versionNo, 2);
  const list = ok(await a('listVersions', { recordId: 'M2-F' }));
  assert.equal(list.length, 2);
  assert.equal(list[0].lockedAt, new Date(NOW).toISOString(), 'version 1 is the one that was locked');
  assert.equal(list[0].data.anchor_text, anchor().anchor_text);
  assert.equal(list[1].reason, 'Reissue directed by your coach: The sentence is the coach\'s words, not the owner\'s');
  assert.equal(list[1].lockedAt, null);
  assert.equal(list[1].data.lock_status, 'Draft');
});
