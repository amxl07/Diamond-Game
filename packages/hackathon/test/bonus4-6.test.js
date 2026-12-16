// Bonus 4, 5 and 6 in the worksheet engine, from the derived spec (Phase 8a). The P14 loops in blocking.test.js and the
// flag loops in flags.test.js cover these fifteen as well; this file holds each worksheet's own rules, calculations,
// flags and hints. The expected results were checked against the worksheets' own code, run in Chrome on the same
// values (151 runs over every branch, every output the same). No Mission 6 to 9 records here: they come with 10a to 10d.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { SPEC_HASH } from '../src/config/generated/spec-hash.js';
import { check } from '../src/engine/blocking.js';
import { calculate } from '../src/engine/calcs.js';
import { scan } from '../src/engine/flags.js';
import { CUSTOM } from '../src/engine/flags-custom/index.js';
import { fixture, B46, B3, M14 } from './fixtures.js';

const TODAY = '2026-12-15';
const run = (id, v) => check(WORKSHEETS[id], v, { today: TODAY });
const edit = (id, f) => { const v = fixture(id); f(v); return v; };
const calc = (id, v) => calculate(WORKSHEETS[id], v, { today: TODAY });
const says = (r, text) => assert.ok(r.missing.some(m => m.message === text), `expected "${text}"\n${JSON.stringify(r.missing, null, 1)}`);
const SHARED = ['verdict_word', 'money_figure', 'private_name'];
const hints = (id, v) => scan(WORKSHEETS[id], v).filter(f => !f.key.startsWith('custom:') && !SHARED.includes(f.key));
const hint = (id, v, text) => assert.ok(hints(id, v).some(h => h.message.includes(text)), `expected a hint "${text}"\n${JSON.stringify(hints(id, v), null, 1)}`);
const col = (rows, k) => rows.map(r => r[k]);

/* ---------------- import ---------------- */

test('Bonus 4 to 6 worksheets import from the derived spec, marked derived, with its hash', () => {
  for (const id of B46) assert.equal(WORKSHEETS[id].derived, true, id);
  for (const id of [...M14, ...B3]) assert.ok(WORKSHEETS[id], id); // Bonus 1 to 3 are still there
  const file = readFileSync(new URL('../../../spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(SPEC_HASH['bonus4_6_worksheet_spec.derived.json'], createHash('sha256').update(file).digest('hex'));
});

test('HK-61 B4_D3V1, B5_D3V2 and B6_D3V3 are keyed by spec_id and stay apart from the flagship D3V1 to D3V3, though they export as them', () => {
  for (const [id, flag] of [['B4_D3V1', 'D3V1'], ['B5_D3V2', 'D3V2'], ['B6_D3V3', 'D3V3']]) {
    assert.equal(WORKSHEETS[id].export_worksheet_id, flag);
    assert.ok(WORKSHEETS[flag], flag + ' is still the flagship');
    assert.equal(WORKSHEETS[flag].derived, undefined);
    assert.notEqual(WORKSHEETS[flag].level, WORKSHEETS[id].level);
  }
  assert.ok(WORKSHEETS.B5_D3V2.fields.some(f => f.name === 'loops'));
});

test('Guidance blocks are text, never fields, and say where they sit; illustrative cases are labelled', () => {
  for (const id of B46) {
    const w = WORKSHEETS[id], names = new Set(w.fields.map(f => f.name));
    assert.ok(w.info_blocks?.length, id + ' has guidance');
    for (const b of w.info_blocks) {
      assert.ok(b.text && b.label && b.section, `${id}: ${b.label}`);
      assert.ok(!names.has(b.label) && !w.fields.some(f => f.label === b.label && f.rule_text === b.text), `${id}: guidance is not a field`);
      if (b.after) assert.equal(w.fields.find(f => f.name === b.after)?.section, b.section, `${id}: "${b.label}" sits after a field of its own section`);
      if (/Richard|Rajesh|Ganesh/.test(b.label)) assert.match(b.label, /illustrat/i, `${id}: ${b.label}`); // U7
    }
  }
  assert.equal(WORKSHEETS.B4L1.info_blocks[0].label, 'Before you look at any evidence');
});

test('Row IDs and calculated columns are filled by the worksheet, and a row holding only them is empty', () => {
  const aux = (id, table) => Object.fromEntries(WORKSHEETS[id].fields.find(f => f.name === table).columns.filter(c => c.aux_id_column).map(c => [c.name, c.auto_fill]));
  assert.deepEqual(aux('B4L1', 'candidates'), { candidate_no: 'F{n}, in row order' });
  assert.deepEqual(aux('B4L3', 'hidden_costs'), { cost_id: 'H{n}, in row order' });
  assert.deepEqual(aux('B4L3', 'energy_audit'), { activity_no: 'A{n}, in row order', total: 'calculated (audit)', fatigue_alert: 'calculated (audit)', rf_count: 'calculated (audit)' });
  assert.deepEqual(aux('B5L3', 'deviation_log'), { deviation_id: 'DV{n}, in row order', within_agreed_time: 'calculated (log)', closed: 'calculated (log)' });
  assert.match(aux('B6L5', 'results').kind, /^Performance, Health, Learning/);
  const v = fixture('B5L3');
  v.deviation_log.push({ deviation_id: 'DV4', within_agreed_time: 'Yes', closed: 'Yes' });
  assert.equal(calc('B5L3', v).deviations_logged, '3');
});

/* ---------------- flags and hints ---------------- */

// Each custom flag's own example. A flag that reads another answer gets the values too (B6L2 q4, B6_D3V3's three numbers).
const TRIGGERS = {
  B4L1: { broad: 'Everything we sell this year', pct: 'I expect 12% because of rework' },
  B4_D3V1: { dateguess: 'About 12/11/2026' },
  B4L3: { datefact: 'last week', solution: 'They need training', seat: 'Me, at the desk', seatrole: 'I had it' },
  B4L4: { cause: 'It was late because the van broke', parked: 'Fix the carton size with a new system' },
  B5L1: { act: 'He chases the dates', vague: 'Dispatched promptly if it feels urgent' },
  B5_D3V2: { vague: 'Fix it promptly', oneseat: 'Sales and dispatch', evidence: 'From memory', when: 'Soon' },
  B5L3: { datefact: 'yesterday', fact: 'Late because the customer was angry', steps: 'Sorted it out', evidence: 'I am sure it was done' },
  B5L4: { datefact: 'last week', counted: 'Mostly fine because of the team', reason: 'Late due to rain', summ: 'All closed because of the team' },
  B5L5: { datefact: 'last week', fact: 'Late because of chaos', oneseat: 'Sales or dispatch', category: 'A very long category name that goes on and on about dispatch dates', counted: 'Often', statement: 'I am too involved', improvement: 'I already started it because I had to' },
  B6L2: { init: 'Improve delivery and reduce costs', drv: 'Price and volume', src: 'A video someone sent me', ev: 'I think so', q4: ['No', { q4_emotional_push: 'No' }] },
  B6_D3V3: { change: 'Improve the dispatch rate', onedriver: 'Price and volume', source: 'From memory', feeling: 'If it feels wrong for 2 weeks', dup_perf: ['Overtime hours', { health_name: 'overtime hours' }],
    dup_health: ['Overtime hours', { perf_name: 'Overtime hours' }], dup_learn: ['Overtime hours', { perf_name: 'Overtime Hours!' }], oneseat: 'Sales or dispatch' },
  B6L4: { datefact: 'last week', fact: 'It changed because the team was struggling', saw: 'It went really well', sfact: 'Rework due to careless packing' },
  B6L5: { ev: 'I think it worked', later: 'On day 180', unexp: 'That explains the miss', nextgate: 'Start the next one now' },
};

test('F12 every Bonus 4 to 6 custom flag fires on its own example, in the client\'s words', () => {
  for (const id of B46) {
    // The client's words: the worksheet's flag messages, and its instructions (B4L4's "Park it." for his parked-fix flag, F12).
    const spec = [...WORKSHEETS[id].custom_flags.flatMap(f => f.messages), ...WORKSHEETS[id].instructions.split('\n')].sort((a, b) => b.length - a.length);
    for (const [key, fn] of Object.entries(CUSTOM[id].flags)) {
      const [text, values] = [].concat(TRIGGERS[id]?.[key] ?? []);
      assert.ok(text, `${id} ${key} needs an example`);
      let out = fn(text, values || {});
      assert.ok(out, `${id} ${key} should flag "${text}"`);
      for (const m of spec) out = out.split(m).join('');
      // What remains is only what the code adds to the client's sentences: the word it found, or a line number.
      assert.ok(out.replace(/\bLine \d+\b/g, '').replace(/[“”.,:]/g, ' ').trim().split(/\s+/).filter(Boolean).length <= 2, `${id} ${key}: words not in the spec: "${out}"`);
    }
  }
});

test('F12 the complete Bonus 4 to 6 fixtures raise no flag or hint, and hints never block', () => {
  for (const id of B46) {
    const found = scan(WORKSHEETS[id], fixture(id)).filter(f => !(id === 'B5L1' && f.key === 'leave_alone')); // B5L1 marks the activities that move nothing
    assert.deepEqual(found, [], id);
  }
  // Hints warn only: each of these raises one, and still passes.
  for (const [id, f] of [['B6_D3V3', v => { v.baseline_status = 'Reported, not yet verified'; }], ['B4_D3V1', v => { v.recorded_early = 'No'; }],
    ['B5L4', v => { v.l3_deviations_total = 4; }], ['B4L5', v => { v.trusted_person_type = 'Other (not staff, not a coach)'; }]]) {
    const v = edit(id, f);
    assert.ok(hints(id, v).length, id);
    assert.equal(run(id, v).ok, true, id);
  }
});

/* ---------------- B4L1 ---------------- */

test('P14 B4L1 exactly one flow kept, and every cut one says why', () => {
  says(run('B4L1', edit('B4L1', v => { v.candidates[1].kept = 'Yes'; })), 'Keep exactly one. You have kept 2.');
  says(run('B4L1', edit('B4L1', v => { v.candidates[2].why_cut = ''; })), 'Candidate 3: you cut it. Say why in one line.');
  hint('B4L1', edit('B4L1', v => { v.candidates[0].test_stable = 'No'; }), 'This flow fails a test, and a flow that fails a test should not proceed.');
});

test('B4L1 paper_date: today\'s date while the expected figure is on paper, never typed', () => {
  assert.equal(calc('B4L1', fixture('B4L1')).expected_written_date, TODAY);
  assert.equal(calc('B4L1', edit('B4L1', v => { v.expected_on_paper = false; v.expected_written_date = '2026-01-01'; })).expected_written_date, null);
});

/* ---------------- B4_D3V1 ---------------- */

test('B4_D3V1 revgap: recorded versus earned, in whole days, or "Cannot compute" without the papers', () => {
  const r = (f = () => {}) => calc('B4_D3V1', edit('B4_D3V1', f));
  assert.deepEqual(r(), { recorded_before_earned: 'Yes', gap_days: '17' }); // paid 20/11, in the books 3/11
  assert.deepEqual(r(v => { v.chosen_moment = 'The order comes in'; }), { recorded_before_earned: 'No', gap_days: '-2' });
  assert.deepEqual(r(v => { v.chosen_moment = 'The invoice goes out'; }), { recorded_before_earned: 'No', gap_days: '0' });
  assert.deepEqual(r(v => { v.payment_date = '20 November 2026'; v.books_date = '2026-11-3'; }), { recorded_before_earned: 'Yes', gap_days: '17' });
  for (const f of [v => { v.payment_date = 'not proven'; }, v => { v.proofs[2].date_proven = 'No'; }, v => { v.proofs[4].date_proven = 'No'; }, v => { v.payment_date = '31/02/2026'; }])
    assert.deepEqual(r(f), { recorded_before_earned: 'Cannot compute', gap_days: null });
  assert.deepEqual(r(v => { v.chosen_moment = ''; }), { recorded_before_earned: null, gap_days: null });
});

test('P14 B4_D3V1 real dates or "not proven", a document named where one backs a date, and where an early record shows', () => {
  says(run('B4_D3V1', edit('B4_D3V1', v => { v.order_date = 'last week'; })), 'Enter a real date, or write “not proven”.');
  assert.equal(run('B4_D3V1', edit('B4_D3V1', v => { v.order_date = 'Not proven'; v.proofs[0].date_proven = 'No'; })).ok, true);
  says(run('B4_D3V1', edit('B4_D3V1', v => { v.recorded_note = ''; })), 'Say where, in facts.');
  says(run('B4_D3V1', edit('B4_D3V1', v => { v.proofs[1].proof_reference = ''; })), 'Invoice goes out: a document backs the date, so give the kind of document and its number.');
  hint('B4_D3V1', edit('B4_D3V1', v => { v.proofs[0].date_proven = 'No'; }), 'A date with no document counts as not proven.');
  hint('B4_D3V1', edit('B4_D3V1', v => { v.recorded_early = 'No'; }), 'Your calculation shows revenue recorded before it was earned. Check your answer.');
});

/* ---------------- B4L3 ---------------- */

test('B4L3 hidden: counts, hours and rupees (estimates apart), and what shows up nowhere; rupees in whole paise (HK-74)', () => {
  const s = calc('B4L3', fixture('B4L3'));
  assert.deepEqual([s.hidden_cost_count, s.hidden_hours_total, s.hidden_hours_estimate, s.hidden_rupees_total, s.hidden_rupees_estimate, s.hidden_not_in_accounts],
    ['5', '5', '0', '3607.5', '1200.5', '3']);
  const dec = calc('B4L3', edit('B4L3', v => { v.hidden_costs[0].rupees = 0.1; v.hidden_costs[2].rupees = 0.2; v.hidden_costs[4].rupees = 0.05; }));
  assert.deepEqual([dec.hidden_rupees_total, dec.hidden_rupees_estimate], ['0.35', '0.1'], '0.1 + 0.2 + 0.05 in paise, never 0.35000000000000003');
  assert.equal(calc('B4L3', edit('B4L3', v => { v.hidden_costs[1].is_estimate = 'Yes'; v.hidden_costs[1].hours = 1.25; v.hidden_costs[3].is_estimate = 'Yes'; v.hidden_costs[3].hours = 0.333; })).hidden_hours_estimate, '1.58');
  assert.equal(calc('B4L3', edit('B4L3', v => v.hidden_costs.pop())).hidden_cost_count, null, 'five costs at least');
  const bad = run('B4L3', edit('B4L3', v => { v.hidden_costs[0].rupees = 10.005; }));
  assert.ok(bad.missing.some(m => m.rule === 'HK-74'));
  assert.equal(calc('B4L3', edit('B4L3', v => { v.hidden_costs[0].rupees = 10.005; })).hidden_rupees_total, null);
});

test('B4L3 audit: each activity\'s total, a Fatigue Alert at 9 or more, and the Red Flags counted', () => {
  const a = calc('B4L3', edit('B4L3', v => Object.assign(v.energy_audit[0], { mental: '5', operational: '4', emotional: '3', rf_needs_me: 'Yes', rf_complex: 'No', rf_complaints: 'Yes', rf_drained: 'No', question_beside_score: 'Why must I chase it?' })));
  assert.equal(a.audit_alert_count, '1');
  assert.deepEqual([col(a.energy_audit, 'total'), col(a.energy_audit, 'fatigue_alert'), col(a.energy_audit, 'rf_count')], [['12', '6', '5'], ['Yes', 'No', 'No'], ['2', null, null]]);
  assert.equal(calc('B4L3', edit('B4L3', v => { v.energy_audit[2].emotional = ''; })).audit_alert_count, null);
});

test('P14 B4L3 real dates, a figure for every cost, nothing negative, and an alert answered with its question', () => {
  says(run('B4L3', edit('B4L3', v => { v.hidden_costs[2].cost_date = 'last week'; })), 'Hidden cost 3: write a real date, as day/month/year.');
  says(run('B4L3', edit('B4L3', v => { v.hidden_costs[1].hours = ''; })), 'Give hours, rupees, or both for every hidden cost.');
  says(run('B4L3', edit('B4L3', v => { v.hidden_costs[0].rupees = -5; })), 'Hours and rupees cannot be negative.');
  says(run('B4L3', edit('B4L3', v => Object.assign(v.energy_audit[1], { mental: '5', operational: '5', emotional: '5', rf_needs_me: 'Yes' }))), 'Activity 2 scores 9 or above. Answer all four Red Flag questions.');
  says(run('B4L3', edit('B4L3', v => Object.assign(v.energy_audit[2], { mental: '3', operational: '3', emotional: '3', rf_needs_me: 'No', rf_complex: 'No', rf_complaints: 'No', rf_drained: 'No' }))), 'Activity 3 scores 9 or above. Write the question beside the score.');
  says(run('B4L3', edit('B4L3', v => { v.commercial_decisions[0].decision_date = 'yesterday'; })), 'Decision 1: write a real date, as day/month/year.');
  hint('B4L3', edit('B4L3', v => Object.assign(v.energy_audit[2], { mental: '3', operational: '3', emotional: '3', rf_needs_me: 'No', rf_complex: 'No', rf_complaints: 'No', rf_drained: 'No' })), 'All four Red Flag answers are No.');
  hint('B4L3', edit('B4L3', v => { v.hidden_costs[1].evidence_ref = ''; }), 'A figure with no document behind it is an estimate.');
});

/* ---------------- B4L4 ---------------- */

test('B4L4 leaks: a pattern is in two instances or more; its impact score and frequency rank (ties share it); incidents are not ranked', () => {
  const f = calc('B4L4', fixture('B4L4'));
  assert.deepEqual([f.leak_pattern_count, f.leak_incident_count, col(f.leaks, 'incident_or_pattern'), col(f.leaks, 'impact_score'), col(f.leaks, 'frequency_rank')],
    ['1', '1', ['Pattern', 'Incident (not ranked)'], ['3', null], ['1', null]]);
  const t = calc('B4L4', edit('B4L4', v => v.leaks.push(
    { pattern_text: 'Quotes resent', leak_count: 4, leak_dates: '1/11, 2/11, 3/11, 4/11', instances_affected: 2, feeling_check: 'Yes', ...Object.fromEntries(['it_profit_unpredictable', 'it_repeated_delays', 'it_planning_confidence', 'it_keeps_affecting_customers', 'it_triggers_decisions'].map(k => [k, 'No'])) },
    { pattern_text: 'Rush fee waived', leak_count: 6, leak_dates: '1/11', instances_affected: 4, feeling_check: 'Yes', ...Object.fromEntries(['it_profit_unpredictable', 'it_repeated_delays', 'it_planning_confidence', 'it_keeps_affecting_customers', 'it_triggers_decisions'].map(k => [k, 'Yes'])) })));
  assert.deepEqual([t.leak_pattern_count, col(t.leaks, 'impact_score'), col(t.leaks, 'frequency_rank')], ['3', ['3', null, '0', '5'], ['2', null, '2', '1']]);
  for (const g of [v => { v.instances_looked_at = ''; }, v => { v.leaks[0].instances_affected = 6; }, v => { v.leaks[0].it_triggers_decisions = ''; }])
    assert.equal(calc('B4L4', edit('B4L4', g)).leak_pattern_count, null);
});

test('P14 B4L4 counts against the instances looked across, facts not causes, and each pattern ranked by threat with no ties', () => {
  says(run('B4L4', edit('B4L4', v => { v.leaks[0].instances_affected = 6; })), 'Leak 1: it cannot appear in more instances (6) than the 5 you looked across.');
  says(run('B4L4', edit('B4L4', v => { v.leaks[0].leak_count = 2; })), 'Leak 1: the count (2) cannot be lower than the number of instances (3).');
  says(run('B4L4', edit('B4L4', v => { v.distortions[0].count_in_set = 9; })), 'Distortion 1: it cannot appear in more instances than the 5 you looked across.');
  says(run('B4L4', edit('B4L4', v => { v.distortions[1].facts_not_causes = 'No'; })), 'Distortion 2: rewrite it as what happened, not why, then answer Yes.');
  says(run('B4L4', edit('B4L4', v => { v.leaks[1].threat_rank = 1; })), 'Leak 2 is an incident. Incidents are listed but not ranked: clear its threat rank.');
  says(run('B4L4', edit('B4L4', v => { v.leaks[0].threat_rank = 2; })), 'Leak 1: rank each pattern from 1 to 1 by threat to stability.');
  says(run('B4L4', edit('B4L4', v => { v.leaks[0].it_triggers_decisions = ''; })), 'Leak 1 is a pattern. Answer all five Impact Trace questions.');
  hint('B4L4', edit('B4L4', v => { v.leaks[0].leak_dates = '03/11, 08/11'; }), 'You listed 2 dates but gave a count of 4.');
});

/* ---------------- B4L5 ---------------- */

test('L31 HK-74 B4L5 npr: (revenue - direct - hidden) / revenue x 100, one decimal, half up as the worksheet, may be negative, in whole paise', () => {
  const npr = f => { const c = calc('B4L5', edit('B4L5', f)); return [c.total_revenue_earned, c.total_direct_costs, c.net_kept, c.npr_percent, c.estimate_share_percent]; };
  assert.deepEqual(npr(() => {}), ['100000', '75000', '20000', '20.0', '1.3'], 'estimates 1000 of 80000 costs: 1.25, half up');
  assert.deepEqual(npr(v => { v.instances[0].direct_cost = 30000; v.instances[1].direct_cost = 30000; }), ['100000', '105000', '-10000', '-10.0', '0.9']);
  assert.deepEqual(npr(v => { v.instances.forEach(r => { r.revenue_earned = 400; r.direct_cost = 0; }); v.hidden_costs_priced_total = 1998; v.hidden_costs_estimate_part = 0.5; }),
    ['2000', '0', '2', '0.1', '0.0'], '0.1 exactly; estimates 0.5 of 1998: 0.025 percent, 0.0');
  assert.deepEqual(npr(v => { v.instances.forEach(r => { r.revenue_earned = 2000; r.direct_cost = 2000; }); v.hidden_costs_priced_total = 1; v.hidden_costs_estimate_part = 1; }),
    ['10000', '10000', '-1', '0.0', '0.0'], '-0.01 percent reads 0.0, never -0.0');
  assert.deepEqual(npr(v => { v.instances[0].revenue_earned = 1234.56; v.instances[0].direct_cost = 1000.01; v.hidden_costs_priced_total = 0.99; v.hidden_costs_estimate_part = 0.33; }),
    ['81234.56', '61000.01', '20233.56', '24.9', '0.0']);
  const ex = calc('B4L5', edit('B4L5', v => { Object.assign(v.instances[2], { chosen_moment_proven: 'No', exclusion_reason: 'Earned moment not proven' }); Object.assign(v.instances[4], { chosen_moment_proven: 'No', exclusion_reason: 'Other' }); }));
  assert.deepEqual([ex.included_instances, ex.npr_percent, ex.excluded_note, col(ex.instances, 'included')],
    ['3', '16.7', 'Left outside for now: Order 4712 (earned moment not proven); Order 4714 (other)', ['Yes', 'Yes', 'No: excluded for now', 'Yes', 'No: excluded for now']]);
  assert.equal(calc('B4L5', edit('B4L5', v => { v.instances[0].revenue_earned = 100.005; })).npr_percent, null, 'not money: more than two decimals (HK-74)');
});

test('B4L5 gap, stack and freeze: the three figures, the evidence stack, and the freeze date once everything stands', () => {
  const g = f => { const c = calc('B4L5', edit('B4L5', f)); return [c.verified_npr, c.gap_reported_verified, c.gap_expected_verified]; };
  assert.deepEqual(g(() => {}), ['20.0', '-2.0', '-5.0']);
  assert.deepEqual(g(v => { v.instances[0].revenue_earned = 1234.56; v.instances[0].direct_cost = 1000.01; v.hidden_costs_priced_total = 0.99; v.hidden_costs_estimate_part = 0.33; v.reported_npr = 12.35; v.expected_npr = -3.05; }),
    ['24.9', '-12.5', '-27.9'], 'exact decimals: 12.35 - 24.9 is -12.55, half up');
  assert.deepEqual(g(v => { v.reported_npr = ''; }), [null, null, null]);
  assert.equal(calc('B4L5', fixture('B4L5')).stack_all_pass, 'Yes');
  assert.equal(calc('B4L5', edit('B4L5', v => { v.stack_review[2].dated = 'No'; })).stack_all_pass, 'No');
  assert.equal(calc('B4L5', edit('B4L5', v => { v.stack_review[5].consistent_with_others = ''; })).stack_all_pass, null);
  assert.equal(calc('B4L5', fixture('B4L5')).freeze_timestamp, TODAY);
  for (const f of [v => { v.freeze_declaration = false; }, v => { v.stack_review[2].dated = 'No'; }, v => { v.arithmetic_checked = false; }, v => { v.instances.splice(3); }])
    assert.equal(calc('B4L5', edit('B4L5', f)).freeze_timestamp, null);
  assert.equal(calc('B4L5', edit('B4L5', v => { v.instances.splice(3); v.set_size_reason = 'Only three were completed in the window.'; })).freeze_timestamp, TODAY);
});

test('P14 B4L5 completed instances, papers for each, the stack explained, the freeze, and correction notes only after it', () => {
  says(run('B4L5', edit('B4L5', v => { v.instances[1].completed = 'No'; })), 'Instance 2: only completed instances (payment received) belong in the set. Remove it, or wait until payment is received.');
  says(run('B4L5', edit('B4L5', v => { v.instances[2].chosen_moment_proven = 'No'; })), 'Instance 3: the date of your chosen moment is not proven, so it is excluded for now. Say why.');
  says(run('B4L5', edit('B4L5', v => { v.instances[3].cost_evidence_refs = ''; })), 'Instance 4: give the cost papers, and say whether you found every cost.');
  says(run('B4L5', edit('B4L5', v => { v.hidden_costs_estimate_part = 6000; })), 'The estimate part cannot be more than the hidden costs in total.');
  says(run('B4L5', edit('B4L5', v => v.instances.splice(3))), 'Required if you list fewer than five instances.');
  says(run('B4L5', edit('B4L5', v => { v.stack_review[2].dated = 'No'; })), 'Commercial Decision Record (Lesson 3): say what is wrong.');
  says(run('B4L5', edit('B4L5', v => { v.stack_review[2].dated = 'No'; v.stack_review[2].issue_note = 'Two entries have no date.'; })), 'Your evidence stack does not pass. Fix the weak record first. A freeze on a weak stack means nothing.');
  says(run('B4L5', edit('B4L5', v => { v.any_correction = 'No'; })), 'You answered No, but there are correction notes. Change the answer or clear the notes.');
  assert.equal(run('B4L5', edit('B4L5', v => { v.any_correction = 'No'; v.corrections = []; })).ok, true, 'No to a correction: no notes needed');
  hint('B4L5', edit('B4L5', v => { v.freeze_declaration = false; }), 'A correction note is for after the freeze. Before it, fix the evidence itself.');
  hint('B4L5', edit('B4L5', v => { v.hidden_costs_priced_total = 0; v.hidden_costs_estimate_part = 0; }), 'Hidden costs are 0: check that you did not leave them out.');
});

/* ---------------- B5L1 ---------------- */

test('B5L1 loops: an activity earns a loop when it moves one of the four things; kept, cut and chosen counted', () => {
  const f = calc('B5L1', fixture('B5L1'));
  assert.deepEqual([f.kept_count, f.cut_count, f.chosen_count, col(f.activities, 'earns_loop').slice(3, 7)], ['5', '5', '3', ['Earns a loop', 'Earns a loop', 'Leave it alone', 'Leave it alone']]);
  assert.equal(calc('B5L1', edit('B5L1', v => { v.activities[7].repeats = ''; })).kept_count, null);
});

test('P14 B5L1 exactly three, each moving one of the four things, each with what going wrong looks like', () => {
  says(run('B5L1', edit('B5L1', v => Object.assign(v.activities[3], { selected: 'Yes', going_wrong: 'More than 2 a week.' }))), 'Choose exactly three. You have chosen 4.');
  says(run('B5L1', edit('B5L1', v => { v.activities[2].moves = 'None of these'; })), 'Activity 3: it moves none of the four things, so it cannot be one of your three.');
  says(run('B5L1', edit('B5L1', v => { v.activities[1].going_wrong = ''; })), 'Activity 2: write what going wrong looks like, in a form anyone could check.');
  hint('B5L1', edit('B5L1', v => { v.activities[0].anchor_link = 'Other'; }), 'This is a warning, not a block.');
  hint('B5L1', edit('B5L1', v => v.activities.forEach((r, i) => { if (i > 1) { r.moves = 'None of these'; r.selected = 'No'; } })), 'Fewer than three earn a loop.');
});

/* ---------------- B5_D3V2 ---------------- */

test('P14 B5_D3V2 numbers above 0, two steps and two evidence items, the stranger test, no common mistake, no early step-in, and a reason for a revision', () => {
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[0].correction_time_number = 0; })), 'Loop 1: the correction time must be a number greater than 0.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[1].escalation_threshold_number = 0; })), 'Loop 2: the escalation threshold must be a number greater than 0.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[0].correction_steps = 'Call the customer.'; })), 'Loop 1: list the correction steps in order, one per line. At least two.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[1].evidence_items = 'Dispatch register'; })), 'Loop 2: name at least two observable evidence items, one per line.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[2].stranger_test = 'No'; })), 'Loop 3: read the record as a new employee, replace every vague word, then answer Yes to the stranger test.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[0].mistake_two_owners = 'Yes'; })), 'Loop 1: one of the five common mistakes is still in the record. Fix it, then answer No.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[1].no_early_stepin = 'No'; })), 'Loop 2: the loop only works if you do not step in earlier than your escalation condition says.');
  says(run('B5_D3V2', edit('B5_D3V2', v => { v.loops[2].version_no = '2'; })), 'Loop 3: this is version 2. Write the date and the reason for the revision.');
  hint('B5_D3V2', edit('B5_D3V2', v => { v.loops[1].activity = 'dispatch of urgent orders'; }), 'Loop 2 and loop 1 describe the same activity.');
  hint('B5_D3V2', edit('B5_D3V2', v => { v.loops[0].escalation_threshold_number = 4; }), 'I do not see the number 4 in your escalation condition.');
  hint('B5_D3V2', edit('B5_D3V2', v => { v.loops[0].escalates_to_seat = 'the dispatch coordinator'; }), 'A seat cannot escalate to itself.');
});

/* ---------------- B5L3 ---------------- */

test('B5L3 log: closed means on time with evidence; the counts, the rate, and who noticed first', () => {
  const f = calc('B5L3', fixture('B5L3'));
  assert.deepEqual([f.deviations_logged, f.deviations_by_loop, f.closed_on_time_count, f.closed_on_time_rate], ['3', 'Loop 1: 1; Loop 2: 1; Loop 3: 1', '3', '100.0%']);
  const l = calc('B5L3', edit('B5L3', v => { Object.assign(v.deviation_log[2], { time_taken_number: 3, part_that_failed: 'Correction' }); }));
  assert.deepEqual([l.closed_on_time_count, l.closed_on_time_rate, col(l.deviation_log, 'within_agreed_time'), col(l.deviation_log, 'closed')], ['2', '66.7%', ['Yes', 'Yes', 'No'], ['Yes', 'Yes', 'No']]);
  assert.equal(calc('B5L3', edit('B5L3', v => { v.deviation_log[1].evidence_refs = ''; })).closed_on_time_count, '2', 'no evidence, not closed');
  const o = calc('B5L3', edit('B5L3', v => Object.assign(v.deviation_log[1], { owner_involved: 'Yes', owner_reason: 'Habit', part_that_failed: 'Owner', noticed_first_by: 'The owner' })));
  assert.deepEqual([o.noticed_first_loop_owner_count, o.noticed_first_owner_count, o.owner_involved_count, o.owner_outside_condition_count], ['2', '1', '1', '1']);
  const q = calc('B5L3', edit('B5L3', v => { v.any_deviation = 'No'; v.deviation_log = []; v.quiet_note = 'Spot check found the log complete.'; }));
  assert.deepEqual([q.deviations_logged, q.closed_on_time_rate], ['0', 'n/a']);
  assert.equal(calc('B5L3', edit('B5L3', v => { v.any_deviation = 'No'; })).deviations_logged, null, 'No with entries: nothing counted');
});

test('P14 B5L3 the answer and the log agree, a quiet window says why, and each entry is consistent', () => {
  says(run('B5L3', edit('B5L3', v => { v.any_deviation = 'No'; })), 'You answered No, but the log has entries. Change the answer or clear the log.');
  says(run('B5L3', edit('B5L3', v => { v.any_deviation = 'No'; v.deviation_log = []; })), 'Required if no deviation happened.');
  assert.equal(run('B5L3', edit('B5L3', v => { v.any_deviation = 'No'; v.deviation_log = []; v.quiet_note = 'Spot check found the log complete.'; })).ok, true);
  says(run('B5L3', edit('B5L3', v => { v.deviation_log[0].standard_broken = 'No'; })), 'Deviation 1: the agreed standard was not broken, so it is not a deviation. Remove the entry.');
  says(run('B5L3', edit('B5L3', v => { v.deviation_log[0].escalated = 'Yes'; })), 'Deviation 1: it was escalated, so say whether the condition was actually met.');
  says(run('B5L3', edit('B5L3', v => { v.deviation_log[1].owner_involved = 'Yes'; })), 'Deviation 2: you were involved, so give the reason.');
  says(run('B5L3', edit('B5L3', v => { v.deviation_log[1].owner_reason = 'Habit'; })), 'Deviation 2: you said you were not involved, so clear the reason.');
  says(run('B5L3', edit('B5L3', v => { v.deviation_log[2].time_taken_number = 3; })), 'Deviation 3: which of the six parts failed? Choose one.');
  says(run('B5L3', edit('B5L3', v => { v.deviation_log[0].agreed_time_number = 0; })), 'Deviation 1: the agreed correction time must be a number greater than 0.');
  hint('B5L3', edit('B5L3', v => v.deviation_log.pop()), 'Loop 3 logged nothing. A quiet loop needs checking, not applause.');
  hint('B5L3', edit('B5L3', v => { v.deviation_log[0].noticed_first_by = 'The owner'; }), 'A rhythm that works catches deviations before you do.');
});

/* ---------------- B5L4 ---------------- */

test('B5L4 cycle: the totals, the rate, loops with repeats, quiet loops, and the window against Day 1 and Bonus 3', () => {
  const f = calc('B5L4', fixture('B5L4'));
  assert.deepEqual([f.deviations_total, f.closed_on_time_rate, f.loops_with_repeats, f.quiet_loops, f.compared_with_baseline],
    ['3', '100.0%', 'None', 'None', 'Outside the escalation condition in this window: 0. Bonus 3 test: 2 (lower than the Bonus 3 test). Day 1: 6 (lower than Day 1).']);
  const q = calc('B5L4', edit('B5L4', v => { Object.assign(v.loops[1], { deviations: 0, closed_on_time: 0, noticed_first_loop_owner: 0, quiet_loop_check: 'Stable', quiet_loop_check_evidence: 'Spot check of 3 runs' });
    Object.assign(v.loops[2], { runs: 0, deviations: 0, closed_on_time: 0, noticed_first_loop_owner: 0 }); }));
  assert.deepEqual([q.quiet_loops, col(q.loops, 'quiet')], ['Loop 2. Did not run: Loop 3', ['No', 'Yes, quiet: check it', 'Did not run']]);
  const r = calc('B5L4', edit('B5L4', v => Object.assign(v.loops[0], { deviations: 3, closed_on_time: 2, noticed_first_loop_owner: 1, noticed_first_owner: 1, owner_involved: 2, owner_outside_condition: 1 })));
  assert.deepEqual([r.deviations_total, r.closed_on_time_rate, r.loops_with_repeats, r.owner_outside_total], ['5', '80.0%', 'Loop 1', '1']);
  assert.match(calc('B5L4', edit('B5L4', v => { v.bonus3_override_count = 0; v.day1_override_count = 0; })).compared_with_baseline, /\(the same as the Bonus 3 test\)\. Day 1: 0 \(the same as Day 1\)\.$/);
  assert.equal(calc('B5L4', edit('B5L4', v => { v.loops[0].runs = 0; })).deviations_total, null);
});

test('P14 B5L4 counts that add up, quiet loops checked, three to five counted lines, and the presentation answered', () => {
  says(run('B5L4', edit('B5L4', v => { v.loops[0].runs = 0; })), 'Loop 1: more deviations than runs. A deviation can only happen in a run. Recount.');
  says(run('B5L4', edit('B5L4', v => { v.loops[0].noticed_first_owner = 1; })), 'Loop 1: the “noticed first” counts add up to more than the deviations. Recount.');
  says(run('B5L4', edit('B5L4', v => Object.assign(v.loops[1], { deviations: 0, closed_on_time: 0, noticed_first_loop_owner: 0 }))), 'Loop 2: it ran and logged nothing, so say your honest reading of the silence.');
  says(run('B5L4', edit('B5L4', v => { v.summary_statements = '3 deviations.\n3 closed.'; })), 'Write three to five lines, one statement per line. You have 2.');
  says(run('B5L4', edit('B5L4', v => { v.summary_statements = '3 deviations.\nAll closed.\n0 involvements.'; })), 'Line 2 has no count. Tie each statement to a count.');
  says(run('B5L4', edit('B5L4', v => { v.presented_to_team = 'Yes'; })), 'Required if you presented.');
  says(run('B5L4', edit('B5L4', v => { v.changes_made = 'Moved the cut-off'; })), 'You answered No, but the presentation boxes have entries. Change the answer or clear them.');
  hint('B5L4', edit('B5L4', v => { for (const r of v.loops) Object.assign(r, { owner_involved: 1, owner_outside_condition: 1 }); }), 'A rising trend, even a small one');
});

/* ---------------- B5L5 ---------------- */

test('B5L5 profile: the three kinds of work, what recurs (ties joined), the three costs, and the highest load', () => {
  const f = calc('B5L5', fixture('B5L5'));
  assert.deepEqual([f.touchpoints_total, f.count_operational, f.operational_share, f.top_recurring_category, f.recurring_categories, f.work_waited_count, f.highest_load_seat],
    ['5', '5', '100.0%', 'Dispatch dates (2)', 'Dispatch dates (2)', '5', 'The Owner (6)']);
  assert.deepEqual([col(f.touchpoints, 'recurs').slice(1, 3), col(f.seat_loads, 'total_load')], [['Yes, 2 times', 'Once so far'], ['6 (highest)', '5']]);
  const t = calc('B5L5', edit('B5L5', v => { v.touchpoints[2].category = 'Supplier calls'; v.touchpoints[3].category = 'supplier calls!'; }));
  assert.deepEqual([t.top_recurring_category, t.recurring_categories], ['Dispatch dates and Supplier calls (2)', 'Dispatch dates (2); Supplier calls (2)']);
  const m = calc('B5L5', edit('B5L5', v => { v.touchpoints[3].work_class = 'Strategic'; v.touchpoints[4].work_class = 'Governance'; }));
  assert.deepEqual([m.count_strategic, m.count_governance, m.operational_share, col(m.touchpoints, 'recurs')[4]], ['1', '1', '60.0%', 'Not operational']);
  assert.equal(calc('B5L5', edit('B5L5', v => Object.assign(v.seat_loads[1], { reviews_held: 2, approvals_held: 3, escalation_triggers: 1 }))).highest_load_seat, 'The Owner and The Dispatch Coordinator (6)');
  assert.equal(calc('B5L5', edit('B5L5', v => v.seat_loads.pop())).touchpoints_total, null, 'two seats at least');
});

test('P14 B5L5 an operational touchpoint in full, whole counts, a statement with two counts, and touchpoints that exist', () => {
  says(run('B5L5', edit('B5L5', v => { v.touchpoints[0].seat_with_authority = ''; })), 'Touchpoint 1: it is operational, so give the category, the seat that could have decided, and the three cost answers.');
  says(run('B5L5', edit('B5L5', v => { v.seat_loads[0].reviews_held = 1.5; })), 'Seat 1: counts must be whole numbers, 0 or more.');
  says(run('B5L5', edit('B5L5', v => { v.statement_of_fact = 'I handled most of them.'; })), 'A statement of fact has two counts. Say what you handled and out of how many.');
  says(run('B5L5', edit('B5L5', v => { v.evidence_links = 'my notes'; })), 'Name at least one touchpoint number from section 3, such as T2 or T5.');
  says(run('B5L5', edit('B5L5', v => { v.evidence_links = 'T1, T9'; })), 'One of the touchpoint numbers you named does not exist in section 3. Check the numbers.');
  hint('B5L5', edit('B5L5', v => v.touchpoints.splice(3)), 'Fewer than five touchpoints.');
  hint('B5L5', edit('B5L5', v => { v.seat_loads[0].seat = 'The Sales Manager'; }), 'I do not see your own seat in the list.');
});

/* ---------------- B6L1, B6L2, B6_D3V3 ---------------- */

test('P14 B6L1 no more ideas moved than alive, and a list only when you choose to list them', () => {
  says(run('B6L1', edit('B6L1', v => { v.ideas_moved_frozen = 4; })), 'This cannot be more than the number of ideas alive.');
  says(run('B6L1', edit('B6L1', v => { v.list_ideas = 'No'; })), 'You have written ideas but not answered Yes to “Do I want to list my ideas below?”. Answer Yes, or clear the list.');
  assert.equal(run('B6L1', edit('B6L1', v => { v.list_ideas = 'No'; v.ideas_list = []; })).ok, true);
  hint('B6L1', edit('B6L1', v => { v.ideas_alive = 4; }), 'You listed 3 ideas but entered 4 as ideas alive.');
});

test('P14 B6L2 an initiative, one driver, an honest question 4, and the question that stopped a Not yet', () => {
  says(run('B6L2', edit('B6L2', v => { v.problem_not_initiative = 'No'; })), 'Rewrite your sentence as a deliberate change you will build, then answer Yes.');
  says(run('B6L2', edit('B6L2', v => { v.one_driver = 'No'; })), 'Choose one change under one driver, then answer Yes.');
  says(run('B6L2', edit('B6L2', v => { v.q4_emotional_push = 'Partly'; v.q4_note = ''; })), 'Required when your answer is Partly or Yes. Write it honestly.');
  says(run('B6L2', edit('B6L2', v => { v.gate_decision = 'Not yet'; })), 'Required when the decision is Not yet.');
  hint('B6L2', edit('B6L2', v => { v.q3_reversible = 'Partly'; }), 'You chose Go, but question 3 does not come back clean.');
  hint('B6L2', edit('B6L2', v => { v.gate_decision = 'Not yet'; v.stopped_by_question = '3. Can it be reversed?'; }), 'All five answers come back clean.');
});

test('B6_D3V3 locked_on: today\'s date while the sheet is locked; the gate\'s Not yet needs no lock, and refuses one', () => {
  assert.equal(calc('B6_D3V3', fixture('B6_D3V3')).locked_on, TODAY);
  assert.equal(calc('B6_D3V3', edit('B6_D3V3', v => { v.locked = false; v.locked_on = '2026-01-01'; })).locked_on, null);
  assert.equal(run('B6_D3V3', edit('B6_D3V3', v => { v.locked = false; })).ok, false, 'Go: the sheet is locked');
  assert.equal(run('B6_D3V3', edit('B6_D3V3', v => { v.gate_decision = 'Not yet'; v.locked = false; })).ok, true, 'Not yet: it waits, unlocked');
  says(run('B6_D3V3', edit('B6_D3V3', v => { v.gate_decision = 'Not yet'; })), 'The gate says Not yet, so the sheet waits and is not locked. Clear this tick.');
  hint('B6_D3V3', edit('B6_D3V3', v => { v.rollback_unit = 'Days'; v.rollback_count = 14; }), 'Your window is 7 to 10 days.');
});

/* ---------------- B6L4, B6L5 ---------------- */

test('B6L4 logs: the Progress Log by number, the Strain Log by category, and a pattern from the third time', () => {
  const f = calc('B6L4', fixture('B6L4'));
  assert.deepEqual([f.progress_entries, f.progress_by_number, f.strain_entries, f.strain_by_category, f.strain_patterns],
    ['2', 'Performance: 2; Health: 0; Learning: 0; None of the three: 0', '1', 'Rework: 1', 'None']);
  const p = calc('B6L4', edit('B6L4', v => { for (const d of ['04/12/2026', '05/12/2026']) v.strain_log.push({ logged_when: d, category: 'Rework', what_happened: 'Order 4742 was repacked once.', appeared_before: 'Yes' }); }));
  assert.deepEqual([p.strain_patterns, col(p.strain_log, 'occurrence_count'), col(p.strain_log, 'once_or_pattern')], ['Rework (3)', ['1', '2', '3'], ['Once', 'Once', 'Pattern']]);
  assert.equal(calc('B6L4', edit('B6L4', v => { v.any_strain = 'No'; v.strain_log = []; v.quiet_strain_note = 'Checked all six categories.'; })).strain_by_category, 'None logged');
});

test('P14 B6L4 the strain answer and log agree, a quiet log says why, and each progress entry is neutral and claims no cause', () => {
  says(run('B6L4', edit('B6L4', v => { v.any_strain = 'No'; })), 'You answered No in section 4, but the Strain Log has entries. Change the answer or clear the log.');
  says(run('B6L4', edit('B6L4', v => { v.any_strain = 'No'; v.strain_log = []; })), 'Required if no strain appeared.');
  says(run('B6L4', edit('B6L4', v => { v.progress_log[0].neutral_test = 'No'; })), 'Progress Log entry 1: rewrite it until someone who disagrees would have nothing to push back on, then answer Yes.');
  says(run('B6L4', edit('B6L4', v => { v.progress_log[1].no_cause_claimed = 'No'; })), 'Progress Log entry 2: claim no cause from early movement, then answer Yes.');
  hint('B6L4', edit('B6L4', v => v.strain_log.push({ logged_when: '04/12/2026', category: 'Rework', what_happened: 'Repacked once.', appeared_before: 'No' })), 'You already logged this category earlier in this window. Answer Yes.');
});

test('B6L5 result: each number\'s direction against its locked start, and the reads counted', () => {
  const f = calc('B6L5', fixture('B6L5'));
  assert.deepEqual([f.reads_as_expected, f.observed_directions, col(f.results, 'observed_direction')], ['3', 'Performance: Up; Health: Same; Learning: Up', ['Up', 'Same', 'Up']]);
  const d = calc('B6L5', edit('B6L5', v => { Object.assign(v.results[0], { observed_value: 50, read: 'Not as I expected' }); Object.assign(v.results[2], { observed_value: 0, read: 'Too early to read' }); }));
  assert.deepEqual([d.reads_as_expected, d.reads_not_as_expected, d.reads_too_early, d.observed_directions], ['1', '1', '1', 'Performance: Down; Health: Same; Learning: Same']);
  assert.equal(calc('B6L5', edit('B6L5', v => { v.results[1].observed_value = 'about 12'; })).reads_as_expected, null);
});

test('P14 B6L5 numbers only, the facts of a rollback, an interim\'s reason and later review, and learning kept apart', () => {
  says(run('B6L5', edit('B6L5', v => { v.results[1].observed_value = 'about 12'; })), 'Row 2: enter a number only for the observed value.');
  says(run('B6L5', edit('B6L5', v => { v.rolled_back = 'Yes'; v.outcome = 'Rolled back'; })), 'Required if you rolled back.');
  says(run('B6L5', edit('B6L5', v => { v.outcome = 'Interim (needs longer than my window)'; })), 'Required if the outcome is Interim.');
  says(run('B6L5', edit('B6L5', v => { v.learning_kept_separate = 'No'; })), 'Keep unexpected learning separate from the three numbers and never use it to explain a miss. Then answer Yes.');
  hint('B6L5', edit('B6L5', v => { v.results[0].observed_value = 50; }), 'Your numbers show Down against the locked start, but you locked Up and read it as expected.');
  hint('B6L5', edit('B6L5', v => { v.q1_strain_increased = 'Yes'; v.q2_temporary_or_recurring = 'Recurring'; }), 'Strain is recurring. The asymmetry rule says slow down immediately.');
});
