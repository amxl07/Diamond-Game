// Mission 7 (Freeze), from the client's field dictionary and coach record M7-J (HK-57, HK-62), mapped to the Bonus 4
// worksheets B4L4 and B4L5 in spec/hackathon/derived/M7: the baseline set, the distortions, leaks and Impact Trace, the
// Net Profit Ratio and its versions, the three figures, the evidence stack, the freeze and its correction notes, and the
// trusted person. The expected figure is typed from paper (HK-59, HK-69). Tests are named by his rule IDs and check
// names. Every business and person here is invented (illustrative).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { through, review, state, checksOf, doM6, doM7, timelineHead, points, baselineSet, baselineInstance, distortion, leak, impact, npr, threeFigures,
  stackAnswers, BASELINE, trustedPerson, day1Figure } from './journey.js';
import { COPY } from '../src/config/copy.js';
import { RECORDS } from '../src/config/programme.js';
import { coachDef } from '../src/engine/missions.js';

// Owner A with Mission 6 Confirmed and both timeline instances on file, so Mission 7 is Open (P20).
async function m7World() {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  await doM6(a, { instances: 2 });
  ok(await a('submitMission', { missionId: 'M6' }));
  await review(w, 'M6');
  return w;
}
const rec = (a, recordId) => a('getRecord', { recordId }).then(ok);
const gapsOf = async a => refused(await a('submitMission', { missionId: 'M7' }), 'rule').details.gaps;
const rowOf = async (a, recordId, table, i) => (await rec(a, recordId)).rows[table][i];
const editRow = (a, recordId, table, rowId, values) => a('editRow', { recordId, table, rowId, values });
const NOTE = { genuine_error: 'The freight slip of order 4613 was counted twice', evidence: 'Freight slip 44 is entered on two ledger pages', effect: 'Direct costs are ₹1,200 too high, so the number is a little low' };

test('P20 P21 U6 Mission 7 opens on M6-J Confirmed with both instances on file; a submission lists each gap with its rule, the freeze among them', async () => {
  const w = await m7World(), a = w.as('a');
  assert.equal(await state(w, 'M7'), 'Open');
  const m = ok(await a('getMission', { missionId: 'M7' }));
  assert.equal(m.name, 'Freeze');
  assert.deepEqual(m.records.map(r => r.title), ['Baseline Set', 'Visibility Distortion Record', 'Leakage Record', 'Impact Trace', 'NPR Calculation',
    'Three Figures and Gap', 'Evidence Stack Review', 'Baseline Freeze Record', 'Trusted Person Share', 'Mission 7 Coach Confirmation']);
  const r = refused(await a('submitMission', { missionId: 'M7' }), 'rule', /^P21 Mission 7 is not ready to submit\./);
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.recordId]), [['P21', 'M7-A'], ['P21', 'M7-B'], ['P21', 'M7-C'], ['P21', 'M7-D'], ['P21', 'M7-E'],
    ['P21', 'M7-F'], ['P21', 'M7-G'], ['P21', 'M7-I'], ['P21', 'M7-H']]);
  assert.match(r.details.gaps.at(-1).message, /^Baseline Freeze Record: freeze your baseline before you submit/);
  assert.ok(ok(await a('home')).missions.find(x => x.missionId === 'M7').inApp, 'the Rod\'s Mission 7 station opens');
});

test('L29 A10 A11 the baseline set: an instance counts only when completed with its chosen moment proven; both Mission 6 instances are in it, linked; fewer than five needs a reason', async () => {
  const w = await m7World(), a = w.as('a');
  const set = ok(await a('saveRecord', { recordId: 'M7-A', values: baselineSet() }));
  assert.deepEqual(set.rows.instances.map(r => [r.code, r.data.chosen_moment_proven, r.data.included]),
    [[1, true, true], [2, true, true], [3, false, false], [4, true, true], [5, true, true]], 'the moment is delivery (M6-E), and order 4614 has no delivery paper');
  assert.deepEqual(set.rows.instances.map(r => set.linked[r.data.m6_instance_ref]?.instance ?? null), [null, null, null, 1, 2]);
  assert.equal(set.rows.instances[1].data.revenue_earned, 5200000, 'whole paise');
  assert.ok(RECORDS['M7-A'].fields.filter(f => ['chosen_moment_proven', 'included', 'm6_instance_ref'].includes(f.name)).every(f => f.system), 'worked out, never typed');
  // Not proven: excluded, with its reason. Not completed: it does not belong in the set.
  const rows = set.rows.instances;
  ok(await editRow(a, 'M7-A', 'instances', rows[2].rowId, { exclusion_reason: null }));
  ok(await editRow(a, 'M7-A', 'instances', rows[0].rowId, { completed: 'No' }));
  let gaps = await gapsOf(a);
  assert.ok(gaps.some(g => g.recordId === 'M7-A' && /Instance 3: complete If not proven: why it is excluded for now\./.test(g.message)));
  assert.ok(gaps.some(g => g.rule === 'L29' && g.message === 'Baseline Set: Instance 1: only completed instances (payment received) belong in the set. Remove it, or wait until payment is received.'));
  ok(await editRow(a, 'M7-A', 'instances', rows[0].rowId, { completed: 'Yes' }));
  // Both Mission 6 instances, by their order codes.
  ok(await editRow(a, 'M7-A', 'instances', rows[4].rowId, { instance_ref: 'Order 4617' }));
  gaps = await gapsOf(a);
  assert.ok(gaps.some(g => g.rule === 'L29' && /must include both Mission 6 instances\. Add Order 4616 \(instance 2\)/.test(g.message)));
  ok(await editRow(a, 'M7-A', 'instances', rows[4].rowId, { instance_ref: 'order  4616' }));
  assert.ok(!(await gapsOf(a)).some(g => g.rule === 'L29'), 'the same order code, ignoring case and spacing');
  // Fewer than five: say why.
  ok(await a('withdrawRow', { recordId: 'M7-A', table: 'instances', rowId: rows[0].rowId, reason: 'Order 4612 is not of this flow' }));
  assert.ok((await gapsOf(a)).some(g => g.recordId === 'M7-A' && g.field === 'set_size_reason' && /Required if you list fewer than five instances\./.test(g.message)));
  ok(await a('saveRecord', { recordId: 'M7-A', values: { set_size_reason: 'Only four orders of the flow were completed in the window' } }));
  assert.ok(!(await gapsOf(a)).some(g => g.field === 'set_size_reason'));
});

test('L30 F14 an exclusion for a reason outside the list, and a set of fewer than five, are flagged to the coach and never block', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a, { set: { ...baselineSet(), instances: [1, 2, 3, 4].map(i => baselineInstance(i, i === 2 ? { exclusion_reason: 'Other' } : {})),
    set_size_reason: 'Only four orders of the flow were completed in the window' },
    leaks: [0, 1, 2].map(i => leak(i, { linked_ids: leak(i).linked_ids.map(x => ({ 4: '3', 5: '4' })[x] ?? x) })) }); // orders 4615 and 4616 are instances 3 and 4 here
  const set = await rec(a, 'M7-A');
  assert.ok(set.flagsOpen.some(f => f.key === 'cherry_picking' && /is cherry-picking/.test(f.message)), 'B4L5\'s own warning, to the owner');
  const sub = ok(await a('submitMission', { missionId: 'M7' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const check = name => view.checks.find(c => c.name === name);
  assert.ok(check('exclusions_correct').prompts.some(p => p.key === 'unlisted_exclusion' && /^Instance 2 \(Order 4614\) is left out for a reason not on the list/.test(p.message)));
  assert.ok(check('baseline_set_valid').prompts.some(p => p.key === 'set_under_five' && /4 instances.*Only four orders/.test(p.message)));
  assert.ok(view.prompts.every(p => !p.owner));
});

test('L31 A9 A10 V14 the Net Profit Ratio from whole paise: one decimal, may be negative; each recalculation before the freeze is a new version; the money stays private', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a, { freeze: false });
  let e = await rec(a, 'M7-E');
  assert.deepEqual([e.data.included_instances, e.data.total_revenue_earned, e.data.total_direct_costs, e.data.hidden_costs_evidenced, e.data.hidden_costs_estimate_part,
    e.data.net_kept, e.data.npr_percent, e.data.estimate_share_percent, e.data.owner_hours_unpriced], [4, 19500000, 18000000, 210000, 210000, 1290000, '6.6', '1.2', 6]);
  assert.equal(e.data.excluded_revenue_note, 'Left outside for now: Order 4614 (earned moment not proven)');
  assert.match(e.data.formula_text, /^NPR = \(revenue earned - evidenced direct costs - evidenced hidden costs\) \/ revenue earned x 100/);
  const before = e.versionNo;
  // The missing paper is found: the instance comes in and the number is recalculated, as a new version (L31).
  const third = await rowOf(a, 'M7-A', 'instances', 2);
  ok(await editRow(a, 'M7-A', 'instances', third.rowId, { delivery_proof_ref: 'DC-882', revenue_earned: '47,000', direct_cost: '43,000', cost_evidence_refs: 'Board supplier invoice', cost_complete: 'Yes' }));
  e = await rec(a, 'M7-E');
  assert.ok(e.versionNo > before);
  assert.deepEqual([e.data.included_instances, e.data.npr_percent, e.data.excluded_revenue_note], [5, '7.0', 'None excluded']);
  // It may be negative.
  ok(await editRow(a, 'M7-A', 'instances', (await rowOf(a, 'M7-A', 'instances', 0)).rowId, { direct_cost: '1,00,000' }));
  assert.equal((await rec(a, 'M7-E')).data.npr_percent, '-16.2');
  const versions = ok(await a('listVersions', { recordId: 'M7-E' }));
  assert.deepEqual(versions.slice(-3).map(v => v.data.npr_percent), ['6.6', '7.0', '-16.2'], 'every recalculation kept');
  assert.ok(RECORDS['M7-E'].versioned);
  // V14: private to the owner and the coach; revenue appears in no mission before this one.
  assert.equal(ok(await w.as('asha')('getRecord', { recordId: 'M7-E', ownerId: 'own_a' })).data.npr_percent, '-16.2');
  const adm = ok(await w.as('admin')('getRecord', { recordId: 'M7-E', ownerId: 'own_a' }));
  for (const k of ['npr_percent', 'total_revenue_earned', 'net_kept']) assert.ok(!(k in adm.data), k);
  assert.ok(!('revenue_earned' in ok(await w.as('admin')('getRecord', { recordId: 'M7-A', ownerId: 'own_a' })).rows.instances[0].data));
  refused(await w.as('ben')('getRecord', { recordId: 'M7-E', ownerId: 'own_a' }), 'assign');
  refused(await w.as('b')('getRecord', { recordId: 'M7-E', ownerId: 'own_a' }), 'assign');
  assert.deepEqual(Object.values(RECORDS).filter(d => d.mission < 'M7' && d.fields.some(f => /revenue/.test(f.name))).map(d => d.record), []);
  assert.ok(!RECORDS['M7-E'].fields.find(f => f.name === 'npr_percent').money && RECORDS['M7-E'].fields.find(f => f.name === 'npr_percent').private, 'a percentage, private, not rupees');
});

test('F16 F12 a cause or verdict word in a distortion or a leak is flagged, and solution words in a parked fix; nothing blocks for them', async () => {
  const w = await m7World(), a = w.as('a');
  const b = ok(await a('saveRecord', { recordId: 'M7-B', values: { distortions: [distortion(0, { what_happened: 'The van went twice because the dispatch desk was careless' })] } }));
  const keys = b.flagsOpen.map(f => f.key);
  assert.ok(keys.includes('custom:cause') && keys.includes('verdict_word'), keys.join());
  ok(await a('saveRecord', { recordId: 'M7-A', values: baselineSet() }));
  const c = ok(await a('saveRecord', { recordId: 'M7-C', values: { leaks: [leak(2, { fix_parked_note: 'Fix it with a new system for the carton sizes', pattern_text: 'The labels were printed again due to the carton change' })] } }));
  assert.ok(c.flagsOpen.some(f => f.key === 'custom:parked' && f.message === COPY.parkedFix));
  assert.ok(c.flagsOpen.some(f => f.key === 'custom:cause' && f.field === 'pattern_text'));
  assert.match(COPY.parkedFix, /This worksheet records\. It does not repair\. Change no price, discount or cost\./);
  // facts_not_causes No asks for a rewrite (B4L4), a completeness rule, not a flag.
  ok(await editRow(a, 'M7-B', 'distortions', b.rows.distortions[0].rowId, { facts_not_causes: 'No' }));
  assert.ok((await gapsOf(a)).some(g => g.recordId === 'M7-B' && /Distortion VD1: rewrite it as what happened, not why, then answer Yes\./.test(g.message)));
  assert.ok(!(await gapsOf(a)).some(g => /verdict|cause/.test(g.rule)));
});

test('A10 A11 leaks and the Impact Trace: instances counted from the set\'s instances each leak links; incident or pattern agrees; the impact score and frequency rank are calculated; threat ranks 1 to the number of patterns, a reason where they differ', async () => {
  const w = await m7World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M7-A', values: baselineSet() }));
  const c = ok(await a('saveRecord', { recordId: 'M7-C', values: { leaks: [0, 1, 2].map(i => leak(i)) } }));
  assert.deepEqual(c.rows.leaks.map(r => [r.code, r.data.instances_affected]), [['LP1', 2], ['LP2', 2], ['LP3', 1]]);
  assert.equal(c.linked['4'].data.instance_ref, 'Order 4615');
  assert.equal(c.linked.H2.recordId, 'M6-F');
  refused(await a('addRow', { recordId: 'M7-C', table: 'leaks', values: leak(0, { linked_ids: ['9'] }) }), 'input', /^A11 .*“9” is not in your Baseline Set/);
  const d = ok(await a('saveRecord', { recordId: 'M7-D', values: { patterns: impact() } }));
  assert.deepEqual(d.rows.patterns.map(r => [r.data.leak_id, r.data.impact_score, r.data.frequency_rank, r.data.threat_rank]), [['LP1', 2, 1, 2], ['LP2', 4, 2, 1]]);
  assert.equal(d.linked.LP2.data.pattern_text, 'The packing line stayed late for an urgent dispatch');
  // Each mismatch, in the worksheet's words.
  ok(await editRow(a, 'M7-C', 'leaks', c.rows.leaks[1].rowId, { incident_or_pattern: 'Incident' }));
  ok(await editRow(a, 'M7-C', 'leaks', c.rows.leaks[2].rowId, { count: 0 }));
  ok(await a('addRow', { recordId: 'M7-D', table: 'patterns', values: { ...impact()[0], leak_id: 'LP3', threat_rank: 3 } }));
  ok(await editRow(a, 'M7-D', 'patterns', d.rows.patterns[1].rowId, { rank_reason: null }));
  const gaps = (await gapsOf(a)).map(g => g.message);
  for (const m of ['Leakage Record: Leak LP2 appears in 2 instances of your set, so it is a Pattern.',
    'Leakage Record: Leak LP3: the count (0) cannot be lower than the number of instances (1).',
    'Impact Trace: LP3 is an incident. Incidents are listed but not ranked: withdraw its row.',
    'Impact Trace: Pattern LP2: complete If my threat rank differs from the frequency rank: why.'])
    assert.ok(gaps.includes(m), m + '\n' + gaps.join('\n'));
  // A pattern with no row, and a tie.
  ok(await a('withdrawRow', { recordId: 'M7-D', table: 'patterns', rowId: d.rows.patterns[0].rowId, reason: 'Ranked again below' }));
  ok(await editRow(a, 'M7-D', 'patterns', d.rows.patterns[1].rowId, { threat_rank: 3, rank_reason: 'It delays every urgent order' }));
  const later = (await gapsOf(a)).map(g => g.message);
  assert.ok(later.includes('Impact Trace: add a row for the pattern LP1.'), later.join('\n'));
  assert.ok(later.includes('Impact Trace: Pattern LP2: rank each pattern from 1 to 2 by threat to stability.'), later.join('\n'));
});

test('HK-59 HK-69 V14 A10 the three figures: reported from Day 1, expected typed once from paper, verified from the NPR, both gaps calculated; all private', async () => {
  const w = await m7World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M7-A', values: baselineSet() }));
  ok(await a('saveRecord', { recordId: 'M7-B', values: { distortions: [0, 1, 2].map(i => distortion(i)) } }));
  ok(await a('saveRecord', { recordId: 'M7-E', values: npr() }));
  let f = ok(await a('saveRecord', { recordId: 'M7-F', values: threeFigures() }));
  assert.deepEqual([f.data.reported_npr ?? null, f.data.expected_npr, f.data.verified_npr, f.data.gap_reported_verified ?? null], [null, 12, '6.6', null]);
  assert.ok((await gapsOf(a)).some(g => g.recordId === 'M7-F' && /your Day 1 reported figure is missing\. Add it on the Foundation page/.test(g.message)));
  ok(await a('saveDay1', day1Figure()));
  f = await rec(a, 'M7-F');
  assert.deepEqual([f.data.reported_npr, f.data.expected_npr, f.data.verified_npr, f.data.gap_reported_verified, f.data.gap_expected_verified], ['10.0', 12, '6.6', '3.4', '5.4']);
  assert.equal(f.linked.VD1.data.what_happened, 'A second van trip for order 4615 was paid in cash', 'a link, not a copy (A11)');
  refused(await a('saveRecord', { recordId: 'M7-F', values: { expected_npr: 8 } }), 'rule', /^HK-59 Your expected figure is typed once/);
  ok(await a('saveRecord', { recordId: 'M7-F', values: { expected_npr: 12, reflection: 'The gap is mostly the second trips' } }));
  // No sealed figure and nothing unsealed (HK-69).
  assert.ok(!RECORDS['M7-F'].fields.some(f => f.name === 'unsealed_timestamp'));
  assert.ok(!RECORDS['M7-F'].fields.find(x => x.name === 'expected_npr').system && RECORDS['M7-F'].fields.find(x => x.name === 'expected_npr').required);
  // V14: the figures are private.
  const adm = ok(await w.as('admin')('getRecord', { recordId: 'M7-F', ownerId: 'own_a' }));
  for (const k of ['reported_npr', 'expected_npr', 'verified_npr', 'gap_reported_verified', 'gap_expected_verified']) assert.ok(!(k in adm.data), k);
  const view = ok(await a('baselineView', {}));
  assert.deepEqual(view.figures, { reported: '10.0', expected: '12.0', verified: '6.6', gapReported: '3.4', gapExpected: '5.4' });
  refused(await w.as('admin')('baselineView', { ownerId: 'own_a' }), 'role');
});

test('L32 the freeze is refused, listing what fails, until all six evidence-stack records pass: complete, dated and consistent', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a, { freeze: false });
  const stack = await rec(a, 'M7-G');
  assert.deepEqual(stack.rows.stack_review.map(r => r.data.record_type), ['Revenue Timeline', 'Hidden Cost Record', 'Commercial Decision Record',
    'Visibility Distortion Record', 'Leakage Record', 'Impact Trace']);
  assert.equal(stack.data.all_pass, true);
  assert.deepEqual(stack.rows.stack_review[0].data.record_links.map(id => stack.linked[id].title), ['Revenue Timeline Header', 'Revenue Timeline Header', 'Timeline Points', 'Timeline Points']);
  refused(await a('withdrawRow', { recordId: 'M7-G', table: 'stack_review', rowId: 'r1', reason: 'x' }), 'rule', /^L32 The six records are fixed/);
  // The owner's review says one fails.
  ok(await editRow(a, 'M7-G', 'stack_review', 'r2', { dated: 'No' }));
  let r = refused(await a('freezeBaseline', { declaration: BASELINE }), 'rule', /^L32 Your baseline cannot be frozen yet\./);
  assert.ok(r.details.gaps.some(g => g.message === 'Evidence Stack Review: Hidden Cost Record: complete If any answer is No: what is wrong.'));
  assert.ok(r.details.gaps.some(g => g.rule === 'L32' && g.message === 'Evidence Stack Review: Hidden Cost Record does not pass (dated: No). Fix the weak record first. A freeze on a weak stack means nothing.'));
  ok(await editRow(a, 'M7-G', 'stack_review', 'r2', { dated: 'Yes' }));
  // A record of the stack is not complete.
  const cd = await rowOf(a, 'M6-H', 'commercial_decisions', 0);
  ok(await editRow(a, 'M6-H', 'commercial_decisions', cd.rowId, { effect_on_flow: null }));
  r = refused(await a('freezeBaseline', { declaration: BASELINE }), 'rule', /^L32 /);
  assert.ok(r.details.gaps.some(g => g.rule === 'L32' && g.recordId === 'M6-H' && /^Commercial Decision Record: Decision CD1: complete/.test(g.message)), JSON.stringify(r.details.gaps));
  ok(await editRow(a, 'M6-H', 'commercial_decisions', cd.rowId, { effect_on_flow: 'The invoice was raised again with the new price' }));
  ok(await a('freezeBaseline', { declaration: BASELINE }));
});

test('L33 L35 U7 only the owner freezes, by typing the declaration; the number and the records behind it become read-only, with a snapshot; there is no target field', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a, { freeze: false });
  refused(await w.as('asha')('freezeBaseline', { declaration: BASELINE, ownerId: 'own_a' }), 'role');
  refused(await a('freezeBaseline', { declaration: 'This is my target' }), 'input', /^L33 Type the declaration: “This is where my business honestly is today\. It is a measurement, not a target\.”/);
  const h = ok(await a('freezeBaseline', { declaration: ' this is where my business honestly is today. It is a measurement, not a target ' }));
  assert.deepEqual([h.data.status, h.data.verified_npr, h.data.baseline_version_no], ['Frozen', '6.6', 1]);
  assert.ok(h.data.freeze_timestamp && h.data.evidence_snapshot_id && h.lock?.kind === 'baseline');
  // The number and its linked records are read-only (L33); a change is never a dated decision here (L34).
  for (const [recordId, values] of [['M7-E', { arithmetic_checked_by_owner: false }], ['M7-F', { reflection: 'Changed' }], ['M7-A', { note: 'Changed' }],
    ['M6-F', { owner_stepin_hours: 9 }], ['M6-E', { reason: 'Changed' }]])
    refused(await a('saveRecord', { recordId, values }), 'rule', /^L34 R9 Your baseline is frozen\./);
  refused(await a('recordChange', { recordId: 'M7-E', values: { arithmetic_checked_by_owner: false }, reason: 'A typo' }), 'rule', /^L34 /);
  refused(await a('freezeBaseline', { declaration: BASELINE }), 'rule', /^L34 Your baseline is frozen already/);
  const snap = (await rec(a, 'M7-H')).lock.snapshot.map(s => s.recordId);
  for (const id of ['M7-A', 'M7-B', 'M7-C', 'M7-D', 'M7-E', 'M7-F', 'M7-G', 'M7-H', 'M6-C', 'M6-D', 'M6-E', 'M6-F', 'M6-H']) assert.ok(snap.includes(id), id);
  // The trusted person is shared after the freeze.
  ok(await a('saveRecord', { recordId: 'M7-I', values: trustedPerson() }));
  // L35, U7: no target field; the number is a measurement.
  assert.deepEqual(Object.values(RECORDS).filter(d => d.mission === 'M7' && d.store === 'records').flatMap(d => d.fields.filter(f => /target/i.test(f.name)).map(f => f.name)), []);
  assert.match(COPY.baselineDeclaration, /It is a measurement, not a target\.$/);
});

test('L34 after the freeze the number is never edited: a dated correction note sits beside it; a coach-directed reissue keeps version 1 beside version 2, with the reason', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a, { freeze: false });
  refused(await a('addCorrectionNote', NOTE), 'rule', /^L34 A correction note is for after the freeze\. Before it, fix the evidence itself\./);
  ok(await a('freezeBaseline', { declaration: BASELINE }));
  refused(await a('addCorrectionNote', { ...NOTE, effect: ' ' }), 'input', /its effect/);
  const n = ok(await a('addCorrectionNote', NOTE));
  assert.deepEqual([n.no, n.date], [1, '2026-12-04']);
  assert.ok(n.flags.some(f => f.key === 'money_figure' && f.field === 'effect'), 'no amounts: flagged, never blocked');
  let b = ok(await a('baselineView', {}));
  assert.deepEqual([b.frozen.npr, b.frozen.no, b.corrections.length], ['6.6', 1, 1]);
  assert.equal((await rec(a, 'M7-H')).data.verified_npr, '6.6', 'the number is not edited');
  assert.equal(ok(await w.as('asha')('baselineView', { ownerId: 'own_a' })).corrections[0].genuine_error, NOTE.genuine_error);
  // A material issue: only the coach directs a reissue, with a reason.
  refused(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M7-H', reason: '' }), 'input');
  ok(await w.as('asha')('directReissue', { ownerId: 'own_a', recordId: 'M7-H', reason: 'Order 4614\'s delivery paper was found, so it belongs in the number' }));
  assert.equal((await rec(a, 'M7-H')).data.coach_directed_reissue, true);
  const third = await rowOf(a, 'M7-A', 'instances', 2);
  ok(await editRow(a, 'M7-A', 'instances', third.rowId, { delivery_proof_ref: 'DC-882', revenue_earned: '47,000', direct_cost: '43,000', cost_evidence_refs: 'Board supplier invoice', cost_complete: 'Yes' }));
  const h2 = ok(await a('freezeBaseline', { declaration: BASELINE }));
  assert.deepEqual([h2.data.baseline_version_no, h2.data.verified_npr], [2, '7.0']);
  b = ok(await a('baselineView', {}));
  assert.deepEqual(b.baselines.map(x => [x.no, x.npr, x.reissueReason ?? null]), [[1, '6.6', 'Order 4614\'s delivery paper was found, so it belongs in the number'], [2, '7.0', null]]);
  assert.equal(b.corrections.length, 1, 'the note stays beside the number');
});

test('L36 F13 V17 U5 the trusted person: a type and a private reference, never staff or the coach; shared in the Community must be No', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a);
  assert.deepEqual(RECORDS['M7-I'].fields.find(f => f.name === 'person_type').choices, ['Partner or family', 'Accountant', 'Mentor or friend', 'Other']);
  refused(await a('saveRecord', { recordId: 'M7-I', values: { person_type: 'A member of staff' } }), 'input');
  ok(await a('saveRecord', { recordId: 'M7-I', values: { shared_in_community: 'Yes' } }));
  assert.ok((await gapsOf(a)).some(g => g.rule === 'F13' && g.recordId === 'M7-I' && /“Have I shared my number in the Community\?” must be No/.test(g.message)));
  ok(await a('saveRecord', { recordId: 'M7-I', values: { shared_in_community: 'No' } }));
  // A reference that names someone in the Person Register, or the coach, is a warning to the owner and the coach.
  for (const ref of ['Anitha', 'Asha from the programme']) {
    const i = ok(await a('saveRecord', { recordId: 'M7-I', values: { person_ref: ref } }));
    assert.ok(i.flagsOpen.some(f => f.key === 'not_staff' && f.field === 'person_ref' && f.message === 'It cannot be a member of your staff or a coach.'), ref);
  }
  const other = ok(await a('saveRecord', { recordId: 'M7-I', values: { person_ref: 'My friend R.', person_type: 'Other' } }));
  assert.ok(other.flagsOpen.some(f => f.key === 'not_staff' && f.field === 'person_type'));
  assert.deepEqual(ok(await a('home')).current.missing, [], 'warnings never block');
  // V17: the reference is private; U5: the Community, never the Hub.
  assert.ok(!('person_ref' in ok(await w.as('admin')('getRecord', { recordId: 'M7-I', ownerId: 'own_a' })).data));
  assert.ok(!/Hub/.test(JSON.stringify(ok(await a('getRecord', { recordId: 'M7-I' })).def)));
});

test('K1 K7 K13 F14 F17 M7-J: his fourteen checks, each showing its evidence; the NPR recalculated beside the calculation; a negative number is confirmed like any other', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a, { freeze: false });
  ok(await editRow(a, 'M7-A', 'instances', (await rowOf(a, 'M7-A', 'instances', 0)).rowId, { direct_cost: '1,00,000' }));
  ok(await a('freezeBaseline', { declaration: BASELINE }));
  ok(await a('saveRecord', { recordId: 'M7-I', values: trustedPerson() }));
  assert.equal((await rec(a, 'M7-H')).data.verified_npr, '-22.1');
  const sub = ok(await a('submitMission', { missionId: 'M7' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const check = name => view.checks.find(c => c.name === name);
  assert.deepEqual(view.checks.map(c => c.name), ['baseline_set_valid', 'proofs_match_records', 'exclusions_correct', 'costs_evidenced_not_guessed', 'distortions_complete',
    'leak_counts_backed', 'impact_ranked_by_threat', 'calculation_correct', 'three_figures_recorded', 'evidence_stack_complete', 'freeze_in_owners_words',
    'trusted_person_shared', 'nothing_fixed_changed_or_targeted', 'number_not_posted']);
  for (const c of coachDef('M7').checks) for (const ref of c.evidence)
    assert.ok(check(c.name).evidence.some(e => e.ref === ref && e.label && e.label !== e.field), `${c.name}: ${ref}`);
  assert.ok(check('calculation_correct').prompts.some(p => p.key === 'npr_recalculated' && p.message === 'Recalculated from the submitted rows with the confirmed formula: -22.1%, the same as the calculation.'));
  assert.ok(check('impact_ranked_by_threat').prompts.some(p => p.key === 'rank_differs' && /^LP1: threat rank 2, frequency rank 1\./.test(p.message)));
  assert.ok(check('leak_counts_backed').prompts.some(p => p.key === 'leak_links' && /^LP1: a count of 3, tied to 3 records \(4, 5, H2\), 2 of them instances of the set\./.test(p.message)));
  assert.ok(check('costs_evidenced_not_guessed').evidence.find(e => e.ref === 'M7-A.cost_complete').selfCheck, 'F17');
  assert.ok(check('nothing_fixed_changed_or_targeted').flags.some(f => f.key === 'custom:parked'), 'F5: solution words in a parked fix');
  assert.ok(view.prompts.every(p => !p.owner), 'coach-only (F14)');
  assert.ok(view.baseline && view.baseline.frozen.npr === '-22.1');
  await review(w, 'M7'); // K13: no check depends on the level of the number
  assert.equal(await state(w, 'M7'), 'Confirmed');
});

test('P20 P21 P22 K7 a whole Mission 7 through the one door: from M6-J Confirmed to M7-J Confirmed, and Mission 8 opens', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M6');
  assert.equal(await state(w, 'M7'), 'Locked', 'P20: one instance on file');
  ok(await a('saveRecord', { recordId: 'M6-C', instance: 2, values: timelineHead({ instance_ref: 'Order 4616' }) }));
  ok(await a('saveRecord', { recordId: 'M6-D', instance: 2, values: { points: points('2026-11-09') } }));
  assert.equal(await state(w, 'M7'), 'Open');
  await doM7(a, { freeze: false });
  assert.deepEqual((await gapsOf(a)).map(g => [g.rule, g.recordId]), [['P21', 'M7-I'], ['P21', 'M7-H']], 'P21: the freeze, and the trusted person after it');
  ok(await a('freezeBaseline', { declaration: BASELINE }));
  ok(await a('saveRecord', { recordId: 'M7-I', values: trustedPerson() }));
  assert.deepEqual(ok(await a('home')).current.missing, []);
  const sub = ok(await a('submitMission', { missionId: 'M7' })).submission;
  refused(await a('saveRecord', { recordId: 'M7-I', values: { evidence_gaps_found: 'None' } }), 'rule', /^L15/);
  assert.equal(checksOf('M7').length, 14);
  await review(w, 'M7', { checks: { nothing_fixed_changed_or_targeted: 'flag', number_not_posted: 'flag' } }); // K7: a flag does not stop a confirmation
  assert.deepEqual([await state(w, 'M7'), await state(w, 'M8')], ['Confirmed', 'Open'], 'P22');
  const cr = await w.store.one('hk_coach_records', { submissionId: sub.id });
  assert.deepEqual([cr.recordCode, cr.status], ['M7-J', 'Confirmed']);
  refused(await a('submitMission', { missionId: 'M8' }), 'rule', /^P23 Mission 8 is not ready to submit\./); // Mission 8 is in the app (Phase 9)
});

test('R9 R8 a resubmission cannot change the frozen number: the records behind it stay read-only, and a correction note is the route', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a);
  ok(await a('submitMission', { missionId: 'M7' }));
  await review(w, 'M7', { status: 'Needs resubmission', checks: { baseline_set_valid: 'fix' }, coachFeedback: 'Order 4614 has its delivery paper, DC-882.' });
  const third = await rowOf(a, 'M7-A', 'instances', 2);
  refused(await editRow(a, 'M7-A', 'instances', third.rowId, { delivery_proof_ref: 'DC-882' }), 'rule', /^L34 R9 Your baseline is frozen\./);
  refused(await a('saveRecord', { recordId: 'M7-B', values: { distortions: [distortion(0)] } }), 'rule', /^R7 .*Visibility Distortion Record was not marked/);
  refused(await a('freezeBaseline', { declaration: BASELINE }), 'rule', /^L34 Your baseline is frozen already/);
  ok(await a('addCorrectionNote', { genuine_error: 'Order 4614\'s delivery paper was found after the freeze', evidence: 'Delivery challan DC-882', effect: 'The order would count in the number' }));
  ok(await a('resubmitMission', { missionId: 'M7' }));
  await review(w, 'M7');
  assert.equal(await state(w, 'M7'), 'Confirmed');
  assert.equal((await rec(a, 'M7-H')).data.verified_npr, '6.6');
});

test('S10 Mission 7 offers no standby week', async () => {
  const w = await m7World();
  refused(await w.as('a')('requestStandby', { missionId: 'M7', note: 'The papers are with the accountant' }), 'rule', /^S1 A standby week is for Missions 3, 4, 5, 6, 8 and 9, where/);
});

test('K16 V16 V20 Mission 7\'s group patterns are counts only: no figure, no name, no order code and no private text', async () => {
  const w = await m7World(), a = w.as('a');
  await doM7(a);
  const sub = ok(await a('submitMission', { missionId: 'M7' })).submission;
  refused(await a('saveCoachRecord', { submissionId: sub.id, checks: {} }), 'role');
  await review(w, 'M7', { status: 'Needs resubmission', checks: { calculation_correct: 'fix' }, coachFeedback: 'Check the direct cost of order 4613 against its invoice.' });
  for (const who of ['asha', 'admin']) {
    const p = ok(await w.as(who)('patterns', { cohortId: 'coh_1', missionId: 'M7' }));
    assert.deepEqual(p.checks.filter(c => c.fix || c.flag).map(c => [c.name, c.fix, c.flag]), [['calculation_correct', 1, 0]]);
    const text = JSON.stringify(p);
    for (const secret of ['6.6', '48,000', '4800000', '₹', 'Order 4615', 'accountant', 'second van trip', 'own_a', 'LP1', 'VD1', 'order 4613'])
      assert.ok(!text.includes(secret), `patterns must not contain ${secret}`);
  }
});
