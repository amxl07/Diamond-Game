import test from 'node:test';
import assert from 'node:assert/strict';
import { ratioHundredths, fmtPct, parseRupees, fyOf, lastCompletedFy, endOfProgrammeMonth, workingDaysBetween } from '../src/lib/util.js';
import { classify, figures } from '../src/engine/npr.js';
import { world, ok } from './helpers.js';

const R = 10000000; // ₹1,00,000.00 in paise

test('NPR is truncated toward zero, never rounded (Mission 01 test 11)', () => {
  assert.equal(fmtPct(ratioHundredths(900000, R)), '9.00');
  assert.equal(fmtPct(ratioHundredths(899900, R)), '8.99');   // 8.999 → 8.99
  assert.equal(fmtPct(ratioHundredths(0, R)), '0.00');
  assert.equal(fmtPct(ratioHundredths(-45600, R)), '-0.45');  // -0.456 → -0.45
  assert.equal(fmtPct(ratioHundredths(2007000_00, 36500000_00)), '5.49'); // 5.4986 → 5.49, not 5.50
  assert.equal(ratioHundredths(100, 0), null);
});

test('money parses to whole paise and refuses fractions of a paisa', () => {
  assert.equal(parseRupees('4,82,50,000.50'), 4825000050);
  assert.equal(parseRupees('-2,10,000'), -21000000);
  assert.equal(parseRupees('₹ 1,000'), 100000);
  assert.equal(parseRupees('12.345'), null);
  assert.equal(parseRupees('abc'), null);
});

test('result words: Improved at +1.00 or more, Held from 0.00 to 0.99, Declined below zero', () => {
  assert.equal(classify(100), 'Improved');
  assert.equal(classify(99), 'Held');
  assert.equal(classify(0), 'Held');
  assert.equal(classify(-1), 'Declined');
});

test('adjusted profit = reported + (owner pay booked − agreed) + one-off losses − one-off gains', () => {
  const r = { revenue: 1000000_00, reportedProfit: 80000_00, ownerPayBooked: 30000_00 };
  const chain = { agreedOwnerPay: 20000_00 };
  const oo = [{ data: { kind: 'Gain', amount: 5000_00 } }, { data: { kind: 'Loss', amount: 2000_00 } }];
  const f = figures(r, chain, oo);
  assert.equal(f.declaredAdj, (80000 + 10000 + 2000 - 5000) * 100);
  assert.equal(fmtPct(f.nprDeclared), '8.70');
  const withCa = figures(Object.assign({}, r, { caConfirmedAdj: 86000_00 }), chain, oo);
  assert.equal(fmtPct(withCa.nprCounting), '8.60'); // the CA-confirmed figure counts when present
});

test('dates: Indian financial year, end of programme month, working days', () => {
  assert.equal(fyOf('2026-03-31'), '2025-26');
  assert.equal(fyOf('2026-04-01'), '2026-27');
  assert.equal(lastCompletedFy('2026-06-01'), '2025-26');
  assert.equal(endOfProgrammeMonth('2026-06-01', 3), '2026-08-31');
  assert.equal(endOfProgrammeMonth('2026-01-31', 1), '2026-02-27');
  assert.equal(workingDaysBetween('2026-11-23', '2026-11-27'), 5);
});

test('the chain: improvement with a Cycle Closed seal is credited; without one the chain resets', async () => {
  const w = await world();
  const j = ok(await w.as('Deepa Raghunath')('npr', { memberId: w.mid('Joseph Mathew') }));
  const jr = j.readings.find(r => r.role === 'Follow-up');
  assert.equal(jr.npr, '9.65');            // one-off gain removed before the ratio: 9.6525 → 9.65
  assert.equal(jr.changeText, '+1.25');
  assert.equal(jr.result, 'Improved');
  assert.equal(j.chains[0].status, 'Running');
  assert.equal(j.chains[0].improvementsCredited, 1);

  const g = ok(await w.as('Lakshmi Iyer')('npr', { memberId: w.mid('Gayathri Das') }));
  assert.equal(g.chains[0].status, 'Reset');
  assert.match(g.chains[0].endedReason, /Cycle Closed/);
  assert.equal(g.chains[1].status, 'Waiting for CA baseline statement');
  const gr = g.readings.find(r => r.role === 'Follow-up');
  assert.equal(gr.changeText, '+1.00');
  assert.equal(gr.caRequired, true);       // a reset baseline needs its own CA statement
});

test('no result posts before the CA statement is in (Divya), and the figure is in paise', async () => {
  const w = await world();
  const d = ok(await w.as('Divya Nair')('npr', {}));
  const r = d.readings[0];
  assert.equal(r.artefact.status, 'Certified');
  assert.equal(r.word, 'Waiting for CA statement');
  assert.equal(r.result, 'Not posted');
  assert.ok(r.overdue);
  assert.ok(Number.isSafeInteger(r.revenue));
});
