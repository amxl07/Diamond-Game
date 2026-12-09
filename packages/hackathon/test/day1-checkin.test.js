// Day 1 carry-in (HK-4, HK-24), the Day 1 items Mission 1 shows (P2), and the weekly check-in (HK-1, HK-28).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { world, ok, refused, checkinsOn } from './world.js';
import { doM1 } from './journey.js';
import { baselineProfileFile } from '../src/seed/demo-cohort.js';

const file = (fields = {}, extra = {}) => { const f = baselineProfileFile(); return { ...f, ...extra, fields: { ...f.fields, ...fields } }; };

test('HK-4 a flagship worksheet file imports: its id and version are checked, its fields mapped and its open flags kept', async () => {
  const w = await world(), a = w.as('a');
  const flags = [{ field: 'habits', key: 'verdict_word', message: 'A verdict word.' }];
  const out = ok(await a('importDay1', { file: file({ npr_percent: 55 }, { flags_open: flags }) }));
  assert.deepEqual([out.worksheetId, out.source, out.version, out.exportedAt], ['D1V3', 'import', '1.0', '2026-11-01T18:30:00+05:30']);
  assert.deepEqual([out.data.owner_only_fires, out.data.owner_overrides_total, out.data.count_basis], [9, 6, 'Counted from my week of notes']);
  assert.deepEqual([out.data.revenue_reported, out.data.costs_reported], [420000000, 378000000], 'money in whole paise');
  assert.equal(out.data.npr_percent, 10, 'the app recalculates the reported NPR: (42 lakh - 37.8 lakh) / 42 lakh');
  assert.deepEqual(out.flagsOpen, flags);
  ok(await a('importDay1', { file: JSON.stringify(file({ owner_only_fires: 7, unknown_field: 'kept out' })) }), 'the file may come as text');
  const day1 = ok(await a('getDay1', {}));
  assert.equal(day1.worksheets.find(x => x.worksheetId === 'D1V3').latest.data.owner_only_fires, 7, 'the latest file is used');
  assert.equal((await w.store.find('hk_day1', { ownerId: 'own_a' })).length, 2, 'and the earlier one stays');
  assert.ok(!('unknown_field' in day1.worksheets.find(x => x.worksheetId === 'D1V3').latest.data));

  refused(await a('importDay1', { file: file({}, { worksheet_id: 'B1L1' }) }), 'input', /^HK-4 Foundation takes the D1V1, D1V3, D1V4, D1V5, D2V1 worksheets\. This is B1L1/);
  refused(await a('importDay1', { file: file({}, { version: '2.0' }) }), 'input', /^HK-24 This file is from worksheet version 2\.0/);
  refused(await a('importDay1', { file: 'not json' }), 'input', /This is not a worksheet file/);
  refused(await a('importDay1', { file: { worksheet_id: 'D1V3', version: '1.0' } }), 'input', /This is not a worksheet file/);
  refused(await a('importDay1', { file: file({ owner_only_fires: -2 }) }), 'input', /^Baseline Profile, Owner-only fires this week: A whole number, 0 or more/);
  refused(await a('importDay1', { file: file({ revenue_reported: '12.345' }) }), 'input', /Revenue as reported \(private\): a figure in rupees/);
  refused(await w.as('asha')('importDay1', { ownerId: 'own_a', file: file() }), 'role');
});

test('HK-4 the owner may type Day 1 items instead; typed text is flagged, never blocked (F1)', async () => {
  const w = await world(), a = w.as('a');
  const typed = ok(await a('saveDay1', { worksheetId: 'D1V3', values: { owner_only_fires: 4, npr_percent: 12.5 } }));
  assert.deepEqual([typed.source, typed.data.owner_only_fires, typed.data.npr_percent], ['typed', 4, 12.5], 'an NPR typed alone is kept');
  const more = ok(await a('saveDay1', { worksheetId: 'D1V3', values: { owner_overrides_total: 2, strengths: 'We close ₹ 2 lakh of orders a week' } }));
  assert.deepEqual([more.data.owner_only_fires, more.data.owner_overrides_total], [4, 2], 'added to what was there');
  assert.deepEqual(more.flagsOpen.map(f => [f.field, f.key]), [['strengths', 'money_figure']]);
  const skills = ok(await a('saveDay1', { worksheetId: 'D2V1', values: Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [`s${i}_rating`, String(i % 5 + 1)])) }));
  assert.equal(skills.data.total_score, 2 + 3 + 4 + 5 + 1 + 2);
  refused(await a('saveDay1', { worksheetId: 'D1V3', values: { count_basis: 'Guessed' } }), 'input', /How I counted: Choose one of the listed answers/);
  refused(await a('saveDay1', { worksheetId: 'D3V1', values: {} }), 'input', /^HK-4 /);
});

test('V2 HK-12 the admin sees Day 1 inputs without the private figures, and the view is logged', async () => {
  const w = await world(), a = w.as('a');
  ok(await a('importDay1', { file: file() }));
  const seen = ok(await w.as('admin')('getDay1', { ownerId: 'own_a' })).worksheets.find(x => x.worksheetId === 'D1V3').latest.data;
  assert.deepEqual(['revenue_reported', 'costs_reported', 'benchmark_name'].filter(k => k in seen), []);
  assert.equal(seen.npr_percent, 10);
  assert.ok((await w.store.find('hk_view_log', { userId: 'u_admin' })).some(v => v.what === 'Opened the Foundation inputs'));
  const coach = ok(await w.as('asha')('getDay1', { ownerId: 'own_a' })).worksheets.find(x => x.worksheetId === 'D1V3').latest.data;
  assert.equal(coach.revenue_reported, 420000000, 'the coach sees private fields (V8)');
  refused(await w.as('ben')('getDay1', { ownerId: 'own_a' }), 'assign');
});

test('P2 Mission 1 shows which of the three Day 1 items exist, and never blocks (no baseline scores since HK-55)', async () => {
  const w = await world({ fresh: true }), a = w.as('a');
  const m1 = ok(await a('getMission', { missionId: 'M1' }));
  assert.deepEqual(m1.day1.missing, ['npr', 'fires', 'overrides']);
  assert.deepEqual(m1.day1.items.map(i => i.label), ['Reported NPR', 'Owner-only fires this week', 'Owner overrides this week']);
  assert.equal(m1.day1.note, 'If something is missing, add it now.');
  assert.deepEqual(ok(await a('home')).day1.missing, ['npr', 'fires', 'overrides']);
  await doM1(a);
  ok(await a('submitMission', { missionId: 'M1' }), 'a missing Day 1 item does not block');
  ok(await a('importDay1', { file: file() }));
  assert.deepEqual(ok(await a('getMission', { missionId: 'M1' })).day1.missing, []);
  assert.equal(ok(await a('getMission', { missionId: 'M2' })).day1, undefined, 'shown on Mission 1 only');
});

test('HK-1 the weekly check-in: one per programme week, whole counts, the slot kept 0 to 7 days, and a corrected week keeps its history', checkinsOn(async () => {
  const w = await world(), a = w.as('a'); // cohort 1 starts on 30 November 2026; today is 4 December
  const values = { firesThisWeek: 2, overridesThisWeek: 1, slotDaysKept: 4, needFromCoach: 'Help me name the bottleneck' };
  const first = ok(await a('saveCheckin', { weekStart: '2026-11-30', ...values }));
  assert.deepEqual([first.weekStart, first.slotDaysKept, first.needFromCoach], ['2026-11-30', 4, 'Help me name the bottleneck']);
  refused(await a('saveCheckin', { weekStart: '2026-12-01', ...values }), 'input', /^HK-1 A check-in is for one programme week\. Weeks start on 2026-11-30 and every 7 days after\./);
  refused(await a('saveCheckin', { weekStart: '2026-12-07', ...values }), 'input', /^HK-1 That week has not started yet/);
  refused(await a('saveCheckin', { weekStart: '2026-11-30', ...values, slotDaysKept: 8 }), 'input', /^HK-1 Days I kept my 20-minute slot: a whole number from 0 to 7/);
  refused(await a('saveCheckin', { weekStart: '2026-11-30', ...values, firesThisWeek: 1.5 }), 'input', /^HK-1 Owner-only fires this week/);
  const again = ok(await a('saveCheckin', { weekStart: '2026-11-30', ...values, firesThisWeek: 3, needFromCoach: 'Suresh needs ₹ 5,000 for a printer' }));
  assert.equal(again.firesThisWeek, 3);
  assert.deepEqual(again.history.map(h => h.firesThisWeek), [2], 'nothing is deleted');
  assert.deepEqual(again.needFlags.map(f => f.key), ['money_figure']);
  assert.equal((await w.store.find('hk_checkins', { ownerId: 'own_a' })).length, 1);
  refused(await w.as('asha')('saveCheckin', { ownerId: 'own_a', weekStart: '2026-11-30', ...values }), 'role');
  assert.equal(ok(await w.as('asha')('getCheckins', { ownerId: 'own_a' })).checkins.length, 1);
}));

test('HK-1 two missed check-ins in a row raise a coach alert', checkinsOn(async () => {
  const w = await world(), a = w.as('a'), alert = async () => ok(await w.as('asha')('owners')).find(o => o.ownerId === 'own_a').checkinAlert;
  const values = { firesThisWeek: 2, overridesThisWeek: 1, slotDaysKept: 4 };
  assert.equal(await alert(), false, 'no week has ended yet');
  w.tick(3); // 7 December: the week of 30 November has ended
  assert.deepEqual(ok(await a('getCheckins', {})).missed, ['2026-11-30']);
  assert.equal(await alert(), false, 'one missed week');
  w.tick(7); // 14 December: two weeks ended, both missed
  assert.equal(await alert(), true);
  ok(await a('saveCheckin', { weekStart: '2026-12-07', ...values }));
  assert.equal(await alert(), false, 'a late check-in clears it');
  assert.deepEqual(ok(await a('home')).checkins.missed, ['2026-11-30']);
}));

test('HK-1 switched off (9 December 2026): saving is refused, no week is missed, nothing alerts, and earlier check-ins are kept', async () => {
  const w = await world(), a = w.as('a');
  await checkinsOn(async () => ok(await a('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 2, overridesThisWeek: 1, slotDaysKept: 4 })))();
  refused(await a('saveCheckin', { weekStart: '2026-11-30', firesThisWeek: 2, overridesThisWeek: 1, slotDaysKept: 4 }), 'rule', /^HK-1 The weekly check-in is switched off/);
  w.tick(17); // 21 December: two whole weeks ended with no check-in
  const s = ok(await a('home')).checkins;
  assert.deepEqual([s.enabled, s.missed, s.alert, s.checkins.length], [false, [], false, 1]);
  assert.equal(ok(await w.as('asha')('owners')).find(o => o.ownerId === 'own_a').checkinAlert, false);
});
