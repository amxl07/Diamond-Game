// Password sign-in: Admin makes a one-time link, the person sets a password with it, and only that password signs in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, ok } from './helpers.js';

const ADMIN = 'Deepa Raghunath (Admin)';
const code = r => (r.ok ? 'ok' : r.code);

test('a sign-in link sets a password once, and only that password signs in', async () => {
  const w = await world();
  const ravi = w.uid('Ravi Varma'), email = (await w.store.get('users', ravi)).email;
  assert.equal(code(await w.as('Deepa Raghunath')('passwordLink', { userId: ravi })), 'role');
  const token = ok(await w.as(ADMIN)('passwordLink', { userId: ravi })).path.split('/').pop();

  assert.equal(code(await w.B.call('signIn', null, { email, password: 'correct horse battery' })), 'auth'); // no password yet
  assert.equal(code(await w.B.call('setPassword', null, { token, password: 'short' })), 'input');
  assert.equal(ok(await w.B.call('setPassword', null, { token, password: 'correct horse battery' })).userId, ravi);
  assert.equal(code(await w.B.call('setPassword', null, { token, password: 'another password' })), 'auth'); // works once

  assert.equal(ok(await w.B.call('signIn', null, { email: ' ' + email.toUpperCase(), password: 'correct horse battery' })).userId, ravi);
  assert.equal(code(await w.B.call('signIn', null, { email, password: 'wrong password' })), 'auth');
  assert.equal(code(await w.B.call('signIn', null, { email: 'nobody@example.com', password: 'correct horse battery' })), 'auth');

  // No function hands credentials out, and the export leaves them out.
  const exported = JSON.parse(ok(await w.as(ADMIN)('exportData', {})).json);
  assert.ok(!('credentials' in exported));
  assert.ok(!JSON.stringify(ok(await w.as(ADMIN)('people', {}))).includes('hash'));
});

test('five wrong passwords lock the email for 15 minutes, and links expire after 7 days', async () => {
  const w = await world();
  const arjun = w.uid('Arjun Pillai'), email = (await w.store.get('users', arjun)).email;
  const token = ok(await w.as(ADMIN)('passwordLink', { userId: arjun })).path.split('/').pop();
  ok(await w.B.call('setPassword', null, { token, password: 'a good long password' }));
  for (let i = 0; i < 5; i++) assert.equal(code(await w.B.call('signIn', null, { email, password: 'wrong ' + i })), 'auth');
  assert.equal(code(await w.B.call('signIn', null, { email, password: 'a good long password' })), 'rate');
  w.tick(1 / 24); // an hour later
  assert.equal(ok(await w.B.call('signIn', null, { email, password: 'a good long password' })).userId, arjun);

  const old = ok(await w.as(ADMIN)('passwordLink', { userId: arjun })).path.split('/').pop();
  const fresh = ok(await w.as(ADMIN)('passwordLink', { userId: arjun })).path.split('/').pop();
  assert.equal(code(await w.B.call('setPassword', null, { token: old, password: 'replaced by a new link' })), 'auth');
  w.tick(8);
  assert.equal(code(await w.B.call('setPassword', null, { token: fresh, password: 'too late for this one' })), 'auth');
});
