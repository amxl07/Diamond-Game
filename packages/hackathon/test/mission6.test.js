// Mission 6 (Truth), from the client's field dictionary and coach record M6-J (HK-57, HK-62), mapped to the Bonus 4
// worksheets B4L1, B4_D3V1 and B4L3 in spec/hackathon/derived/M6: the flow candidates, the revenue timeline and its
// moment, hidden costs, the Business Energy Audit and commercial decisions. No expected figure is stored and no
// scorecard is taken (HK-59, HK-65, HK-69). Tests are named by his rule IDs and check names. Every business and person
// here is invented (illustrative).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused } from './world.js';
import { through, review, state, checksOf, candidates, timelineHead, points, moment, hiddenCost, audit, commercialDecision, doM5, doM6, doM4 } from './journey.js';
import { run } from '../src/seed/demo-cohort.js';
import { COPY } from '../src/config/copy.js';
import { RECORDS, missionRecords } from '../src/config/programme.js';
import { coachDef } from '../src/engine/missions.js';

// Mission 6 Open for owner A, written straight into the store as test scaffolding (as world() does for Missions 1 to 4).
// The journey tests move the missions for real.
async function open(w, missionId, ownerId = 'own_a') {
  const m = await w.store.one('hk_missions', { ownerId, missionId });
  if (m) await w.store.update('hk_missions', m.id, { state: 'Open' });
  else await w.store.insert('hk_missions', { ownerId, cohortId: 'coh_1', missionId, state: 'Open', final: false, openedAt: '2026-11-30', submissionCount: 0, lastSubmissionId: null, history: [] });
}
async function m6World() {
  const w = await world();
  await open(w, 'M6');
  return w;
}
const rec = (a, recordId, instance) => a('getRecord', { recordId, instance }).then(ok);
const gapsOf = async a => refused(await a('submitMission', { missionId: 'M6' }), 'rule').details.gaps;
const kept = (i, extra = {}) => candidates().map((c, j) => (j === i ? { ...c, ...extra } : c));

test('P18 P19 HK-59 HK-65 Mission 6 opens on M5-I Confirmed; a submission lists each gap with its rule, and asks for no sealed figure and no scorecard', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M4');
  refused(await a('saveRecord', { recordId: 'M6-A', values: { candidates: candidates() } }), 'rule', /^P18 Mission 6 opens when your coach confirms Mission 5\./);
  await doM5(a);
  ok(await a('submitMission', { missionId: 'M5' }));
  await review(w, 'M5');
  assert.equal(await state(w, 'M6'), 'Open');
  const r = refused(await a('submitMission', { missionId: 'M6' }), 'rule', /^P19 Mission 6 is not ready to submit\./);
  assert.deepEqual(r.details.gaps.map(g => [g.rule, g.recordId, g.instance]),
    [['P19', 'M6-A', null], ['P19', 'M6-C', 1], ['P19', 'M6-D', 1], ['P19', 'M6-E', null], ['P19', 'M6-F', null], ['P19', 'M6-G', null], ['P19', 'M6-H', null]]);
  assert.deepEqual(missionRecords('M6').map(d => d.record), ['M6-A', 'M6-C', 'M6-D', 'M6-E', 'M6-F', 'M6-G', 'M6-H', 'M6-J'], 'no M6-B, no Checkpoint 2');
  refused(await a('getRecord', { recordId: 'M6-B' }), 'input');
});

test('U6 HK-59 HK-69 Mission 6 shows his record names, and the expected figure stays on paper with B4L1\'s own guidance', async () => {
  const w = await m6World(), a = w.as('a');
  const m = ok(await a('getMission', { missionId: 'M6' }));
  assert.equal(m.name, 'Truth');
  assert.deepEqual(m.records.map(r => r.title), ['Flow Candidates', 'Revenue Timeline Header', 'Timeline Points', 'Revenue Moment Decision', 'Hidden Cost Records',
    'Business Energy Audit', 'Commercial Decision Record', 'Mission 6 Coach Confirmation']);
  assert.deepEqual(m.records.find(r => r.recordId === 'M6-C').instance, { kind: 'instance', count: 2 });
  assert.match(COPY.expectedOnPaper, /write the figure on paper, fold it, and put it away\. Do not type it here\. You will bring it to Mission 7/);
  assert.ok(!Object.values(RECORDS).some(d => d.fields.some(f => f.name === 'expected_npr' && d.mission === 'M6')));
});

test('L26 exactly one candidate is kept, and only one whose three tests are all Yes; a basis is needed for "stabilised"; flags warn and never block', async () => {
  const w = await m6World(), a = w.as('a');
  const two = ok(await a('saveRecord', { recordId: 'M6-A', values: { candidates: kept(1, { kept: 'Yes' }) } }));
  assert.deepEqual(two.rows.candidates.map(r => r.code), [1, 2, 3]);
  assert.ok(two.flagsOpen.some(f => f.key === 'kept' && /Keep exactly one and cut two\./.test(f.message)), 'B4L1\'s hint, saved anyway');
  let gaps = await gapsOf(a);
  assert.ok(gaps.some(g => g.rule === 'L26' && g.message === 'Flow Candidates: keep exactly one flow. You have kept 2.'));
  assert.ok(gaps.some(g => g.rule === 'L26' && /^Candidate 2: only a flow whose three tests are all Yes can be kept\./.test(g.message)));
  const rows = (await rec(a, 'M6-A')).rows.candidates;
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: rows[1].rowId, values: { kept: 'No' } }));
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: rows[0].rowId, values: { stabilised_basis: null } }));
  gaps = await gapsOf(a);
  assert.ok(!gaps.some(g => g.rule === 'L26'));
  assert.ok(gaps.some(g => g.recordId === 'M6-A' && /Candidate flow 1: complete If stable: what shows it\?/.test(g.message)), 'stabilised Yes needs its basis');
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: rows[0].rowId, values: { stabilised_basis: 'Not stabilised' } }));
  assert.ok((await gapsOf(a)).some(g => g.rule === 'L26' && /Candidate 1: you answered that it is stable, with the basis “Not stabilised”/.test(g.message)));
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: rows[0].rowId, values: { stabilised_basis: 'Other evidence' } }));
  assert.ok((await gapsOf(a)).some(g => g.recordId === 'M6-A' && /If other evidence: what it is \(your coach decides\)/.test(g.message)));
});

test('L26 A11 HK-76 the candidate that is the Mission 4 flow links to its Flow Choice; that test did not hold, so it starts as not stabilised and cannot be stable on Mission 4', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M3');
  await doM4(a, { runs: [run('2026-12-07', { owner_rescue: 'Yes', rescue_note: 'I set the date myself' }), run('2026-12-08'), run('2026-12-09')], questions: false });
  await open(w, 'M6');
  const { stabilised, stabilised_basis, ...first } = candidates()[0];
  const out = ok(await a('saveRecord', { recordId: 'M6-A', values: { candidates: [first, ...candidates().slice(1)] } }));
  const c1 = out.rows.candidates[0];
  assert.equal(out.linked[c1.data.m4_flow_ref].title, 'Flow Choice');
  assert.equal(c1.data.stabilised, false, 'not stabilised: the Mission 4 test did not hold');
  assert.equal(out.rows.candidates[1].data.m4_flow_ref ?? null, null);
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: c1.rowId, values: { stabilised: 'Yes', stabilised_basis: 'Mission 4 held' } }));
  assert.ok((await gapsOf(a)).some(g => g.rule === 'L26' && /^Candidate 1 is the flow your Mission 4 test ran, and that test did not hold: it counts as not stabilised\./.test(g.message)));
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: c1.rowId, values: { stabilised_basis: 'Other evidence', stabilised_evidence_note: 'Twelve urgent orders since, none rescued' } }));
  assert.ok(!(await gapsOf(a)).some(g => g.rule === 'L26'), 'other evidence: the coach decides (F14)');
});

test('F13 the timeline\'s instance must be a real one: the submission stops, in its own words, until it is', async () => {
  const w = await m6World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M6-C', instance: 1, values: timelineHead({ real_instance: false }) }));
  const f13 = g => g.rule === 'F13' && g.recordId === 'M6-C';
  assert.ok((await gapsOf(a)).some(g => f13(g) && /must be a real, recent, completed one/.test(g.message)));
  assert.ok(!(await gapsOf(a)).some(g => g.recordId === 'M6-C' && /This is a real, recent, completed instance/.test(g.message)), 'one gap, not two');
  ok(await a('saveRecord', { recordId: 'M6-C', instance: 1, values: { real_instance: true } }));
  assert.ok(!(await gapsOf(a)).some(f13));
});

test('L27 F14 a date counts as proven only with its document; each point once; a proof date changed after the day it was saved is flagged to the coach', async () => {
  const w = await m6World(), a = w.as('a');
  const pts = points();
  pts[1] = { ...pts[1], proof_type: null }; // "a document backs it", but which one?
  pts[3] = { ...pts[3], date_proven: 'No', proof_type: null, proof_reference: null, missing_paper: 'Yes' };
  const d = ok(await a('saveRecord', { recordId: 'M6-D', instance: 1, values: { points: pts } }));
  assert.equal(d.data.instance_no, 1);
  const t = ok(await a('timelineView', {}));
  assert.deepEqual(t.instances[0].points.map(p => [p.point, p.proven]),
    [['Order confirmed', true], ['Invoice sent', false], ['Work delivered', true], ['Payment received', false], ['Recorded in books', true]]);
  let gaps = await gapsOf(a);
  assert.ok(gaps.some(g => g.recordId === 'M6-D' && g.instance === 1 && /If yes: the kind of document/.test(g.message)));
  // Each point once.
  ok(await a('editRow', { recordId: 'M6-D', instance: 1, table: 'points', rowId: d.rows.points[4].rowId, values: { point: 'Order confirmed' } }));
  gaps = await gapsOf(a);
  assert.ok(gaps.some(g => g.recordId === 'M6-D' && g.message === 'Timeline Points (instance 1): “Order confirmed” appears twice. One row for each point.'));
  ok(await a('editRow', { recordId: 'M6-D', instance: 1, table: 'points', rowId: d.rows.points[4].rowId, values: { point: 'Recorded in books' } }));
  // The same day: no flag. A later day: the coach is told (F14), and nothing blocks.
  ok(await a('editRow', { recordId: 'M6-D', instance: 1, table: 'points', rowId: d.rows.points[0].rowId, values: { proof_reference: 'OC-4616' } }));
  const coachView = async () => ok(await w.as('asha')('timelineView', { ownerId: 'own_a' })).instances[0].points.map(p => p.changedLater);
  assert.deepEqual(await coachView(), [false, false, false, false, false]);
  w.tick(2);
  ok(await a('editRow', { recordId: 'M6-D', instance: 1, table: 'points', rowId: d.rows.points[2].rowId, values: { real_date: '2026-11-04' } }));
  assert.deepEqual(await coachView(), [false, false, true, false, false]);
  assert.ok(ok(await a('timelineView', {})).instances[0].points.every(p => !('changedLater' in p)), 'the coach\'s prompt, not the owner\'s (D4-4)');
});

test('L28 A10 the moment is chosen once for the flow; recorded-before-earned and the gap in days are calculated, the gap only when both dates are proven', async () => {
  const w = await m6World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M6-D', instance: 1, values: { points: points('2026-11-02') } }));
  let e = ok(await a('saveRecord', { recordId: 'M6-E', values: { ...moment(), recorded_before_earned: 'No', gap_days: 0 } }));
  assert.deepEqual([e.data.earned_date, e.data.books_date, e.data.recorded_before_earned, e.data.gap_days], ['2026-11-05', '2026-11-03', 'Yes', 2], 'delivered on the 5th, in the books on the 3rd');
  e = ok(await a('saveRecord', { recordId: 'M6-E', values: { chosen_moment: 'Order' } }));
  assert.deepEqual([e.data.earned_date, e.data.recorded_before_earned, e.data.gap_days], ['2026-11-02', 'No', -1]);
  // The books date loses its document: cannot compute, and no gap (the timeline's change reaches the moment).
  const books = (await rec(a, 'M6-D', 1)).rows.points[4];
  ok(await a('editRow', { recordId: 'M6-D', instance: 1, table: 'points', rowId: books.rowId, values: { date_proven: 'No', proof_type: null, proof_reference: null } }));
  e = await rec(a, 'M6-E');
  assert.deepEqual([e.data.earned_date, e.data.books_date, e.data.recorded_before_earned, e.data.gap_days ?? null], ['2026-11-02', '2026-11-03', 'Cannot compute', null]);
  assert.equal(RECORDS['M6-E'].fields.filter(f => f.read_only).map(f => f.name).join(), 'earned_date,books_date,recorded_before_earned,gap_days');
});

test('A10 the Business Energy Audit: each total, Fatigue Alert and Red Flag count is calculated; an alert asks for its four answers and the question beside the score', async () => {
  const w = await m6World(), a = w.as('a');
  const rows = audit();
  const { rf_needs_owner_every_time, question_beside_score, ...bare } = rows[0];
  const g = ok(await a('saveRecord', { recordId: 'M6-G', values: { energy_audit: [{ ...bare, total: 3 }, rows[1], rows[2]] } }));
  assert.deepEqual(g.rows.energy_audit.map(r => [r.code, r.data.total, r.data.fatigue_alert, r.data.rf_count ?? null]), [[1, 10, true, null], [2, 7, false, null], [3, 5, false, null]]);
  assert.ok(g.flagsOpen.some(f => f.key === 'fatigue_alert' && /It is not a fault and not a to-do\. It is a question to ask\./.test(f.message)));
  const gaps = await gapsOf(a);
  assert.ok(gaps.some(x => x.recordId === 'M6-G' && /Activity 1: complete If an alert: does it need me personally every time\?; If an alert: why does my business need me to suffer here at all\?/.test(x.message)));
  const done = ok(await a('editRow', { recordId: 'M6-G', table: 'energy_audit', rowId: g.rows.energy_audit[0].rowId, values: { rf_needs_owner_every_time, question_beside_score } }));
  assert.equal(done.row.data.rf_count, 2);
  refused(await a('editRow', { recordId: 'M6-G', table: 'energy_audit', rowId: g.rows.energy_audit[1].rowId, values: { mental: 6 } }), 'input', /from 0 to 5/);
});

test('A12 V14 hidden costs: five or more, each with hours or rupees; rupees are whole paise and private; the step-ins are counted from M3-F, M4-E and M5-F and kept in hours, never priced', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  const f = ok(await a('saveRecord', { recordId: 'M6-F', values: { hidden_costs: [0, 1, 2, 3].map(i => hiddenCost(i)), owner_stepin_hours: 6.5 } }));
  assert.deepEqual(f.rows.hidden_costs.map(r => [r.code, r.data.rupees ?? null]), [['H1', null], ['H2', 120000], ['H3', null], ['H4', 90000]], 'whole paise');
  refused(await a('addRow', { recordId: 'M6-F', table: 'hidden_costs', values: hiddenCost(4, '2026-11-02', { rupees: '12.345' }) }), 'input', /A figure in rupees, up to two decimals\./);
  assert.ok((await gapsOf(a)).some(g => g.recordId === 'M6-F' && /Hidden costs on my flow: 5 complete needed, 4 so far\./.test(g.message)));
  const { hours, ...noFigure } = hiddenCost(4);
  ok(await a('addRow', { recordId: 'M6-F', table: 'hidden_costs', values: noFigure }));
  assert.ok((await gapsOf(a)).some(g => g.recordId === 'M6-F' && g.message.endsWith('Hidden cost H5: give the hours lost or the rupees, or both.')));
  // A12: the step-ins in the earlier records, counted; the owner's estimate of their hours; no rupee figure beside them.
  const m3 = (await rec(a, 'M3-F')).data.owner_rescue_count, m4 = (await rec(a, 'M4-E')).rows.test_log.filter(r => r.data.owner_rescue === true).length;
  const m5 = (await rec(a, 'M5-F')).rows.override_log.length;
  const now = await rec(a, 'M6-F');
  assert.deepEqual([now.data.owner_stepin_count, now.data.owner_stepin_hours], [m3 + m4 + m5, 6.5]);
  assert.ok(m5 > 0, 'the Mission 5 override counts');
  assert.ok(!RECORDS['M6-F'].fields.some(f => /stepin/.test(f.name) && f.money));
  assert.ok(RECORDS['M6-F'].fields.find(f => f.name === 'rupees').private && RECORDS['M6-F'].fields.find(f => f.name === 'rupees').money);
  refused(await w.as('b')('getRecord', { recordId: 'M6-F', ownerId: 'own_a' }), 'assign');
  refused(await w.as('ben')('getRecord', { recordId: 'M6-F', ownerId: 'own_a' }), 'assign');
  assert.equal(ok(await w.as('asha')('getRecord', { recordId: 'M6-F', ownerId: 'own_a' })).rows.hidden_costs[1].data.rupees, 120000, 'the coach sees it');
});

test('F12 his flag words warn on Mission 6 and never block: verdict and solution words in what happened, a private name in the seat; a fix proposed is recorded only', async () => {
  const w = await m6World(), a = w.as('a');
  const f = ok(await a('saveRecord', { recordId: 'M6-F', values: { hidden_costs: [hiddenCost(0, '2026-11-02', { what_happened: 'The careless packer reprinted the labels, so we need training', seat_involved: 'My nephew' })] } }));
  const keys = f.flagsOpen.filter(x => x.rowId === f.rows.hidden_costs[0].rowId).map(x => x.key);
  for (const k of ['verdict_word', 'custom:solution', 'custom:seat']) assert.ok(keys.includes(k), k);
  assert.equal(f.rows.hidden_costs[0].data.fix_proposed, true);
  assert.ok(!RECORDS['M6-F'].fields.find(x => x.name === 'fix_proposed').required, 'a fix proposed is recorded, never asked for');
});

test('A11 links, not copies: hidden costs to their Mission 3 event, Mission 4 run or Mission 5 override; a commercial decision to its Seat Card; the timeline to the candidate kept', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  refused(await a('addRow', { recordId: 'M6-F', table: 'hidden_costs', values: hiddenCost(0, '2026-11-02', { linked_override_id: 'O9' }) }), 'input', /^A11 .*“O9” is not in your Founder Override Log/);
  const run1 = (await rec(a, 'M4-E')).rows.test_log[0].code;
  const event = (await rec(a, 'M3-D', 1)).rows.events[0].code;
  const h = ok(await a('addRow', { recordId: 'M6-F', table: 'hidden_costs', values: hiddenCost(0, '2026-11-02', { linked_override_id: 'O1', linked_run_id: run1, linked_event_id: event }) }));
  assert.ok(h.record.linked.O1 && h.record.linked[run1] && h.record.linked[event]);
  refused(await a('addRow', { recordId: 'M6-H', table: 'commercial_decisions', values: commercialDecision({ seat_card_ref: 'SC9' }) }), 'input', /^A11 .*“SC9” is not in your Seat Cards/);
  const c = ok(await a('addRow', { recordId: 'M6-H', table: 'commercial_decisions', values: commercialDecision() }));
  assert.equal(c.record.linked.SC2.data.seat_role, 'The Sales Coordinator');
  ok(await a('saveRecord', { recordId: 'M6-A', values: { candidates: candidates() } }));
  const head = ok(await a('saveRecord', { recordId: 'M6-C', instance: 1, values: timelineHead() }));
  assert.equal(head.data.flow_ref, 1);
  assert.equal(head.linked[1].data.flow_name, 'Urgent orders');
});

test('S10 S11 a standby week in Mission 6 is offered only when no flow candidate passes its three tests', async () => {
  const w = await m6World(), a = w.as('a');
  ok(await a('saveRecord', { recordId: 'M6-A', values: { candidates: candidates() } }));
  assert.equal(ok(await a('getMission', { missionId: 'M6' })).standbyOffered, false);
  refused(await a('requestStandby', { missionId: 'M6', note: 'No flow is stable yet' }), 'rule', /^S10 In Mission 6 a standby week is for when none of your flow candidates passes its three tests\./);
  const first = (await rec(a, 'M6-A')).rows.candidates[0];
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: first.rowId, values: { stabilised: 'No', stabilised_basis: null } }));
  assert.equal(ok(await a('getMission', { missionId: 'M6' })).standbyOffered, true);
  const out = ok(await a('requestStandby', { missionId: 'M6', note: 'The urgent orders flow has not held a full week yet' }));
  assert.equal(out.standby.until, '2026-12-10', 'seven days from today');
  refused(await a('requestStandby', { missionId: 'M6', note: 'Again' }), 'rule', /^S3 /);
});

test('K1 K7 F14 F17 M6-J: his nine checks, each showing its evidence fields; the coach\'s prompts sit beside their checks; the hidden costs beside the step-in hours', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  await doM6(a);
  const c1 = (await rec(a, 'M6-A')).rows.candidates[0];
  ok(await a('editRow', { recordId: 'M6-A', table: 'candidates', rowId: c1.rowId, values: { stabilised_basis: 'Other evidence', stabilised_evidence_note: 'Twelve urgent orders since, none rescued' } }));
  ok(await a('saveRecord', { recordId: 'M6-C', instance: 1, values: { completed: 'No' } }));
  w.tick(2);
  const paid = (await rec(a, 'M6-D', 1)).rows.points[3];
  ok(await a('editRow', { recordId: 'M6-D', instance: 1, table: 'points', rowId: paid.rowId, values: { real_date: '2026-11-21' } }));
  const sub = ok(await a('submitMission', { missionId: 'M6' })).submission;
  const view = ok(await w.as('asha')('reviewView', { submissionId: sub.id }));
  const check = name => view.checks.find(c => c.name === name);
  assert.deepEqual(view.checks.map(c => c.name), ['flow_passes_three_tests', 'timeline_matches_records', 'dates_honest', 'moment_chosen_with_reason',
    'recorded_before_earned_documented', 'five_hidden_costs_dated', 'energy_audit_complete', 'commercial_decision_linked', 'nothing_calculated_or_fixed']);
  for (const c of coachDef('M6').checks) for (const ref of c.evidence)
    assert.ok(check(c.name).evidence.some(e => e.ref === ref && e.label && e.label !== e.field), `${c.name}: ${ref}`);
  assert.ok(check('flow_passes_three_tests').prompts.some(p => p.key === 'other_evidence'));
  assert.ok(check('timeline_matches_records').prompts.some(p => p.key === 'not_completed'));
  assert.ok(check('dates_honest').prompts.some(p => p.key === 'proof_date_changed' && /Payment received/.test(p.message)), 'L27: changed after the day it was saved');
  assert.ok(view.prompts.every(p => !p.owner), 'coach-only (F14)');
  assert.equal(check('timeline_matches_records').evidence.find(e => e.ref === 'M6-C.instance_ref').values.length, 1, 'instance 1');
  const h = view.hiddenCosts;
  assert.deepEqual([h.costs.length, h.hours, h.rupees, h.notInAccounts, h.stepIns.hours], [5, 16, 210000, 1, 6]);
  assert.ok(h.stepIns.count > 0);
  // The owner never sees the coach's prompts.
  assert.ok(!JSON.stringify(ok(await a('home'))).includes(COPY.otherEvidence));
});

test('P18 P19 P20 K7 a whole Mission 6 through the one door: from M5-I Confirmed to M6-J Confirmed; Mission 7 waits for the second timeline instance', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  assert.deepEqual([await state(w, 'M6'), await state(w, 'M7')], ['Open', 'Locked'], 'P18');
  assert.ok(ok(await a('home')).missions.find(m => m.missionId === 'M6').inApp, 'the Rod\'s Mission 6 station opens');
  await doM6(a);
  assert.deepEqual(ok(await a('home')).current.missing, []);
  const sub = ok(await a('submitMission', { missionId: 'M6' })).submission;
  assert.equal(await state(w, 'M6'), 'Submitted');
  refused(await a('saveRecord', { recordId: 'M6-E', values: { reason: 'x' } }), 'rule', /^L15/);
  assert.equal(checksOf('M6').length, 9);
  refused(await w.as('asha')('saveCoachRecord', { submissionId: sub.id, checks: { flow_passes_three_tests: 'flag' } }), 'input');
  await review(w, 'M6', { checks: { dates_honest: 'flag', nothing_calculated_or_fixed: 'flag' } }); // K7: a flag does not stop a confirmation
  assert.deepEqual([await state(w, 'M6'), await state(w, 'M7')], ['Confirmed', 'Locked'], 'P20: one instance on file');
  const cr = await w.store.one('hk_coach_records', { submissionId: sub.id });
  assert.deepEqual([cr.recordCode, cr.status], ['M6-J', 'Confirmed']);
  // The second instance, added after the confirmation (HK-19), opens Mission 7.
  ok(await a('saveRecord', { recordId: 'M6-C', instance: 2, values: timelineHead({ instance_ref: 'Order 4622' }) }));
  assert.equal(await state(w, 'M7'), 'Locked', 'its five points are not on file yet');
  ok(await a('saveRecord', { recordId: 'M6-D', instance: 2, values: { points: points('2026-11-09') } }));
  assert.equal(ok(await a('timelineView', {})).onFile, 2);
  assert.equal(await state(w, 'M7'), 'Open', 'P20');
  refused(await a('submitMission', { missionId: 'M7' }), 'rule', /^P21 Mission 7 is not ready to submit\./); // Mission 7 is in the app (Phase 9)
});

test('P20 confirmed with both instances already on file, Mission 7 opens at once', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  await doM6(a, { instances: 2 });
  ok(await a('submitMission', { missionId: 'M6' }));
  await review(w, 'M6');
  assert.equal(await state(w, 'M7'), 'Open');
});

test('K16 V16 V20 Mission 6\'s group patterns are counts only: no figure, no name and no private line; only the coach writes the coach record', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  await doM6(a);
  const sub = ok(await a('submitMission', { missionId: 'M6' })).submission;
  refused(await a('saveCoachRecord', { submissionId: sub.id, checks: {} }), 'role');
  await review(w, 'M6', { status: 'Needs resubmission', checks: { five_hidden_costs_dated: 'fix' }, coachFeedback: 'H2 needs its date from the trip sheet.' });
  for (const who of ['asha', 'admin']) {
    const p = ok(await w.as(who)('patterns', { cohortId: 'coh_1', missionId: 'M6' }));
    assert.deepEqual(p.checks.filter(c => c.fix || c.flag).map(c => [c.name, c.fix, c.flag]), [['five_hidden_costs_dated', 1, 0]]);
    const text = JSON.stringify(p);
    for (const secret of ['1,200', '120000', '₹', 'Urgent orders', 'Order 4615', 'before the order is delivered', 'trip sheet', 'own_a', 'H2', 'Sales Coordinator'])
      assert.ok(!text.includes(secret), `patterns must not contain ${secret}`);
  }
});

test('R8 Mission 6 keeps R1 to R7: the resubmission fixes what the coach marked, within 7 days of the feedback', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  await through(w, 'M5');
  await doM6(a);
  ok(await a('submitMission', { missionId: 'M6' }));
  await review(w, 'M6', { status: 'Needs resubmission', checks: { moment_chosen_with_reason: 'fix' }, coachFeedback: 'Say why delivery is the moment, in facts.' });
  refused(await a('saveRecord', { recordId: 'M6-G', values: { energy_audit: audit() } }), 'rule', /^R7 .*Business Energy Audit was not marked/);
  ok(await a('saveRecord', { recordId: 'M6-E', values: { reason: 'The customer pays only after delivery, and returns are taken until then' } }));
  ok(await a('resubmitMission', { missionId: 'M6' }));
  await review(w, 'M6');
  assert.equal(await state(w, 'M6'), 'Confirmed');
});
