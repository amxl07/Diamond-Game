// Flags: shared and custom, scanned only where the spec says, never blocking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { scan } from '../src/engine/flags.js';
import { check } from '../src/engine/blocking.js';
import { CUSTOM } from '../src/engine/flags-custom/index.js';
import { fixture, M14, B3, B46 } from './fixtures.js';

const fireWith = (text, names) => {
  const v = fixture('B1L1');
  v.fires[0].what_happened = text;
  return scan(WORKSHEETS.B1L1, v, { privateNames: names }).filter(f => f.row === 0 && f.field === 'what_happened').map(f => f.key);
};

test('F2 every flag a Mission 1 to 4 or Bonus 3 to 6 field lists has a scanner', () => {
  for (const id of [...M14, ...B3, ...B46]) for (const f of WORKSHEETS[id].fields) for (const field of f.kind === 'row_table' ? f.columns : [f])
    for (const key of field.flags) if (key.startsWith('custom:')) assert.ok(CUSTOM[id].flags[key.slice(7)], `${id}.${field.name} ${key}`);
});

test('F2 a field not marked scan_for_flags is never scanned', () => {
  const v = fixture('B1L3');
  v.reflection = 'The lazy clerk lost ₹ 2 lakh'; // reflection is not scanned in B1L3
  assert.deepEqual(scan(WORKSHEETS.B1L3, v).filter(f => f.field === 'reflection'), []);
});

test('F2 a verdict word in what_happened is flagged', () => {
  assert.ok(fireWith('The clerk was careless with the dispatch date').includes('verdict_word'));
});

test('F3 "lazy" in the verbatim Pain Scan text and the first wording of a fire is not flagged, but money and names still are', () => {
  const v = fixture('B1L3');
  v.private_staff_names = 'Suresh';
  v.entries[0].verbatim_text = 'Suresh is lazy and it cost us ₹ 2 lakh';
  const keys = scan(WORKSHEETS.B1L3, v).filter(f => f.field === 'verbatim_text').map(f => f.key);
  assert.ok(!keys.includes('verdict_word'));
  assert.ok(keys.includes('money_figure') && keys.includes('private_name'));
  const fire = fixture('B1L1');
  fire.fires[0].original_complaint = 'Dispatch is lazy';
  assert.deepEqual(scan(WORKSHEETS.B1L1, fire), []);
});

test('F7 money figures are flagged: "₹ 2 lakh", "15 lakhs", "Rs 500", "2 crore"', () => {
  for (const text of ['It cost ₹ 2 lakh', 'A loss of 15 lakhs', 'We paid Rs 500 extra', 'Sales of 2 crore']) assert.ok(fireWith(text).includes('money_figure'), text);
  assert.ok(!fireWith('Order 4471 left on 12 November').includes('money_figure'));
});

test('F8 a private name is flagged as a whole word, ignoring case; part of a name and short entries are not', () => {
  assert.ok(fireWith('suresh sent the truck late', 'Suresh').includes('private_name'));
  assert.ok(fireWith('Kumar sent the truck late', 'Suresh Kumar').includes('private_name')); // each word of 3+ letters
  assert.ok(!fireWith('Sur sent the truck late', 'Suresh').includes('private_name'));
  assert.ok(!fireWith('Al sent the truck late', 'Al').includes('private_name'));
});

test('F8 names come from private_staff_names, the register (names_source) and the app', () => {
  const v = fixture('B1L2');
  v.business_in_scope = 'Suresh Kumar runs the packaging line'; // Suresh Kumar is name_private in register row 1
  assert.ok(scan(WORKSHEETS.B1L2, v).some(f => f.field === 'business_in_scope' && f.key === 'private_name'));
  v.business_in_scope = 'Anitha runs the packaging line';
  assert.ok(scan(WORKSHEETS.B1L2, v, { privateNames: ['Anitha'] }).some(f => f.key === 'private_name'));
});

test('F1 flags never block: every flag at once and the worksheet still passes', () => {
  const v = fixture('B1L1');
  v.private_staff_names = 'Suresh';
  v.fires = v.fires.map(r => ({ ...r, what_happened: 'Suresh had a bad attitude and was careless with ₹ 2 lakh', date_observed: 'usually' }));
  assert.ok(scan(WORKSHEETS.B1L1, v).length >= 15);
  assert.equal(check(WORKSHEETS.B1L1, v).ok, true);
});

test('V12 text in another language is accepted and not matched by the English word lists', () => {
  const v = fixture('B1L1');
  v.fires[0].what_happened = 'ഓർഡർ രണ്ട് ദിവസം വൈകി';
  assert.deepEqual(fireWith('ഓർഡർ രണ്ട് ദിവസം വൈകി'), []);
  assert.equal(check(WORKSHEETS.B1L1, v).ok, true);
});

// Text that sets off each custom flag. Every message it produces must be the client's, word for word: from the
// worksheet's custom_flags, or its other_ui_messages where the spec lists the messages there.
const TRIGGERS = {
  B1L1: { fact: 'He has a bad attitude about dates', datefact: 'last week' },
  B1L2: { func: 'Sales manager' },
  B1L3: { entry: 'Orders are unclear. We wait; the stakeholders are concerned' },
  B1L4: { code: 'S4-1', missing: 'We need training to improve this' },
  B1_D2V2: { anchor_draft: 'We need training to improve how my sales manager decides', issue: 'We should improve it', split: 'One thing. Another', code: 'X1', cid: 'Pair one' },
  B2L1: { anchor: 'We should fix it. Then ship', nosol: 'More training', flowname: 'The whole business' },
  B2L2: { datefact: 'usually', dateend: 'soon', handoff: 'He called the store', eventfact: 'The truck left late because we should train them. Then poor work' },
  B2L3: { datefact: 'usually', anchor: 'We fix it. Then', eid: 'E3', grp: 'Group one', pairreason: 'I felt angry and we should fix it', bsent: 'We need to fix it. Then More' },
  B2_D2V3: { oneevent: 'One. Two', versiona: 'Buy a CRM. Two. Three. Four', datefact: 'usually', q1: 'Mainly sales', q4: 'When it is probably done', transferred: 'The order', cond: 'If it feels big', rescuedef: 'When I help' },
  B2L5: { datefact: 'usually', nofix: 'We fix it', rescuedef: 'When I help' },
  B3L1: { dec: 'He asks for a discount', seat: 'Me, the owner' },
  B3L2: { oseat: 'Sales and accounts, mainly me', limit: 'A reasonable discount' },
  B3L3: { oowner: 'The owner' },
  B3_D2V4: { seat: 'The founder', limit: 'Whatever is reasonable', feeling: 'If it feels risky', oneseat: 'Sales or accounts', nexttime: 'Soon', oowner: 'Me' },
  B3L5: { datefact: 'last week', seat: 'My manager', feeling: 'If I am worried', overridedef: 'When I help' },
};

test('Every ported custom flag speaks in the client\'s words', () => {
  for (const id of M14) {
    const spec = [...WORKSHEETS[id].custom_flags.flatMap(f => f.messages), ...WORKSHEETS[id].other_ui_messages].sort((a, b) => b.length - a.length);
    for (const [key, fn] of Object.entries(CUSTOM[id].flags)) {
      const text = TRIGGERS[id][key];
      assert.ok(text, `${id} ${key} needs a trigger`);
      let out = fn(text);
      assert.ok(out, `${id} ${key} should flag "${text}"`);
      for (const m of spec) out = out.replace(m, '');
      assert.equal(out.trim(), '', `${id} ${key}: words not in the spec: "${out.trim()}"`);
    }
  }
});
