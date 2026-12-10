// Records through the one door: save, rows and their history, codes, links and timestamps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, register, entries, run, Q1, Q3, NOW } from './world.js';
import { coachDef } from '../src/engine/missions.js';
import { testReady } from './journey.js';

const rowsOf = (rec, table) => rec.rows[table];
const codes = (rec, table) => rec.rows[table].map(r => r.code);

// The record screen saves each field on its own, so two saves can arrive together (two quick ticks, two tabs).
test('two saves of one record at the same moment keep one record and both values', async () => {
  const { as, store } = await world();
  const save = values => as('a')('saveRecord', { recordId: 'M1-B', values });
  await Promise.all([save({ operational_scope: 'Workshop' }), save({ exclusions: 'Nothing' })]);                               // a new record
  await Promise.all([save({ business_in_scope: 'One business' }), save({ operational_scope: 'Workshop and showroom' })]);     // an existing one
  assert.equal((await store.find('hk_records', { ownerId: 'own_a', recordId: 'M1-B' })).length, 1);
  const d = ok(await as('a')('getRecord', { recordId: 'M1-B' })).data;
  assert.deepEqual([d.business_in_scope, d.operational_scope, d.exclusions], ['One business', 'Workshop and showroom', 'Nothing']);
});

test('getRecord tells the owner when a record cannot be written now, in the words a save would be refused with', async () => {
  const { as } = await world({ fresh: true });
  assert.equal(ok(await as('a')('getRecord', { recordId: 'M1-B' })).readOnly, null);                // Mission 1 is open
  const locked = ok(await as('a')('getRecord', { recordId: 'M2-A' })).readOnly;                     // Mission 2 is Locked
  assert.match(locked, /^P3/);
  assert.equal(refused(await as('a')('saveRecord', { recordId: 'M2-A', values: {} }), 'rule').error, locked);
  assert.equal(ok(await as('asha')('getRecord', { recordId: 'M2-A', ownerId: 'own_a' })).readOnly, null); // staff never write
});

test('A1 every record carries owner, cohort, mission, created and updated', async () => {
  const { as, tick } = await world();
  const first = ok(await as('a')('saveRecord', { recordId: 'M1-B', values: { business_in_scope: 'The packaging unit in Kochi' } }));
  assert.equal(first.ownerId, 'own_a');
  assert.equal(first.cohortId, 'coh_1');
  assert.equal(first.missionId, 'M1');
  assert.equal(first.recordId, 'M1-B');
  assert.equal(first.context, 'hackathon');
  assert.equal(first.createdAt, new Date(NOW).toISOString());
  assert.equal(first.updatedAt, first.createdAt);
  tick(1);
  const second = ok(await as('a')('saveRecord', { recordId: 'M1-B', values: { operational_scope: 'Orders from enquiry to payment' } }));
  assert.equal(second.id, first.id, 'one record per owner, record and instance');
  assert.equal(second.createdAt, first.createdAt);
  assert.ok(second.updatedAt > first.updatedAt);
  assert.equal(second.data.business_in_scope, 'The packaging unit in Kochi', 'a save changes only the fields it sends');
});

test('A1 instances: one record per scan or order, and only where the record has them', async () => {
  const { as } = await world();
  const s2 = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 2, values: { entries: entries() } }));
  assert.equal(s2.instance, 2);
  assert.equal(s2.data.scan_id, 'S2', 'the scan id comes from the instance');
  const o3 = ok(await as('a')('saveRecord', { recordId: 'M3-B', instance: 3, values: { order_ref: 'Order 4503' } }));
  assert.equal(o3.data.order_no, 3);
  refused(await as('a')('saveRecord', { recordId: 'M1-D2', values: { entries: entries() } }), 'input', /scan/i);
  refused(await as('a')('saveRecord', { recordId: 'M3-B', instance: 4, values: {} }), 'input');
  refused(await as('a')('saveRecord', { recordId: 'M1-B', instance: 1, values: {} }), 'input');
  refused(await as('a')('saveRecord', { recordId: 'M1-F', values: {} }), 'role', /coach/i);
  refused(await as('a')('saveRecord', { recordId: 'M9-Z', values: {} }), 'input');
});

test('A6 each field kind is checked on save: real dates, listed choices, numbers in range', async () => {
  const { as } = await world();
  const fire = d => ({ fires: [{ original_complaint: 'Dispatch never tells me', date_observed: d, seat_involved: 'Dispatch clerk', what_happened: 'Order 4471 left two days late', verdict_words_removed: 'Yes' }] });
  refused(await as('a')('saveRecord', { recordId: 'M1-A', values: fire('2026-02-30') }), 'input', /real date/);
  refused(await as('a')('saveRecord', { recordId: 'M1-A', values: fire('not proven') }), 'input', /real date/);
  ok(await as('a')('saveRecord', { recordId: 'M1-A', values: fire('2026-11-03') }));
  refused(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: [{ step_in_chain: 'Other step' }] } }), 'input', /listed/);
  ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await as('a')('saveRecord', { recordId: 'M1-E', instance: 1, values: { person_ref: 'P3', consent_status: 'Agreed', consent_recorded: true, recording_planned: true } }));
  refused(await as('a')('saveRecord', { recordId: 'M1-D1', instance: 1, values: { consent_confirmed: true, length_minutes: 500 } }), 'input', /1 to 240/);
  refused(await as('a')('saveRecord', { recordId: 'M1-B', values: { not_a_field: 'x' } }), 'input', /not_a_field/);
  const map = ok(await as('a')('saveRecord', { recordId: 'M3-C', instance: 1, values: { map: [{ stage: 'Enquiry', real_date: 'not proven' }] } }));
  assert.equal(map.rows.map[0].data.real_date, 'not proven', 'M3-C real_date allows "not proven" (DEF-3)');
});

test('F1 flags are saved with the record and never stop the save; the register\'s private names are matched (F8)', async () => {
  const { as } = await world();
  ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-A', values: { fires: [{ original_complaint: 'Dispatch is lazy', date_observed: '2026-11-03',
    seat_involved: 'Suresh', what_happened: 'The careless clerk lost ₹ 2 lakh', verdict_words_removed: 'Not yet' }] } }));
  const keys = rec.flagsOpen.map(f => f.field + ':' + f.key).sort();
  assert.deepEqual(keys, ['seat_involved:private_name', 'what_happened:custom:fact', 'what_happened:money_figure', 'what_happened:verdict_word']);
  const rowId = rec.rows.fires[0].rowId;
  assert.ok(rec.flagsOpen.every(f => f.table === 'fires' && f.rowId === rowId));
  const fixed = ok(await as('a')('editRow', { recordId: 'M1-A', table: 'fires', rowId, values: { seat_involved: 'Dispatch clerk', what_happened: 'Order 4471 left on 14 November' } }));
  assert.deepEqual(fixed.record.flagsOpen, [], 'flags are worked out again on every save');
});

test('L10 every row gets a permanent rowId; an edit keeps the earlier values in its history; nothing is removed', async () => {
  const { as, tick } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register().slice(0, 3) } }));
  const ids = rowsOf(rec, 'register').map(r => r.rowId);
  assert.equal(new Set(ids).size, 3);
  tick(1);
  const edited = ok(await as('a')('editRow', { recordId: 'M1-C', table: 'register', rowId: ids[1], values: { function: 'Approves the quotation' } }));
  assert.equal(edited.row.rowId, ids[1]);
  assert.equal(edited.row.data.function, 'Approves the quotation');
  assert.equal(edited.row.history.length, 1);
  assert.equal(edited.row.history[0].data.function, 'Prepares the quotation paperwork');
  assert.equal(edited.row.history[0].by, 'u_a');
  // A save that sends only some rows, or none, removes nothing. Rows with a rowId are edits; rows without are new.
  const again = ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: [{ rowId: ids[0], what_they_touch: 'Enquiry book' }, { function: 'Packs the order', step_in_chain: 'Delivery' }] } }));
  assert.deepEqual(rowsOf(again, 'register').map(r => r.rowId).slice(0, 3), ids);
  assert.equal(rowsOf(again, 'register').length, 4);
  assert.equal(rowsOf(again, 'register')[0].data.what_they_touch, 'Enquiry book');
  assert.equal(rowsOf(again, 'register')[0].data.function, 'Prepares the enquiry paperwork', 'an edit changes only what it sends');
  // The same values again change nothing and add no history.
  const same = ok(await as('a')('editRow', { recordId: 'M1-C', table: 'register', rowId: ids[1], values: { function: 'Approves the quotation' } }));
  assert.equal(same.row.history.length, 1);
  refused(await as('a')('editRow', { recordId: 'M1-C', table: 'register', rowId: 'r99', values: { function: 'x' } }), 'input');
});

test('L10 a withdrawn row stays, with its reason, and the coach sees it; a run in the test log is never withdrawn', async () => {
  const { as } = await world();
  await testReady(as('a'));
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  const third = rowsOf(rec, 'register')[2];
  refused(await as('a')('withdrawRow', { recordId: 'M1-C', table: 'register', rowId: third.rowId }), 'input', /reason/i);
  const out = ok(await as('a')('withdrawRow', { recordId: 'M1-C', table: 'register', rowId: third.rowId, reason: 'Listed twice' }));
  assert.equal(out.row.withdrawn.reason, 'Listed twice');
  const seen = ok(await as('asha')('getRecord', { recordId: 'M1-C', ownerId: 'own_a' }));
  assert.equal(rowsOf(seen, 'register').length, 8);
  assert.equal(rowsOf(seen, 'register')[2].withdrawn.reason, 'Listed twice');
  refused(await as('a')('editRow', { recordId: 'M1-C', table: 'register', rowId: third.rowId, values: { function: 'x' } }), 'rule', /withdrawn/);
  // A withdrawn row frees its place: the register holds 8 people, so one more can be added. Its number is new (HK-11).
  const added = ok(await as('a')('addRow', { recordId: 'M1-C', table: 'register', values: { function: 'Collects payment', step_in_chain: 'Payment' } }));
  assert.equal(added.row.code, 'P9');
  refused(await as('a')('addRow', { recordId: 'M1-C', table: 'register', values: { function: 'One too many', step_in_chain: 'Payment' } }), 'input', /8 at most/);

  const log = ok(await as('a')('saveRecord', { recordId: 'M4-E', values: { test_log: [run('2026-12-04')] } }));
  refused(await as('a')('withdrawRow', { recordId: 'M4-E', table: 'test_log', rowId: log.rows.test_log[0].rowId, reason: 'Wrong order' }), 'rule', /L10/);
});

test('L3 entry codes follow S{scan}-{nn}, and a code is never reused', async () => {
  const { as } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: entries() } }));
  assert.deepEqual(codes(rec, 'entries'), ['S1-01', 'S1-02', 'S1-03']);
  assert.equal(rec.rows.entries[0].data.entry_code, 'S1-01');
  ok(await as('a')('withdrawRow', { recordId: 'M1-D2', instance: 1, table: 'entries', rowId: rec.rows.entries[2].rowId, reason: 'Said by a customer, not staff' }));
  const added = ok(await as('a')('addRow', { recordId: 'M1-D2', instance: 1, table: 'entries', values: { layer: Q3, verbatim_text: 'I call the owner directly' } }));
  assert.equal(added.row.code, 'S1-04');
  const other = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 3, values: { entries: entries().slice(0, 1) } }));
  assert.deepEqual(codes(other, 'entries'), ['S3-01']);
  // A typed code is ignored: the app assigns it.
  const typed = ok(await as('a')('addRow', { recordId: 'M1-D2', instance: 1, table: 'entries', values: { entry_code: 'S1-01', layer: Q1, verbatim_text: 'Nobody tells me' } }));
  assert.equal(typed.row.code, 'S1-05');
});

test('L3 splitting an entry keeps the original and gives each part the next code', async () => {
  const { as } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: [
    { layer: Q1, verbatim_text: 'I called the office twice. Nobody could tell me' }, ...entries().slice(1)] } }));
  const first = rec.rows.entries[0];
  const out = ok(await as('a')('splitEntry', { instance: 1, rowId: first.rowId, parts: [
    { verbatim_text: 'I called the office twice' }, { layer: Q1, verbatim_text: 'Nobody could tell me' }] }));
  assert.deepEqual(out.codes, ['S1-04', 'S1-05']);
  const entriesNow = out.record.rows.entries;
  const original = entriesNow.find(r => r.code === 'S1-01');
  assert.equal(original.data.verbatim_text, 'I called the office twice. Nobody could tell me', 'the original words are kept');
  assert.match(original.withdrawn.reason, /Split into S1-04, S1-05/);
  const parts = entriesNow.filter(r => ['S1-04', 'S1-05'].includes(r.code));
  assert.ok(parts.every(r => r.from === 'S1-01' && r.data.layer === Q1 && !r.data.owner_confirmed));
  refused(await as('a')('splitEntry', { instance: 1, rowId: first.rowId, parts: [{ verbatim_text: 'a' }, { verbatim_text: 'b' }] }), 'rule', /withdrawn/);
  refused(await as('a')('splitEntry', { instance: 1, rowId: entriesNow[1].rowId, parts: [{ verbatim_text: 'Only one part' }] }), 'input', /two/);
});

test('L3 an entry is never overwritten: restoring its words keeps the original and assigns the next code', async () => {
  const { as } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: [{ layer: Q1, verbatim_text: 'Approval status unclear' }, ...entries().slice(1)] } }));
  const polished = rec.rows.entries[0];
  refused(await as('a')('editRow', { recordId: 'M1-D2', instance: 1, table: 'entries', rowId: polished.rowId, values: { verbatim_text: 'Nobody could tell me' } }), 'rule', /L3/);
  refused(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: [{ rowId: polished.rowId, verbatim_text: 'Nobody could tell me' }] } }), 'rule', /L3/);
  const out = ok(await as('a')('restoreEntry', { instance: 1, rowId: polished.rowId, verbatim_text: 'I called the office twice. Nobody could tell me' }));
  assert.deepEqual(out.codes, ['S1-04']);
  const all = out.record.rows.entries;
  assert.equal(all[0].data.verbatim_text, 'Approval status unclear');
  assert.match(all[0].withdrawn.reason, /Words restored in S1-04/);
  assert.equal(all[3].from, 'S1-01');
});

test('DEC-4 Pain Scan entries are confirmed one by one', async () => {
  const { as } = await world();
  const rec = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { owner_confirmed: true, entries: entries() } }));
  assert.ok(rec.rows.entries.every(r => !r.data.owner_confirmed), 'one tick for every entry is not accepted');
  const out = ok(await as('a')('confirmEntry', { instance: 1, rowId: rec.rows.entries[1].rowId }));
  assert.deepEqual(out.record.rows.entries.map(r => !!r.data.owner_confirmed), [false, true, false]);
  assert.equal(out.row.history.length, 1);
});

test('L3 codes: register P{n}, contradictions C{n}, issues SI{n}, chain CH{n}, events O{order}-E{n}, runs R{n}, fires and rungs by number', async () => {
  const { as } = await world();
  await testReady(as('a'));
  const c = rec => rec.rows;
  ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: entries() } }));
  for (const r of ok(await as('a')('getRecord', { recordId: 'M1-D2', instance: 1 })).rows.entries) ok(await as('a')('confirmEntry', { instance: 1, rowId: r.rowId }));
  const reg = ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register().slice(0, 2) } }));
  assert.deepEqual(codes(reg, 'register'), ['P1', 'P2']);
  assert.equal(c(reg).register[1].data.person_ref, 'P2');
  const m2a = ok(await as('a')('saveRecord', { recordId: 'M2-A', values: { contradictions: [
    { entry_code_a: 'S1-01', entry_code_b: 'S1-02', same_subject: 'Yes', both_can_be_true: 'No' }, { entry_code_a: 'S1-02', entry_code_b: 'S1-03' }] } }));
  assert.deepEqual(codes(m2a, 'contradictions'), ['C1', 'C2']);
  const m2b = ok(await as('a')('saveRecord', { recordId: 'M2-B', values: { issues: [{ issue_line: 'No written cut-off' }] } }));
  assert.deepEqual(codes(m2b, 'issues'), ['SI1']);
  const m2c = ok(await as('a')('saveRecord', { recordId: 'M2-C', values: { chain: [{ issue_id: 'SI1', contradiction_id: 'C1' }] } }));
  assert.deepEqual(codes(m2c, 'chain'), ['CH1']);
  const m3d = ok(await as('a')('saveRecord', { recordId: 'M3-D', instance: 2, values: { events: [{ what_happened: 'Truck waited' }, { what_happened: 'Invoice late' }] } }));
  assert.deepEqual(codes(m3d, 'events'), ['O2-E1', 'O2-E2']);
  const m4e = ok(await as('a')('saveRecord', { recordId: 'M4-E', values: { test_log: [run('2026-12-04'), run('2026-12-04')] } }));
  assert.deepEqual(codes(m4e, 'test_log'), ['R1', 'R2']);
  const fires = ok(await as('a')('saveRecord', { recordId: 'M1-A', values: { fires: [{ what_happened: 'One' }, { what_happened: 'Two' }] } }));
  assert.deepEqual(fires.rows.fires.map(r => r.data.fire_no), [1, 2]);
  const whys = ok(await as('a')('saveRecord', { recordId: 'M2-E', values: { whys: [{ answer: 'Because' }] } }));
  assert.equal(whys.rows.whys[0].data.rung_no, 1);
});

test('L3 failure groups are G1, G2 in order: a pair joins a group that exists or starts the next one', async () => {
  const { as } = await world();
  ok(await as('a')('saveRecord', { recordId: 'M3-D', instance: 1, values: { events: [{ what_happened: 'a' }, { what_happened: 'b' }, { what_happened: 'c' }] } }));
  refused(await as('a')('saveRecord', { recordId: 'M3-E', values: { pairs: [{ event_id_a: 'O1-E1', event_id_b: 'O1-E2', same_weakness: 'Yes', group_id: 'G2' }] } }), 'input', /G1/);
  const rec = ok(await as('a')('saveRecord', { recordId: 'M3-E', values: { pairs: [
    { event_id_a: 'O1-E1', event_id_b: 'O1-E2', same_weakness: 'Yes', group_id: 'g1' },
    { event_id_a: 'O1-E2', event_id_b: 'O1-E3', same_weakness: 'Yes', group_id: 'G2' }] } }));
  assert.deepEqual(rec.rows.pairs.map(r => r.data.group_id), ['G1', 'G2']);
  refused(await as('a')('saveRecord', { recordId: 'M3-F', values: { group_id: 'G3' } }), 'input', /A4/);
  ok(await as('a')('saveRecord', { recordId: 'M3-F', values: { group_id: 'G2' } }));
});

test('A4 a link must point to an existing record of the same owner', async () => {
  const { as } = await world();
  ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await as('b')('saveRecord', { recordId: 'M1-C', values: { register: register().slice(0, 2) } }));
  ok(await as('a')('saveRecord', { recordId: 'M1-E', instance: 1, values: { person_ref: 'P8', consent_status: 'Not yet asked' } }));
  refused(await as('b')('saveRecord', { recordId: 'M1-E', instance: 1, values: { person_ref: 'P8' } }), 'input', /^E1 /); // B has P1 and P2 only
  refused(await as('a')('saveRecord', { recordId: 'M4-D', values: { seat_holder_ref: 'P12' } }), 'input', /A4/);
  refused(await as('a')('saveRecord', { recordId: 'M3-F', values: { anchor_issue_ref: 'SI1' } }), 'input', /A4/);
  ok(await as('a')('saveRecord', { recordId: 'M2-B', values: { issues: [{ issue_line: 'No written cut-off' }] } }));
  ok(await as('a')('saveRecord', { recordId: 'M3-F', values: { anchor_issue_ref: 'SI1' } }));
  refused(await as('b')('saveRecord', { recordId: 'M3-F', values: { anchor_issue_ref: 'SI1' } }), 'input', /A4/);
  refused(await as('a')('saveRecord', { recordId: 'M3-D', instance: 1, values: { events: [{ what_happened: 'Truck waited', linked_fire_no: 3 }] } }), 'input', /A4/);
  // A link to a withdrawn row is refused; the existing link stays as it was.
  const reg = ok(await as('a')('getRecord', { recordId: 'M1-C' }));
  ok(await as('a')('withdrawRow', { recordId: 'M1-C', table: 'register', rowId: reg.rows.register[6].rowId, reason: 'Left the business' }));
  refused(await as('a')('saveRecord', { recordId: 'M1-E', instance: 2, values: { person_ref: 'P7' } }), 'input', /withdrawn/);
  assert.equal(ok(await as('a')('getRecord', { recordId: 'M1-E', instance: 1 })).data.person_ref, 'P8');
});

test('A4 linked values are read from the target, never copied', async () => {
  const { as } = await world();
  const reg = ok(await as('a')('saveRecord', { recordId: 'M1-C', values: { register: register() } }));
  ok(await as('a')('saveRecord', { recordId: 'M4-D', values: { seat_holder_ref: 'P4' } }));
  let rules = ok(await as('a')('getRecord', { recordId: 'M4-D' }));
  assert.equal(rules.data.seat_holder_ref, 'P4');
  assert.equal(rules.linked.P4.recordId, 'M1-C');
  assert.equal(rules.linked.P4.data.function, 'Prepares the delivery paperwork');
  ok(await as('a')('editRow', { recordId: 'M1-C', table: 'register', rowId: reg.rows.register[3].rowId, values: { function: 'Loads the truck' } }));
  rules = ok(await as('a')('getRecord', { recordId: 'M4-D' }));
  assert.equal(rules.linked.P4.data.function, 'Loads the truck');
  // The coach sees the private name through the link; the admin does not.
  ok(await as('a')('saveRecord', { recordId: 'M1-E', instance: 1, values: { person_ref: 'P1' } }));
  assert.equal(ok(await as('asha')('getRecord', { recordId: 'M1-E', instance: 1, ownerId: 'own_a' })).linked.P1.data.name_private, 'Suresh Kumar');
  assert.ok(!('name_private' in ok(await as('admin')('getRecord', { recordId: 'M1-E', instance: 1, ownerId: 'own_a' })).linked.P1.data));
});

test('P5 L2 a contradiction can cite only owner-confirmed Pain Scan entries that exist', async () => {
  const { as } = await world();
  const scan = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: entries() } }));
  refused(await as('a')('saveRecord', { recordId: 'M2-A', values: { contradictions: [{ entry_code_a: 'S1-01', entry_code_b: 'S1-02' }] } }), 'input', /P5/);
  for (const r of scan.rows.entries.slice(0, 2)) ok(await as('a')('confirmEntry', { instance: 1, rowId: r.rowId }));
  ok(await as('a')('saveRecord', { recordId: 'M2-A', values: { contradictions: [{ entry_code_a: 'S1-01', entry_code_b: 'S1-02' }] } }));
  refused(await as('a')('saveRecord', { recordId: 'M2-A', values: { contradictions: [{ entry_code_a: 'S1-01', entry_code_b: 'S2-07' }] } }), 'input', /P5/);
});

test('L4 an evidence chain row needs a contradiction whose test result is Contradiction', async () => {
  const { as } = await world();
  const scan = ok(await as('a')('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: entries() } }));
  for (const r of scan.rows.entries) ok(await as('a')('confirmEntry', { instance: 1, rowId: r.rowId }));
  const m2a = ok(await as('a')('saveRecord', { recordId: 'M2-A', values: { contradictions: [
    { entry_code_a: 'S1-01', entry_code_b: 'S1-02', same_subject: 'No', both_can_be_true: 'No' },
    { entry_code_a: 'S1-02', entry_code_b: 'S1-03' }] } }));
  ok(await as('a')('saveRecord', { recordId: 'M2-B', values: { issues: [{ issue_line: 'No written cut-off' }] } }));
  refused(await as('a')('saveRecord', { recordId: 'M2-C', values: { chain: [{ issue_id: 'SI1', contradiction_id: 'C1' }] } }), 'input', /L4 .*C1 is not one/); // two topics
  refused(await as('a')('saveRecord', { recordId: 'M2-C', values: { chain: [{ issue_id: 'SI1', contradiction_id: 'C2' }] } }), 'input', /L4/); // not tested yet
  ok(await as('a')('editRow', { recordId: 'M2-A', table: 'contradictions', rowId: m2a.rows.contradictions[0].rowId, values: { same_subject: 'Yes' } }));
  ok(await as('a')('saveRecord', { recordId: 'M2-C', values: { chain: [{ issue_id: 'SI1', contradiction_id: 'C1' }] } }));
});

test('A3 a run saved on a later day than its log date is marked back-dated, with the system timestamp', async () => {
  const { as, tick } = await world();
  await testReady(as('a'));
  const rec = ok(await as('a')('saveRecord', { recordId: 'M4-E', values: { test_log: [run('2026-12-04'), run('2026-12-03')] } }));
  const [today, yesterday] = rec.rows.test_log;
  assert.equal(today.data.entry_timestamp, new Date(NOW).toISOString());
  assert.equal(today.backDated, false);
  assert.equal(yesterday.backDated, true);
  // The owner cannot type the timestamp, and a later edit keeps the first one.
  tick(2);
  const edited = ok(await as('a')('editRow', { recordId: 'M4-E', table: 'test_log', rowId: today.rowId, values: { note: 'Dispatch set the date', entry_timestamp: '2026-12-01T09:00:00.000Z' } }));
  assert.equal(edited.row.data.entry_timestamp, new Date(NOW).toISOString());
  assert.equal(edited.row.backDated, false, 'back-dating compares the first save with the log date');
  const moved = ok(await as('a')('editRow', { recordId: 'M4-E', table: 'test_log', rowId: today.rowId, values: { log_date: '2026-12-02' } }));
  assert.equal(moved.row.backDated, true);
  const added = ok(await as('a')('addRow', { recordId: 'M4-E', table: 'test_log', values: run('2026-12-05') }));
  assert.equal(added.row.backDated, true, 'saved on 6 December for a run on 5 December');
  const coach = ok(await as('asha')('getRecord', { recordId: 'M4-E', ownerId: 'own_a' }));
  assert.deepEqual(coach.rows.test_log.map(r => r.backDated), [true, true, true]);
});

test('HK-56 a Pain Scan entry answers one of the eight questions; the Say, Feel and Do layers and their check are gone', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const def = ok(await a('getRecord', { recordId: 'M1-D2', instance: 1 })).def.fields.find(f => f.name === 'layer');
  assert.deepEqual([def.label, def.choices.length, def.choices[0], def.choices[7]], ['Question', 8, 'What do you actually do in a typical week?', 'Where is disproportionate effort going?']);
  refused(await a('addRow', { recordId: 'M1-D2', instance: 1, table: 'entries', values: { layer: 'Say (what they say the problem is)', verbatim_text: 'Nobody tells me' } }), 'input');
  const one = (q, t) => ({ layer: q, verbatim_text: t });
  const rec = ok(await a('saveRecord', { recordId: 'M1-D2', instance: 1, values: { entries: [one(Q1, 'I chase approvals'), one(Q1, 'I phone the store'), one(Q1, 'I wait for the owner')] } }));
  assert.deepEqual(rec.left, [], 'three entries on one question are enough: no layer to cover');
  assert.deepEqual(coachDef('M1').checks.map(c => c.name), ['notes_verbatim', 'fires_are_observations', 'rules_kept', 'consent_complete']);
});
