// Functions added for the web app: who am I, the steps overview, and linked-field options.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, ok } from './helpers.js';

test('me returns only the caller, and needs a sign-in', async () => {
  const w = await world();
  const me = ok(await w.as('Ravi Varma')('me', {}));
  assert.equal(me.role, 'member');
  assert.equal(me.memberId, w.mid('Ravi Varma'));
  const anon = await w.B.call('me', null, {});
  assert.equal(anon.ok, false);
  assert.equal(anon.code, 'auth');
});

test('steps lists all seven steps with the state of each screen', async () => {
  const w = await world();
  const steps = ok(await w.as('Ravi Varma')('steps', {}));
  assert.equal(steps.length, 7);
  const p1 = steps.find(s => s.step.id === 'P1');
  assert.deepEqual(p1.screens.map(s => s.id), ['interviews', 'contradictions', 'anchor']);
  assert.equal(p1.screens[0].artefact.status, 'Certified');
  assert.equal((await w.as('Deepa Raghunath')('steps', {})).code, 'role');
  // Year 2: Orientation stays with year 1, where the Goal Card and Number Declared seal were earned
  const y2 = ok(await w.as('Joseph Mathew')('steps', {}));
  assert.match(y2[0].engagement, /^Year 1/);
  assert.match(y2[1].engagement, /^Year 2/);
});

test('linked-field options come from the member’s own engagement only', async () => {
  const w = await world();
  const d = ok(await w.as('Ravi Varma')('screen', { screen: 'contradictions' }));
  assert.ok(d.lists.refs.statement.length > 0);
  const own = new Set((await w.store.find('items', { memberId: w.mid('Ravi Varma'), type: 'statement' })).map(i => i.id));
  for (const o of d.lists.refs.statement) assert.ok(own.has(o.id));
  const loops = ok(await w.as('Ravi Varma')('screen', { screen: 'loops' }));
  assert.ok('leak' in loops.lists.refs);
});
