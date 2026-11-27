// The acceptance tests from Mission 01, Phase 4. Each must pass before real member data goes in.
// On Catalyst, run tests 1–8 again against the deployed function with real test logins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackend } from '../src/backend.js';
import { pdfBase64 } from '../src/lib/pdf.js';
import { world, ok } from './helpers.js';

const refused = r => assert.equal(r.ok, false, 'expected a refusal but got data');

test('1. Member A cannot see Member B’s data', async () => {
  const w = await world();
  const a = w.as('Ravi Varma'), bId = w.mid('Divya Nair');
  const bArt = (await w.store.find('artefacts', { memberId: bId }))[0];
  const bItem = (await w.store.find('items', { memberId: bId }))[0];
  const bFile = (await w.store.find('files', { memberId: bId }))[0];
  refused(await a('screen', { memberId: bId, screen: 'goal' }).then(r => (r.ok && r.data.items.some(i => i.id === bItem.id) ? r : { ok: false })));
  refused(await a('saveItem', { type: 'goal', id: bItem.id, data: {} }));
  refused(await a('submitArtefact', { id: bArt.id }));
  refused(await a('withdrawArtefact', { id: bArt.id }));
  refused(await a('openFile', { id: bFile.id }));
  refused(await a('addNote', { itemId: bItem.id, text: 'x' }));
  const n = ok(await a('npr', { memberId: bId }));                 // members always get their own record
  assert.equal(n.member.id, w.mid('Ravi Varma'));
  refused(await a('memberFile', { memberId: bId }));
  refused(await w.B.call('home', null, {}));                        // no sign-in at all
});

test('2. A coach sees only the members assigned to them', async () => {
  const w = await world();
  const lak = w.as('Lakshmi Iyer'), ravi = w.mid('Ravi Varma');
  refused(await lak('memberFile', { memberId: ravi }));
  refused(await lak('npr', { memberId: ravi }));
  refused(await lak('screen', { memberId: ravi, screen: 'interviews' }));
  const a = (await w.store.find('artefacts', { memberId: ravi })).find(x => x.status === 'Ready for review');
  refused(await lak('startReview', { id: a.id }));
  refused(await lak('reviewView', { id: a.id }));
  const mine = new Set(['Sanjay Menon', 'Gayathri Das']);
  const h = ok(await lak('coachHome', {}));
  assert.ok(h.queue.every(q => mine.has(q.member)));
  assert.deepEqual(ok(await lak('readinessTable', {})).rows.map(r => r.name).sort(), [...mine].sort());
  ok(await w.as('Deepa Raghunath')('memberFile', { memberId: ravi })); // control: the assigned coach can
});

test('3. A Cluster partner cannot open a financial row or file, even with a direct link', async () => {
  const w = await world();
  const p = w.as('Thomas Kurian'), ravi = w.mid('Ravi Varma');
  const r = await p('npr', { memberId: ravi }); refused(r);
  const fin = (await w.store.find('files', { memberId: ravi })).find(f => f.tier === 'financial');
  const f = await p('openFile', { id: fin.id }); refused(f); assert.equal(f.code, 'wall');
  refused(await p('screen', { memberId: ravi, screen: 'goal' }));
  refused(await p('screen', { memberId: ravi, screen: 'costs' }));
  const home = ok(await p('partnerHome', {}));
  assert.ok(!/₹|revenue|profit|\d+\.\d\d%/i.test(JSON.stringify(home.cards)), 'summary cards carry no figures');
  assert.ok(!JSON.stringify(home.cards).includes('Suresh'), 'no staff names on summary cards');
});

test('4. The CA upload endpoint reads nothing, rejects bad codes and files, and slows repeated tries', async () => {
  const w = await world();
  const r = (await w.store.find('readings', {})).find(x => x.caCodeActive && x.status === 'Active');
  const m = await w.store.get('members', r.memberId);
  const file = { name: 's.pdf', type: 'application/pdf', size: 900, data: pdfBase64([{ t: 'p', text: 'statement' }]) };
  const base = { file, basis: 'Audited accounts', statementDate: '2026-11-20', membershipNo: '212345', caName: 'Test CA', confirm: true };
  const good = await w.B.call('caUpload', null, Object.assign({ code: r.caCode }, base));
  ok(good);
  const txt = JSON.stringify(good);
  assert.ok(!txt.includes(m.name) && !txt.includes(m.business) && !txt.includes(r.fy), 'the answer reveals nothing about the business');
  refused(await w.B.call('caUpload', null, Object.assign({ code: r.caCode }, base)));                      // used code
  refused(await w.B.call('caUpload', null, Object.assign({ code: 'CA-ZZZZ-ZZZZ' }, base)));               // wrong code
  w.tick(1);
  refused(await w.B.call('caUpload', null, Object.assign({}, base, { code: r.caCode, file: { name: 'a.txt', type: 'text/plain', size: 5, data: 'aGVsbG8=' } })));
  refused(await w.B.call('caUpload', null, Object.assign({}, base, { code: r.caCode, file: Object.assign({}, file, { data: 'aGVsbG8gd29ybGQ=' }) })));
  refused(await w.B.call('caUpload', null, Object.assign({}, base, { code: r.caCode, file: Object.assign({}, file, { size: 50 * 1048576 }) })));
  for (let i = 0; i < 5; i++) await w.B.call('caUpload', null, Object.assign({ code: 'CA-AAAA-AAA' + i }, base));
  const slow = await w.B.call('caUpload', null, Object.assign({ code: 'CA-AAAA-AAAA' }, base));
  assert.equal(slow.code, 'rate'); assert.match(slow.error, /Too many tries/);
  const unmatched = (await w.store.find('caStatements', {})).filter(s => s.status === 'Unmatched');
  assert.ok(unmatched.length >= 2, 'unmatched statements wait in the Admin holding list');
});

test('5. No role, including Admin, can set a status by hand', async () => {
  const w = await world();
  const a = (await w.store.find('artefacts', {})).find(x => x.status === 'Ready for review');
  for (const who of ['Ravi Varma', 'Deepa Raghunath', 'Thomas Kurian', 'Deepa Raghunath (Admin)']) {
    for (const fn of ['setStatus', 'updateArtefact', 'certify', 'issueSeal', 'setGateStatus']) {
      const r = await w.as(who)(fn, { id: a.id, status: 'Certified' });
      assert.equal(r.code, 'nofn', who + ' ' + fn);
    }
  }
  refused(await w.as('Deepa Raghunath (Admin)')('submitReview', { id: a.id }));
  refused(await w.as('Deepa Raghunath (Admin)')('decideGate', { id: 'x', decision: 'Pass' }));
  refused(await w.as('Thomas Kurian')('submitReview', { id: a.id }));
  refused(await w.as('Ravi Varma')('submitReview', { id: a.id }));
  const g = (await w.store.find('gates', {}))[0];
  refused(await w.as('Deepa Raghunath (Admin)')('setSetting', { key: 'status', value: 'Certified', reason: 'test' }));
  assert.equal((await w.store.get('artefacts', a.id)).status, 'Ready for review');
  assert.ok(g);
});

test('6. No role can delete anything', async () => {
  const w = await world();
  assert.ok(!w.B.functions().some(f => /delete|remove|purge|drop|destroy|erase|wipe/i.test(f)), 'no delete function exists');
  for (const who of ['Ravi Varma', 'Deepa Raghunath', 'Thomas Kurian', 'Deepa Raghunath (Admin)'])
    for (const fn of ['deleteMember', 'deleteItem', 'deleteFile', 'deleteUser', 'removeReading']) assert.equal((await w.as(who)(fn, { id: 'x' })).code, 'nofn');
  const store = w.store;
  assert.equal(typeof store.delete, 'undefined', 'the store interface has no delete');
  const ravi = w.as('Ravi Varma'), coach = w.as('Deepa Raghunath');
  const before = (await store.find('items', {})).length;
  const iv = (await store.find('items', { memberId: w.mid('Divya Nair'), type: 'interview' }))[0];
  ok(await w.as('Divya Nair')('replaceItem', { id: iv.id, reason: 'Wrong function recorded' }));
  assert.equal((await store.find('items', {})).length, before, 'replacing keeps the old row');
  assert.equal((await store.get('items', iv.id)).status, 'Superseded');
  assert.ok(ravi && coach);
});

test('7. The data store cannot be read directly, bypassing the functions', async () => {
  const w = await world();
  assert.deepEqual(Object.keys(w.B).sort(), ['call', 'functions', 'today', 'userByEmail']);
  assert.ok(!w.B.functions().some(f => /^(query|raw|sql|select|dump|table|getTable|read)$/i.test(f)));
  const b = createBackend({ store: w.store, blobs: w.blobs });
  assert.equal(b.store, undefined);
});

test('8. The cohort board shows no private data', async () => {
  const w = await world();
  const board = ok(await w.as('Ravi Varma')('board', {}));
  const txt = JSON.stringify(board);
  assert.ok(board.rows.every(r => Object.keys(r).sort().join(',') === 'me,name,rank,total'), 'only name, rank and total');
  const members = await w.store.find('members', {});
  for (const m of members.filter(m => m.consent.leaderboard !== 'Yes')) assert.ok(!txt.includes(m.name), m.name + ' shown without consent');
  assert.ok(!/₹|%|\.pdf/.test(txt));
  refused(await w.as('Thomas Kurian')('board', {})); // a partner has no leaderboard entry access
});

test('9. The member home carries what the phone screen needs and no more than three attention lines', async () => {
  const w = await world();
  const h = ok(await w.as('Divya Nair')('home', {}));
  assert.ok(h.attention.length <= 3 && h.attention.length >= 2);
  assert.equal(h.path.length, 7);
  assert.ok(h.nextGate && h.nextGate.checklist.length);
  assert.ok(h.week && h.week.bandwidthQuestions.length === 3);
  assert.ok(JSON.stringify(h).length < 60000, 'home payload stays small for phones');
  const j = ok(await w.as('Joseph Mathew')('home', {}));
  assert.equal(j.path.length, 6, 'years 2 and 3 have six seals');
});

test('10. Points never change any certification or seal', async () => {
  const w = await world();
  const snap = async () => JSON.stringify({ a: (await w.store.find('artefacts', {})).map(x => x.id + x.status), s: (await w.store.find('seals', {})).map(x => x.id), g: (await w.store.find('gates', {})).map(x => x.id + x.status) });
  const before = await snap(), pts = (await w.store.find('points', {})).length;
  ok(await w.as('Ravi Varma')('saveWeek', { part: 'evidence', value: true }));
  ok(await w.as('Deepa Raghunath (Admin)')('dailyJob', {}));
  w.tick(7);
  ok(await w.as('Deepa Raghunath (Admin)')('dailyJob', {}));
  assert.ok((await w.store.find('points', {})).length > pts, 'habit weeks were written');
  assert.equal(await snap(), before, 'no certification, seal or gate moved');
  assert.ok(!w.B.functions().some(f => /^(setPoints|addPoints|awardPoints|editPoints)$/.test(f)), 'nothing sets points directly');
});
