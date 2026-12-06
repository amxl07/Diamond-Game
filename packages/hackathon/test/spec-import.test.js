// The generated config is the client's spec, imported. These tests fail when the source files change and
// nobody has re-run npm run hk:import, or when the import loses something.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build, OUT_DIR, lf } from '../../../scripts/hackathon/import-spec.mjs';
import { RECORDS } from '../src/config/generated/records.js';
import { RULES } from '../src/config/generated/rules.js';
import { COACH_RECORDS } from '../src/config/generated/coach-records.js';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { CALCS } from '../src/config/generated/calcs.js';
import { SHARED_FLAGS, CUSTOM_FLAGS, CUSTOM_LOGIC_SOURCE } from '../src/config/generated/flags.js';

const fresh = build();
const fields = RECORDS.flatMap(r => r.fields.map(f => ({ record: r.record, ...f })));

test('Generated config counts: 39 records, 108 rules, 5 coach records (Mission 5 from its approved draft), 25 worksheets and 5 derived (Bonus 3)', () => {
  assert.equal(RECORDS.length, 39);
  assert.equal(RULES.length, 108);
  assert.equal(COACH_RECORDS.length, 5);
  assert.equal(Object.keys(WORKSHEETS).length, 30);
  assert.equal(Object.values(WORKSHEETS).filter(w => w.derived).length, 5);
  assert.equal(fields.length, 414);
  assert.equal(CALCS.length, 13);
  assert.equal(SHARED_FLAGS.length, 3);
  assert.equal(Object.values(CUSTOM_FLAGS).flat().length, 60);
  assert.equal(Object.keys(CUSTOM_LOGIC_SOURCE).length, 26);
});

test('Generated config matches a fresh import of spec/hackathon/source and the derived Bonus 3 spec', () => {
  assert.deepEqual(readdirSync(OUT_DIR).sort(), Object.keys(fresh.files).sort());
  for (const [name, text] of Object.entries(fresh.files)) {
    assert.ok(lf(readFileSync(OUT_DIR + name, 'utf8')) === text, `${name} is out of date: run npm run hk:import`);
  }
});

test('M5-Q1 the Mission 5 draft is imported beside the client’s files and marked, so his own Mission 5 file can replace it', () => {
  const m5 = RECORDS.filter(r => r.mission === 'M5');
  assert.deepEqual(m5.map(r => r.record), ['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-F', 'M5-G', 'M5-H', 'M5-I']);
  assert.ok(m5.every(r => r.approvedDraft === '2026-12-05'));
  assert.ok(RECORDS.filter(r => r.mission !== 'M5').every(r => !r.approvedDraft));
  assert.deepEqual(RULES.filter(r => r.approvedDraft).map(r => r.id).length, 26);
  assert.ok(RULES.filter(r => r.approvedDraft).every(r => r.mission === 'M5' && ['Source', 'Confirmed'].includes(r.status)));
  assert.ok(!RULES.find(r => r.id === 'P12').approvedDraft, 'P12, the client\'s own rule, opens Mission 5');
  assert.ok(COACH_RECORDS.find(r => r.record === 'M5-I').approvedDraft);
  for (const f of ['mission_worksheet_crosswalk_M5.draft.json', 'coach_confirmation_record_M5.draft.json', 'app_rules_M5.draft.json'])
    assert.ok(new RegExp(`"${f.replace(/\./g, '\\.')}": "[0-9a-f]{64}"`).test(fresh.files['spec-hash.js']), f);
  // label_proposed gives a field with no worksheet its words; table_proposed puts B3L3's answers on each Seat Card (M5-Q2).
  const f = (r, n) => fields.find(x => x.record === r && x.name === n);
  assert.equal(f('M5-E', 'test_end_date').label, 'Test ends');
  assert.equal(f('M5-C', 'approve_but_someone_else_answers').table, 'seat_cards');
  assert.equal(f('M5-C', 'card_status').table, 'seat_cards');
  assert.equal(f('M5-E', 'test_length_days').min, 7); // A13
  assert.equal(f('M5-E', 'test_length_days').max, 10);
});

test('Every crosswalk worksheet target resolves', () => {
  assert.deepEqual(fresh.summary.missing, []);
});

test('DEC-1 no record offers "Other step"; DEC-5 stakes is multi-select', () => {
  assert.ok(fields.every(f => !(f.choices || []).includes('Other step')));
  const stakes = fields.find(f => f.record === 'M2-A' && f.name === 'stakes');
  assert.equal(stakes.kind, 'multi_select');
  assert.deepEqual(stakes.choices, ['Time', 'Money', 'Reputation', 'Peace of mind']);
});

test('DEC-3 dropped signatures are not imported; Diamond-only fields are hidden', () => {
  assert.ok(!fields.some(f => f.name === 'locked_signature' || f.name === 'freeze_signature'));
  const hidden = fields.filter(f => f.hidden);
  assert.equal(hidden.length, 7);
  assert.ok(hidden.every(f => f.status === 'DIAMOND_ONLY'));
});

test('Fields carry the worksheet details they target', () => {
  const complaint = fields.find(f => f.record === 'M1-A' && f.name === 'original_complaint');
  assert.equal(complaint.table, 'fires');
  assert.equal(complaint.scan_for_flags, true);
  assert.equal(complaint.skip_verdict, true); // F3 lives in the spec; the engine reads it in Phase 1
  const name = fields.find(f => f.record === 'M1-C' && f.name === 'name_private');
  assert.equal(name.private, true);
  const q = fields.filter(f => f.record === 'M2-G' && /^four_question_test_q\d$/.test(f.name));
  assert.equal(q.length, 4); // the crosswalk's one q1_to_q4 row is four coach checks in Deliverable 4
});
