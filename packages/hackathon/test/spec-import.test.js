// The generated config is the client's spec, imported. These tests fail when the source files change and
// nobody has re-run npm run hk:import, or when the import loses something.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build, OUT_DIR, SOURCE_DIR, lf, DRAFT_IDS } from '../../../scripts/hackathon/import-spec.mjs';
import { RECORDS } from '../src/config/generated/records.js';
import { RULES, FLAG_WORDS, MONEY_FIELDS, PREREQUISITES_M5_M9, MISSION_SUBSTATES } from '../src/config/generated/rules.js';
import { COACH_RECORDS } from '../src/config/generated/coach-records.js';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { CALCS } from '../src/config/generated/calcs.js';
import { SHARED_FLAGS, CUSTOM_FLAGS, CUSTOM_LOGIC_SOURCE } from '../src/config/generated/flags.js';

const fresh = build();
const fields = RECORDS.flatMap(r => r.fields.map(f => ({ record: r.record, ...f })));

test('Generated config counts: 39 records, 167 rules (82 for Missions 1 to 4, the client\'s 81 for Missions 5 to 9, DR1 to DR4 from the Mission 5 draft), 5 coach records, 45 worksheets of which 20 are derived (Bonus 3 to 6)', () => {
  assert.equal(RECORDS.length, 39);
  assert.equal(RULES.length, 167);
  assert.equal(COACH_RECORDS.length, 5);
  assert.equal(Object.keys(WORKSHEETS).length, 45);
  assert.equal(Object.values(WORKSHEETS).filter(w => w.derived).length, 20);
  assert.equal(fields.length, 414);
  assert.equal(CALCS.length, 29);
  assert.equal(SHARED_FLAGS.length, 3);
  assert.equal(Object.values(CUSTOM_FLAGS).flat().length, 110);
  assert.equal(Object.keys(CUSTOM_LOGIC_SOURCE).length, 41);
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
  assert.deepEqual(RULES.filter(r => r.approvedDraft).map(r => [r.id, r.draftId]), [['DR1', 'P17'], ['DR2', 'L24'], ['DR3', 'L25'], ['DR4', 'A14']]);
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
  assert.equal(f('M5-E', 'test_length_days').min, 7); // S12
  assert.equal(f('M5-E', 'test_length_days').max, 10);
});

test('HK-58 the client\'s rules for Missions 5 to 9 rank above the Mission 5 draft, and no rule ID means two things', () => {
  const his = JSON.parse(readFileSync(SOURCE_DIR + 'app_rules_M5-M9.json', 'utf8'));
  assert.equal(his.rules.length, 81);
  for (const r of his.rules) assert.deepEqual(RULES.find(x => x.id === r.id)?.rule, r.rule, r.id);
  assert.ok(RULES.filter(r => his.rules.some(h => h.id === r.id)).every(r => !r.approvedDraft), 'his text, never the draft\'s');
  assert.equal(new Set(RULES.map(r => r.id)).size, RULES.length);
  // Every draft rule is mapped: to his rule with the same meaning, or to DR1 and on (MISSION-5-READINESS.md).
  const draft = JSON.parse(readFileSync(SOURCE_DIR + '../drafts/M5/app_rules_M5.draft.json', 'utf8'));
  assert.deepEqual(Object.keys(DRAFT_IDS).sort(), draft.rules.map(r => r.id).sort());
  for (const to of Object.values(DRAFT_IDS)) assert.ok(RULES.some(r => r.id === to), to);
  // The draft's notes and hints carry his IDs.
  const note = (r, n) => fields.find(x => x.record === r && x.name === n).note;
  assert.match(note('M5-E', 'test_length_days'), /\(S12\)/);
  assert.match(note('M5-H', 'any_override'), /\(DR2\)/);
  assert.match(COACH_RECORDS.find(r => r.record === 'M5-I').checks.find(c => c.name === 'status_matches_log').app_hint, /\(A10\)/);
  // His other tables, as data for later phases.
  assert.deepEqual([FLAG_WORDS.length, MONEY_FIELDS.length, PREREQUISITES_M5_M9.length, MISSION_SUBSTATES.length], [28, 7, 5, 5]);
  assert.match(fresh.files['spec-hash.js'], /"app_rules_M5-M9\.json": "[0-9a-f]{64}"/);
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
