// Day 1 carry-in (HK-4): the answers an owner gave on the flagship worksheets D1V1, D1V3, D1V4, D1V5 and D2V1 come
// into the app as the JSON file each worksheet exports, or typed. P2 shows on Mission 1 which of the four Day 1
// items exist, and never blocks.
//
//   hk_day1: { ownerId, cohortId, worksheetId, data, flagsOpen, source ('import' or 'typed'), version, exportedAt,
//              savedAt, by }
//
// HK-24: every save is a new row and the latest per worksheet is the one used; earlier rows stay. Money is kept in
// whole paise. The app recalculates what the worksheet calculates (reported NPR, the skills total).
import { refuse, parseRupees } from '@diamond/core/lib/util.js';
import { WORKSHEETS } from '../config/generated/worksheets.js';
import { DAY1 } from '../config/programme.js';
import { setting } from '../config/settings.js';
import { normalise, filled } from './fields.js';
import { scan } from './flags.js';
import { nowIso, seesPrivate } from './access.js';
import { privateNames, touch } from './records.js';

const SPEC_MAJOR = '1'; // HK-24: the worksheet kit's spec_version is 1.0; files from another major version are refused
const SKIP = new Set(['readonly_text', 'calculate_button', 'info_block']);
const MONEY = ['revenue_reported', 'costs_reported']; // D1V3, private (whole paise)
const CALC = {
  // D1V3 npr_reported, the worksheet's own formula: round((revenue - costs) / revenue * 100, 1). Reported, unverified.
  D1V3: d => (d.revenue_reported > 0 && d.costs_reported >= 0 ? { npr_percent: Math.round((d.revenue_reported - d.costs_reported) / d.revenue_reported * 1000) / 10 } : {}),
  // D2V1 skills_total: the sum of the six ratings, blank until all six are set.
  D2V1: d => { const s = [1, 2, 3, 4, 5, 6].map(i => d[`s${i}_rating`]); return s.every(filled) ? { total_score: s.reduce((n, x) => n + Number(x), 0) } : {}; },
};
const shared = def => ({ ...def, fields: def.fields.map(f => ({ ...f, flags: (f.flags || []).filter(k => !k.startsWith('custom:')) })) });

function worksheet(id) {
  if (!DAY1.includes(id)) refuse('input', `HK-4 Foundation takes the ${DAY1.join(', ')} worksheets. This is ${id || 'not one of them'}.`);
  return WORKSHEETS[id];
}

// The worksheet's fields, each checked for its kind. Names the worksheet does not have are left out.
function values(def, given) {
  const out = {};
  for (const f of def.fields) {
    if (SKIP.has(f.kind) || !(f.name in given)) continue;
    if (MONEY.includes(f.name) && filled(given[f.name])) {
      const p = parseRupees(given[f.name]);
      if (p == null || p < 0) refuse('input', `${def.title}, ${f.label}: a figure in rupees, up to two decimals.`);
      out[f.name] = p;
      continue;
    }
    const r = normalise(f, given[f.name]);
    if (!r.ok) refuse('input', `${def.title}, ${f.label}: ${r.error}`);
    if (r.value !== null) out[f.name] = r.value;
  }
  return out;
}

async function save(ctx, owner, def, data, extra) {
  const row = await ctx.store.insert('hk_day1', {
    ownerId: owner.id, cohortId: owner.cohortId, worksheetId: def.spec_id, data: { ...data, ...CALC[def.spec_id]?.(data) },
    savedAt: nowIso(ctx), by: ctx.user.id, ...extra,
  });
  if (def.spec_id === 'D1V3') await touch(ctx, owner, 'M7-F'); // the reported figure reaches the three figures (A10)
  return present(ctx, row);
}

// The file a flagship worksheet exports: { worksheet_id, title, level, version, exported_at, fields, flags_open }.
export async function importFile(ctx, owner, { file }) {
  if (!setting('day1.importJson')) refuse('rule', 'HK-4 Importing worksheet files is switched off for this programme. Type the items instead.');
  let f = file;
  if (typeof f === 'string') try { f = JSON.parse(f); } catch { f = null; }
  if (!f || typeof f !== 'object' || !f.fields || typeof f.fields !== 'object') refuse('input', 'This is not a worksheet file. Download the JSON file from the worksheet and upload that.');
  const def = worksheet(f.worksheet_id);
  if (String(f.version ?? '').split('.')[0] !== SPEC_MAJOR) refuse('input', `HK-24 This file is from worksheet version ${f.version ?? 'unknown'}. The app reads version ${SPEC_MAJOR} files: download the worksheet again.`);
  return save(ctx, owner, def, values(def, f.fields), {
    source: 'import', version: String(f.version), exportedAt: f.exported_at ?? null, flagsOpen: Array.isArray(f.flags_open) ? f.flags_open : [],
  });
}

// Typed by the owner: added to what the latest save holds, and flagged like any owner text (F1: flags never block).
export async function type(ctx, owner, { worksheetId, values: given }) {
  const def = worksheet(worksheetId);
  if (!given || typeof given !== 'object') refuse('input', 'Type the items to save.');
  const data = { ...(await latestDay1(ctx, owner.id, def.spec_id))?.data, ...values(def, given) };
  const flagsOpen = scan(shared(def), data, { privateNames: await privateNames(ctx, owner.id) });
  return save(ctx, owner, def, data, { source: 'typed', version: null, exportedAt: null, flagsOpen });
}

export const latestDay1 = async (ctx, ownerId, worksheetId) => (await ctx.store.find('hk_day1', { ownerId, worksheetId })).at(-1) || null;

function present(ctx, row) {
  if (seesPrivate(ctx)) return row;
  const priv = new Set(WORKSHEETS[row.worksheetId].fields.filter(f => f.private).map(f => f.name));
  return { ...row, data: Object.fromEntries(Object.entries(row.data).filter(([k]) => !priv.has(k))) };
}

// P2 (Mission 1 Block 1: "If something is missing, add it now."): the Day 1 items, and which are missing. The six
// baseline scores left with the baseline scorecard (HK-55), so three remain, all from the Baseline Profile.
const D1V3 = n => WORKSHEETS.D1V3.fields.find(f => f.name === n).label;
export async function items(ctx, owner) {
  const d = (await latestDay1(ctx, owner.id, 'D1V3'))?.data || {};
  const list = [
    { key: 'npr', label: D1V3('npr_percent'), present: filled(d.npr_percent) },
    { key: 'fires', label: D1V3('owner_only_fires'), present: filled(d.owner_only_fires) },
    { key: 'overrides', label: D1V3('owner_overrides_total'), present: filled(d.owner_overrides_total) },
  ];
  return { rule: 'P2', items: list, missing: list.filter(i => !i.present).map(i => i.key), note: 'If something is missing, add it now.' };
}

export async function read(ctx, owner) {
  const latest = await Promise.all(DAY1.map(id => latestDay1(ctx, owner.id, id)));
  const fields = def => def.fields.filter(f => !SKIP.has(f.kind) && (seesPrivate(ctx) || !f.private))
    .map(f => ({ name: f.name, label: f.label, kind: f.kind, choices: f.choices, private: !!f.private, required: def.blocking_rules?.required_fields?.includes(f.name) || false, money: MONEY.includes(f.name) }));
  return { worksheets: DAY1.map((id, i) => ({ worksheetId: id, title: WORKSHEETS[id].title, fields: fields(WORKSHEETS[id]), latest: latest[i] && present(ctx, latest[i]) })), ...(await items(ctx, owner)) };
}
