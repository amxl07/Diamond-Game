// P14: the worksheets' completeness and consistency rules, the only rules that block. Each Mission 1 to 4 and
// Bonus 3 to 6 worksheet passes with a complete fixture and fails once for every blocking rule it declares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { check } from '../src/engine/blocking.js';
import { fixture, M14, B3, B46 } from './fixtures.js';

const TODAY = '2026-12-03';
const run = (id, v) => check(WORKSHEETS[id], v, { today: TODAY });
const outputs = id => new Set(WORKSHEETS[id].calculations.flatMap(c => c.outputs)); // never typed, so never missing
const has = (r, pred, why) => assert.ok(r.missing.some(pred), `${why}\n${JSON.stringify(r.missing, null, 1)}`);
const rule = (r, label) => has(r, m => m.rule === label, `expected rule "${label}"`);
const says = (r, text) => has(r, m => m.message.includes(text), `expected a message with "${text}"`);
const edit = (id, f) => { const v = fixture(id); f(v); return run(id, v); };

for (const id of [...M14, ...B3, ...B46]) {
  const def = WORKSHEETS[id], rules = def.blocking_rules;

  test(`P14 ${id} passes when complete`, () => {
    const r = run(id, fixture(id));
    assert.deepEqual(r.missing, []);
    assert.equal(r.ok, true);
  });

  test(`P14 ${id} blocks on each empty required field`, () => {
    for (const n of rules.required_fields.filter(n => !outputs(id).has(n))) {
      const r = edit(id, v => { v[n] = def.fields.find(f => f.name === n).kind === 'checkbox' ? false : ''; });
      has(r, m => m.field === n && m.message.startsWith('Required:'), `${id}.${n} should be required`);
    }
  });

  test(`P14 ${id} row tables need their minimum rows, every required column, and no more than the maximum`, () => {
    for (const t of rules.row_tables) {
      const few = edit(id, v => { v[t.name] = v[t.name].slice(0, t.min_complete_rows - 1); });
      has(few, m => m.field === t.name && m.message.includes(`${t.min_complete_rows} complete needed`), `${id}.${t.name} minimum`);
      for (const c of t.required_columns) {
        const gap = edit(id, v => { v[t.name][0][c] = ''; });
        // a row whose only typed cell is emptied is no longer a row, so the shortfall shows in the count instead
        has(gap, m => m.field === t.name && (m.row === 0 || m.message.includes('complete needed')), `${id}.${t.name} row 1 needs ${c}`);
      }
      const many = edit(id, v => { while (v[t.name].length <= t.max_rows) v[t.name].push({ ...v[t.name][0] }); });
      has(many, m => m.field === t.name && m.message.includes(`${t.max_rows} at most`), `${id}.${t.name} maximum`);
    }
  });

  test(`P14 ${id} number ranges`, () => {
    for (const nr of rules.number_ranges.filter(nr => !outputs(id).has(nr.name))) {
      const bads = ['abc', ...(nr.max != null ? [nr.max + 1] : []), ...(nr.min != null ? [nr.min - 1] : []), ...(nr.integer ? [(nr.min ?? 0) + 0.5] : [])];
      for (const bad of bads) {
        const r = edit(id, v => { v[nr.name] = bad; });
        has(r, m => m.field === nr.name && (nr.integer ? /A whole number/ : /A number/).test(m.message), `${id}.${nr.name} = ${bad}`);
      }
    }
  });
}

test('F1 a flagged worksheet still passes blocking', () => {
  const v = fixture('B1L1');
  v.fires[0].what_happened = 'The lazy dispatch clerk Suresh lost ₹ 2 lakh of stock.';
  v.private_staff_names = 'Suresh';
  assert.equal(run('B1L1', v).ok, true);
});

test('P14 calculated fields are calculated, not typed: a typed count is replaced', () => {
  const r = edit('B2L2', v => { v.owner_rescue_count = 99; });
  assert.equal(r.ok, true);
});

// The worksheets' own completeness rules, in the client's words.

test('P14 B1L2 one function almost forgotten at most', () => {
  rule(edit('B1L2', v => { v.register[0].almost_forgotten = 'Yes'; }), 'Register: one function almost forgotten at most');
});

test('P14 B1L3 entries cover say, feel and do', () => {
  const r = edit('B1L3', v => { v.entries[2].layer = v.entries[0].layer; });
  rule(r, 'Entries: cover say, feel and do');
  says(r, 'Add at least one entry for each layer. Missing: do.');
});

test('P14 B1L4 a contradiction needs two different entries and its emotional cost', () => {
  says(edit('B1L4', v => { v.contradictions[0].entry_code_b = 's1-01'; }), 'C1: the two codes must be different entries');
  says(edit('B1L4', v => { v.contradictions[1].intensity = ''; v.contradictions[1].stakes = ''; }), 'C2 is a contradiction: complete intensity, stakes');
});

test('P14 B1L4 notes do not block: two topics, the same scan, fewer than three contradictions', () => {
  const r = edit('B1L4', v => { v.contradictions[0].same_subject = 'No'; v.contradictions[2].entry_code_b = 'S2-01'; });
  assert.equal(r.ok, true);
  assert.ok(r.notes.includes('C1 is about two different subjects: that is two topics, not a contradiction.'));
  assert.ok(r.notes.includes('C3: both entries are from the same scan. A contradiction needs at least two people.'));
  assert.ok(r.notes.includes('Only 2 of your pairs are contradictions. The script asks for at least three. If you can, run another scan and look again.'));
});

test('P14 B1_D2V2 the evidence chain must use your issues and your entries', () => {
  says(edit('B1_D2V2', v => { v.chain[0].issue_id = 'SI2'; }), 'CH1: SI2 is not one of your issues');
  says(edit('B1_D2V2', v => { v.chain[0].entry_code_b = 'S2-07'; }), 'CH1: S2-07 is not one of the entries you listed in section 2');
  says(edit('B1_D2V2', v => { v.chain[0].entry_code_b = 'S1-01'; }), 'CH1: the two codes must be different entries');
  says(edit('B1_D2V2', v => { v.issues.push({ ...v.issues[0], issue_id: 'SI2' }); }), 'SI2 has no link in the chain');
  rule(edit('B1_D2V2', v => { v.entries[1].layer = v.entries[0].layer; }), 'Entries: cover say, feel and do');
});

test('L5 B1_D2V2 the owner cannot lock the Anchor until every readiness check passes', () => {
  const r = edit('B1_D2V2', v => { v.lock_status = 'Locked'; v.mistake_too_broad = 'Yes'; v.truth_check_done = false; });
  rule(r, 'Lock: not ready');
  says(r, 'Not ready: tick “I name this Anchor in my own words”; a common mistake is not answered “No”; the truth check is not done.');
  const ready = edit('B1_D2V2', v => { v.lock_status = 'Locked'; v.locked_declaration = 'I name this Anchor in my own words'; });
  assert.equal(ready.ok, true);
});

test('P14 B2L2 orders 2 and 3 say whether the customer differs from order 1', () => {
  rule(edit('B2L2', v => { v.order_no = 2; }), 'Different customer from order 1');
  rule(edit('B2L2', v => { v.order_no = 3; v.differs_from_order_1 = 'Not applicable (this is order 1)'; }), 'Different customer from order 1');
  assert.equal(edit('B2L2', v => { v.order_no = 2; v.differs_from_order_1 = 'Yes'; }).ok, true);
});

test('P14 B2L3 pairs use two different listed events and a named group', () => {
  says(edit('B2L3', v => { v.pairs[0].event_id_b = 'O1-E2'; }), 'Pair 1: choose two different events.');
  says(edit('B2L3', v => { v.pairs[1].event_id_b = 'O9-E9'; }), 'Pair 2: choose events from your list above.');
  says(edit('B2L3', v => { v.pairs[0].failure_group_id = ''; }), 'Pair 1: name the Failure Group.');
  rule(edit('B2L3', v => { v.events_compared[4].event_id = 'O1-E2'; }), 'Events: each ID once');
});

test('P14 B2L3 a Named bottleneck needs its group, sentence, answers and at least two incidents', () => {
  const r = edit('B2L3', v => { v.bottleneck_sentence = ''; v.connects_to_anchor = 'Yes'; v.anchor_connection = ''; });
  rule(r, 'My bottleneck sentence');
  rule(r, 'How it connects to my Anchor');
  says(edit('B2L3', v => { v.bottleneck_group_id = 'G7'; }), 'No pair is marked “Yes” with the Failure Group G7. Check the group name.');
  rule(edit('B2L3', v => { v.pairs = [{ ...v.pairs[0], event_id_b: '' }]; }), 'A bottleneck needs at least two incidents');
  rule(edit('B2L3', v => { v.bottleneck_status = 'Not yet clustered'; }), 'What I will do next');
});

test('P14 B2_D2V3 the shared event kind, costs and margins, and handovers between steps', () => {
  rule(edit('B2_D2V3', v => { v.same_b = ''; }), 'Same kind: second event');
  rule(edit('B2_D2V3', v => { v.same_b = 'Event 1'; }), 'Same kind: two different events');
  rule(edit('B2_D2V3', v => { v.same_kind = ''; }), 'The kind of event they share');
  rule(edit('B2_D2V3', v => { v.same_b = 'Event 5'; }), 'Same kind: choose events you wrote');
  rule(edit('B2_D2V3', v => { v.touches_costs_or_margins = 'Yes'; }), 'Change touches costs or margins');
  says(edit('B2_D2V3', v => { v.handover_checks[0].to_step = 'Quotation'; }), 'Handover 1: a handover moves work between two different steps.');
  assert.equal(edit('B2_D2V3', v => { v.same_a = 'None found yet'; v.same_b = ''; v.same_kind = ''; }).ok, true);
});

test('P14 B2L5 a run with a rescue, extra effort or workaround says what happened', () => {
  says(edit('B2L5', v => { v.test_log[0].owner_rescue = 'Yes'; v.decision = 'Write a failure note'; }), 'Run 1: write what you did.');
  says(edit('B2L5', v => { v.test_log[1].extra_effort = 'Yes'; }), 'Run 2: write what happened.');
  says(edit('B2L5', v => { v.test_log[2].workaround_seen = 'Yes'; }), 'Run 3: write what the workaround was.');
});

test('L11 B2L5 a freeze needs a Held result and the declaration', () => {
  rule(edit('B2L5', v => { v.test_log[0].owner_rescue = 'Yes'; v.test_log[0].rescue_note = 'I approved the discount'; }), 'Decision: freeze needs a result of Held');
  rule(edit('B2L5', v => { v.test_log = v.test_log.slice(0, 2); }), 'Decision: freeze needs a result of Held');
  rule(edit('B2L5', v => { v.freeze_declaration = false; }), 'Tick “This is now my official way of working”');
});

test('L13 B2L5 a failure note is always allowed and says what broke, where I stepped in and what I would change', () => {
  const r = edit('B2L5', v => { v.decision = 'Write a failure note'; });
  for (const label of ['What broke', 'Where I stepped in', 'What I would change']) rule(r, label);
  const note = edit('B2L5', v => {
    Object.assign(v, { decision: 'Write a failure note', what_broke: 'The discount still waited', where_owner_stepped_in: 'Order 4602', what_i_would_change: 'Raise the limit to 7 percent' });
  });
  assert.equal(note.ok, true); // allowed even though the log says Held
});
