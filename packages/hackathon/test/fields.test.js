// Field kinds: what the app accepts and how it stores it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECORDS } from '../src/config/generated/records.js';
import { WORKSHEETS } from '../src/config/generated/worksheets.js';
import { normalise, YES_NO, isYes, isNo } from '../src/engine/fields.js';

const field = (record, name) => RECORDS.find(r => r.record === record).fields.find(f => f.name === name);
const value = (f, raw) => { const r = normalise(f, raw); assert.ok(r.ok, r.error); return r.value; };
const refused = (f, raw) => assert.equal(normalise(f, raw).ok, false, JSON.stringify(raw));

test('G15 every Yes/No answer in the Mission records has a mapping', () => {
  for (const r of RECORDS) for (const f of r.fields.filter(f => f.kind === 'yes_no')) for (const c of f.choices) assert.ok(c in YES_NO, `${r.record}.${f.name}: ${c}`);
});

test('G15 Yes/No maps by the words: "No" is the passing answer for the Anchor mistakes and costs or margins', () => {
  const mistake = field('M2-F', 'mistake_too_broad'), costs = field('M4-A', 'touches_costs_or_margins');
  assert.deepEqual(mistake.choices, ['No', 'Yes']); // "No" first: a positional mapping would get it backwards
  assert.equal(value(mistake, 'No'), false);
  assert.equal(value(costs, 'Yes'), true);
  assert.equal(value(field('M1-A', 'verdict_words_removed'), 'Not yet'), false);
  assert.equal(value(field('M1-D1', 'recording_used'), 'Written notes only'), false);
  assert.equal(value(field('M3-A', 'flow_chosen_by_urgency'), 'Yes, at least partly it is urgency'), true);
  assert.equal(value(field('M3-B', 'differs_from_order_1'), 'Not applicable (this is order 1)'), null);
  assert.equal(value(mistake, false), false); // the app's own booleans pass through
  refused(mistake, 'Maybe');
  assert.ok(isYes('Yes') && isYes(true) && isNo('Not yet') && isNo(false) && !isNo(null));
});

test('A6 dates are real calendar dates, and "not proven" only where the Mission allows it (M3-C real date)', () => {
  const observed = field('M1-A', 'date_observed'), real = field('M3-C', 'real_date');
  assert.equal(value(observed, '2026-11-12'), '2026-11-12');
  refused(observed, '2026-02-30');
  refused(observed, '12/11/2026');
  refused(observed, 'last week');
  refused(observed, 'not proven');
  assert.equal(real.not_proven, true);
  assert.equal(value(real, 'Not proven'), 'not proven');
});

test('A5 the stage list is the six stages only', () => {
  const stage = field('M3-C', 'stage');
  assert.deepEqual(stage.choices, ['Enquiry', 'Quotation', 'Approval', 'Delivery', 'Invoicing', 'Payment']);
  for (const [r, n] of [['M3-D', 'stage'], ['M4-B', 'step'], ['M4-C', 'from_step'], ['M4-C', 'to_step'], ['M4-E', 'step']]) refused(field(r, n), 'Other step');
  assert.equal(value(stage, 'Payment'), 'Payment');
});

test('DEC-5 stakes takes several answers, in the list\'s order, each once', () => {
  const stakes = field('M2-A', 'stakes');
  assert.deepEqual(value(stakes, ['Money', 'Time', 'Money']), ['Time', 'Money']);
  refused(stakes, ['More than one of these']);
  refused(stakes, 'Time');
});

test('Numbers are whole and in range', () => {
  const scan = field('M1-E', 'scan_no'), intensity = field('M2-A', 'intensity');
  assert.equal(value(scan, '2'), 2);
  for (const bad of [0, 4, 1.5, 'two']) refused(scan, bad);
  assert.equal(intensity.choices, null); // the worksheet's "1" to "10" list became a range
  assert.equal(value(intensity, 10), 10);
  refused(intensity, 11);
});

test('V12 text in any language is kept exactly as typed', () => {
  const text = '  ഓർഡർ രണ്ട് ദിവസം വൈകി  ';
  assert.equal(value(field('M1-A', 'what_happened'), text), text);
  refused(field('M1-A', 'what_happened'), 42);
});

test('Empty values are allowed here; blocking.js decides what is required', () => {
  for (const raw of [undefined, null, '', '   ', []]) assert.equal(value(field('M1-A', 'what_happened'), raw), null);
  assert.equal(value(field('M1-E', 'consent_recorded'), undefined), false);
});

test('Row tables check every cell and keep rows in order', () => {
  const fires = WORKSHEETS.B1L1.fields.find(f => f.name === 'fires');
  const row = { original_complaint: 'Dispatch is late', verdict_words_removed: 'Yes' };
  assert.deepEqual(value(fires, [row, {}]), [row, {}]);
  assert.match(normalise(fires, [{ verdict_words_removed: 'Maybe' }]).error, /^Fire 1, I crossed out/);
  assert.match(normalise(fires, Array(6).fill(row)).error, /5 at most/);
});

test('Links and link lists hold record ids', () => {
  assert.equal(value(field('M4-D', 'seat_holder_ref'), 'rec_123'), 'rec_123');
  assert.deepEqual(value(field('M3-G', 'evidence_links'), ['rec_1', 'rec_2', 'rec_1']), ['rec_1', 'rec_2']);
  refused(field('M3-G', 'evidence_links'), 'rec_1');
});
