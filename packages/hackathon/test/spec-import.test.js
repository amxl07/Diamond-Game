// The generated config is the client's spec, imported. These tests fail when the source files change and
// nobody has re-run npm run hk:import, or when the import loses something.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { build, OUT_DIR, SOURCE_DIR, lf, DRAFT_IDS, HK69 } from '../../../scripts/hackathon/import-spec.mjs';
import { RECORDS } from '../src/config/generated/records.js';
import { RULES, FLAG_WORDS, MONEY_FIELDS, PREREQUISITES_M5_M9, MISSION_SUBSTATES } from '../src/config/generated/rules.js';
import { COACH_RECORDS, COACH_RULES } from '../src/config/generated/coach-records.js';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { CALCS } from '../src/config/generated/calcs.js';
import { SHARED_FLAGS, CUSTOM_FLAGS, CUSTOM_LOGIC_SOURCE } from '../src/config/generated/flags.js';

const fresh = build();
const fields = RECORDS.flatMap(r => r.fields.map(f => ({ record: r.record, ...f })));

test('Generated config counts: 77 records (38 for Missions 6 to 9), 167 rules (82 for Missions 1 to 4, the client\'s 81 for Missions 5 to 9, DR1 to DR4 from the Mission 5 draft), 9 coach records, 45 worksheets of which 20 are derived (Bonus 3 to 6)', () => {
  assert.equal(RECORDS.length, 77);
  assert.equal(RECORDS.filter(r => /^M[6-9]$/.test(r.mission)).length, 38);
  assert.equal(RULES.length, 167);
  assert.equal(COACH_RECORDS.length, 9);
  assert.equal(Object.keys(WORKSHEETS).length, 45);
  assert.equal(Object.values(WORKSHEETS).filter(w => w.derived).length, 20);
  assert.equal(fields.length, 865); // with the app's own fields beside his: Mission 6's step-ins (A12), Mission 8's eight (HK-64, HK-78) and Mission 9's eight (L49, L50)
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

test('HK-71 M5-Q1 Mission 5 comes from his field dictionary and coach record; the draft\'s crosswalk and coach record stay as history, and only DR1 to DR4 come from the draft', () => {
  const m5 = RECORDS.filter(r => r.mission === 'M5');
  assert.deepEqual(m5.map(r => [r.record, r.source]), [...['M5-A', 'M5-B', 'M5-C', 'M5-D', 'M5-E', 'M5-F', 'M5-G', 'M5-H'].map(id => [id, 'dictionary']), ['M5-I', 'coach']]);
  assert.ok(RECORDS.every(r => !r.approvedDraft) && COACH_RECORDS.every(r => !r.approvedDraft));
  assert.deepEqual(RULES.filter(r => r.approvedDraft).map(r => [r.id, r.draftId]), [['DR1', 'P17'], ['DR2', 'L24'], ['DR3', 'L25'], ['DR4', 'A14']]);
  assert.ok(RULES.filter(r => r.approvedDraft).every(r => r.mission === 'M5' && ['Source', 'Confirmed'].includes(r.status)));
  assert.ok(!RULES.find(r => r.id === 'P12').approvedDraft, 'P12, the client\'s own rule, opens Mission 5');
  const hash = fresh.files['spec-hash.js'], hashed = f => new RegExp(`"${f.replace(/\./g, '\\.')}": "[0-9a-f]{64}"`).test(hash);
  for (const f of ['mission_records_field_dictionary_M5-M9.json', 'coach_confirmation_records_M5-M9.json', 'M5/crosswalk_M5.json', 'app_rules_M5.draft.json']) assert.ok(hashed(f), f);
  for (const f of ['mission_worksheet_crosswalk_M5.draft.json', 'coach_confirmation_record_M5.draft.json']) {
    assert.ok(!hashed(f), `${f} is no longer read`);
    assert.ok(existsSync(SOURCE_DIR + '../drafts/M5/' + f), `${f} stays as history`);
  }
  // His fields take the worksheets' words and checks through Mission 5's crosswalk; the app's own fields beside his carry
  // the rule that needs them (HK-75); his private-name field is private (V14).
  const f = (r, n) => fields.find(x => x.record === r && x.name === n);
  assert.deepEqual(f('M5-C', 'escalates_to_seat').targets, ['B3_D2V4:seat_cards.escalates_to']);
  assert.ok(f('M5-C', 'escalates_to_seat').flags.includes('custom:oneseat'), 'the worksheet\'s flag on his field');
  assert.deepEqual([f('M5-E', 'test_end_date').label, f('M5-E', 'test_end_date').status, f('M5-E', 'test_end_date').decision_ref], ['Test ends', 'APP', 'S12']);
  assert.deepEqual([f('M5-F', 'entry_timestamp').table, f('M5-F', 'entry_timestamp').decision_ref], ['override_log', 'L24']);
  assert.equal(f('M5-C', 'status').table, 'seat_cards');
  assert.deepEqual(f('M5-C', 'limit_forms').choices, ['Amount', 'Category', 'Count or frequency', 'Condition']);
  assert.equal(f('M5-C', 'limit_forms').kind, 'multi_select');
  assert.deepEqual([f('M5-D', 'name_private').private, f('M5-D', 'name_private').table], [true, 'holders']);
  assert.equal(f('M5-E', 'test_length_days').min, 7); // S12
  assert.equal(f('M5-E', 'test_length_days').max, 10);
  assert.deepEqual(f('M5-E', 'announced_date').when, { field: 'announced_out_loud', is: 'yes' });
  assert.ok(f('M5-H', 'seat_result').read_only && f('M5-H', 'day1_override_baseline').read_only);
  for (const gone of ['any_override', 'most_common_reason', 'adjusted_change']) assert.ok(!f('M5-H', gone), `M5-H.${gone}`);
  // Every field of every Mission 5 record has words (HK-35); Missions 6 to 9 get theirs in each mission's session.
  assert.deepEqual(m5.flatMap(r => r.fields.filter(x => !x.label).map(x => `${r.record}.${x.name}`)), []);
});

test('HK-69 what his answers of 12 December took out is dropped at import from one list that cites the decision, and the report lists it', () => {
  assert.equal(HK69.decision, 'HK-69');
  assert.ok(!RECORDS.some(r => r.record === 'M6-B'), 'the sealed figure\'s record');
  const m7f = RECORDS.find(r => r.record === 'M7-F');
  assert.ok(!m7f.fields.some(f => f.name === 'unsealed_timestamp'));
  const npr = m7f.fields.find(f => f.name === 'expected_npr');
  assert.ok(!npr.read_only, 'typed by the owner from paper');
  const coach = id => COACH_RECORDS.find(r => r.record === id);
  for (const ref of HK69.checks) {
    const [id, name] = ref.split('.');
    assert.ok(!coach(id).checks.some(c => c.name === name) && !coach(id).fields.some(f => f.name === name), ref);
  }
  assert.deepEqual(COACH_RULES.map(r => r.id), ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9', 'K10', 'K11', 'K13', 'K15', 'K16']);
  for (const r of COACH_RECORDS.filter(x => /^M[6-9]$/.test(x.mission))) assert.ok(!r.reviews.some(v => /^SCORECARD/.test(v)), r.record); // Checkpoint 1 stays (M3-H)
  const notes = COACH_RECORDS.flatMap(r => r.notes || []).join(' ');
  for (const n of Object.values(HK69.notes).flat()) assert.ok(!notes.includes(n), n);
  assert.match(notes, /\S/, 'the rest of his notes stay');
  assert.deepEqual(fresh.summary.hk69.length, 14);
});

test('HK-62 K15 his coach records for Missions 5 to 9: every evidence field is imported, and an inactive check is kept but marked', () => {
  const names = new Set(RECORDS.flatMap(r => r.fields.map(f => `${r.record}.${f.name}`)));
  for (const c of COACH_RECORDS.filter(r => /^M[5-9]$/.test(r.mission)))
    for (const ch of c.checks) for (const e of ch.evidence || []) if (!e.startsWith('SCORECARD.')) assert.ok(names.has(e), `${c.record}.${ch.name}: ${e}`);
  assert.deepEqual(COACH_RECORDS.filter(r => /^M[5-9]$/.test(r.mission)).map(r => r.record), ['M5-I', 'M6-J', 'M7-J', 'M8-H', 'M9-N']);
  assert.equal(COACH_RECORDS.find(r => r.record === 'M5-I').checks.length, 10);
  const award = COACH_RECORDS.find(r => r.record === 'M9-N').checks.find(c => c.name === 'award_check_reviewed');
  assert.equal(award.active, false);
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
  // His other tables, as data for later phases.
  assert.deepEqual([FLAG_WORDS.length, MONEY_FIELDS.length, PREREQUISITES_M5_M9.length, MISSION_SUBSTATES.length], [28, 7, 5, 5]);
  assert.match(fresh.files['spec-hash.js'], /"app_rules_M5-M9\.json": "[0-9a-f]{64}"/);
});

test('Every crosswalk worksheet target and every coach evidence field resolves', () => {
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
