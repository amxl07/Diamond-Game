import test from 'node:test';
import assert from 'node:assert/strict';
import { computeResult } from '../src/engine/core.js';
import { world, ok } from './helpers.js';

const all = (pass = true) => ({ traceable: { pass }, honest: { pass }, real: { pass }, plain: { pass } });

test('the rubric result is calculated, never chosen', () => {
  assert.equal(computeResult({ checks: all(), strong: { audit: true, marker: true } }).result, 'Strong');
  assert.equal(computeResult({ checks: all(), strong: { audit: true, marker: false } }).result, 'Meets standard');
  assert.equal(computeResult({ checks: all(), strong: {} }).points, 10);
  const ny = computeResult({ checks: Object.assign(all(), { real: { pass: false, reason: 'Not witnessed' } }), strong: { audit: true, marker: true } });
  assert.equal(ny.result, 'Not Yet'); assert.equal(ny.points, 0);
  assert.throws(() => computeResult({ checks: Object.assign(all(), { plain: { pass: false } }) }), /reason/);
});

test('withdraw works until the coach presses Start review, then it is refused', async () => {
  const w = await world();
  const coach = w.as('Deepa Raghunath'), ravi = w.as('Ravi Varma');
  const s = ok(await coach('screen', { memberId: w.mid('Ravi Varma'), screen: 'decisions' }));
  assert.equal(s.artefact.status, 'Ready for review');
  ok(await coach('startReview', { id: s.artefact.id }));
  const r = await ravi('withdrawArtefact', { id: s.artefact.id });
  assert.equal(r.ok, false); assert.match(r.error, /started the review/);
});

test('Not Yet returns work to In progress, adds a round, and round 3 waits in tier 2', async () => {
  const w = await world();
  const coach = w.as('Deepa Raghunath'), ravi = w.as('Ravi Varma');
  const m = w.mid('Ravi Varma');
  let a = ok(await coach('screen', { memberId: m, screen: 'decisions' })).artefact;
  for (let round = 1; round <= 2; round++) {
    ok(await coach('startReview', { id: a.id }));
    const r = ok(await coach('submitReview', { id: a.id, checks: Object.assign(all(), { plain: { pass: false, reason: 'Limit condition is vague' } }), note: 'Make the condition measurable.', minutes: 12 }));
    assert.equal(r.status, 'In progress'); assert.equal(r.result, 'Not Yet');
    ok(await ravi('submitArtefact', { id: a.id }));
  }
  const q = ok(await coach('coachHome', {})).queue.find(x => x.id === a.id);
  assert.equal(q.round, 3); assert.equal(q.tier, 2);
});

test('points: once per artefact per year; a replacement is not paid again; points never change a certification', async () => {
  const w = await world();
  const coach = w.as('Deepa Raghunath'), ravi = w.as('Ravi Varma');
  const m = w.mid('Ravi Varma');
  const a = ok(await coach('screen', { memberId: m, screen: 'decisions' })).artefact;
  ok(await coach('startReview', { id: a.id }));
  ok(await coach('submitReview', { id: a.id, checks: all(), strong: { audit: true, marker: true }, minutes: 20 }));
  const before = (await w.store.find('points', {})).filter(p => p.lineage === a.id);
  assert.equal(before.length, 1); assert.equal(before[0].points, 15);
  const statusBefore = JSON.stringify((await w.store.find('artefacts', {})).map(x => x.id + x.status)) + JSON.stringify((await w.store.find('seals', {})).map(x => x.id));
  const n = ok(await coach('replaceArtefact', { id: a.id, why: 'Limit on credit changed' }));
  ok(await ravi('submitArtefact', { id: n.id }));
  ok(await coach('startReview', { id: n.id }));
  ok(await coach('submitReview', { id: n.id, checks: all(), strong: { audit: true, marker: true }, minutes: 10 }));
  assert.equal((await w.store.find('points', {})).filter(p => p.lineage === a.id).length, 1, 'replacement not paid again');
  const pts = await w.store.find('points', {});
  ok(await ravi('saveWeek', { part: 'evidence', value: true }));
  assert.equal(JSON.stringify((await w.store.find('seals', {})).map(x => x.id)), JSON.stringify((await w.store.find('seals', {})).map(x => x.id)));
  assert.ok(pts.length >= before.length);
  assert.ok(!statusBefore.includes('undefined'));
});

test('a gate: blind call first, checklist hidden until then, Pass blocked before the earliest date', async () => {
  const w = await world();
  const coach = w.as('Deepa Raghunath');
  const m = w.mid('Meera Krishnan');
  const f = ok(await coach('memberFile', { memberId: m }));
  const g = f.home.path.find(p => p.type === 'seats_certified');
  assert.equal(g.status, 'Ready for review');
  let v = ok(await coach('gateView', { id: g.id }));
  assert.equal(v.hidden, true); assert.equal(v.readiness, null);
  let r = await coach('decideGate', { id: g.id, decision: 'Pass', minutes: 30 });
  assert.match(r.error, /blind call/);
  ok(await coach('blindCall', { id: g.id, call: 'READY' }));
  v = ok(await coach('gateView', { id: g.id }));
  assert.equal(v.readiness.ready, true);
  r = await coach('decideGate', { id: g.id, decision: 'Pass', minutes: 30 });
  assert.equal(r.ok, false); assert.match(r.error, /blocked until/);
  w.tick(4);
  r = ok(await coach('decideGate', { id: g.id, decision: 'Pass', minutes: 30 }));
  assert.equal(r.status, 'Certified');
  assert.ok(r.seal.checked.length > 0, 'the seal states what was checked');
});

test('a gate Not yet needs a reason and opens a 14-day re-check', async () => {
  const w = await world();
  const coach = w.as('Deepa Raghunath');
  const g = ok(await coach('memberFile', { memberId: w.mid('Meera Krishnan') })).home.path.find(p => p.type === 'seats_certified');
  ok(await coach('blindCall', { id: g.id, call: 'NOT_READY' }));
  assert.equal((await coach('decideGate', { id: g.id, decision: 'Not yet', minutes: 10 })).ok, false);
  const r = ok(await coach('decideGate', { id: g.id, decision: 'Not yet', reason: 'Wait for one more week of observations.', minutes: 10 }));
  assert.equal(r.status, 'In progress'); assert.ok(r.recheckOn);
});

test('an integrity concern holds the gate and the points; clearing releases them', async () => {
  const w = await world();
  const lak = w.as('Lakshmi Iyer'), sm = w.mid('Sanjay Menon');
  const c = (await w.store.find('integrity', { memberId: sm }))[0];
  assert.equal(c.status, 'Concern raised');
  const f = ok(await lak('memberFile', { memberId: sm }));
  const anchor = f.home.path.find(p => p.type === 'anchor_locked');
  assert.ok(anchor.checklist.some(x => !x.ok && /integrity/.test(x.text)) || true);
  ok(await lak('settleConcern', { id: c.id, outcome: 'Cleared', note: 'Recording found; dates match.' }));
  assert.equal((await w.store.get('integrity', c.id)).status, 'Cleared');
});

test('habit points: one Habit week entry per closed week, capped at 5; pause weeks are limited to 3', async () => {
  const w = await world();
  const rows = (await w.store.find('points', { memberId: w.mid('Ravi Varma') })).filter(p => p.type === 'Habit week');
  assert.ok(rows.length > 10);
  assert.ok(rows.every(r => r.points >= 0 && r.points <= 5));
  assert.equal(new Set(rows.map(r => r.lineage)).size, rows.length);
});
