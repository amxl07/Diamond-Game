// Completeness and consistency: the only rules that block (P14, F1). A worksheet definition carries its own
// blocking_rules (required fields, row tables, number ranges); the worksheet's custom rule is in flags-custom, which
// may also name tables or fields an answer makes optional (B3L5: no override log when the owner did not step in;
// B6_D3V3: no lock when the gate says Not yet).
//
//   check(def, values, { today }) -> { ok, missing: [{ field, message, row?, rule? }], notes: [string] }
//
// notes are the worksheet's non-blocking remarks (B1L4's "two topics, not a contradiction", for example).
import { calculate } from './calcs.js';
import { dataRows, filled, numberRule } from './fields.js';
import { CUSTOM } from './flags-custom/index.js';

export function check(def, values, opts = {}) {
  const v = { ...values, ...calculate(def, values, opts) }; // calculated fields are never typed by the owner
  const field = n => def.fields.find(f => f.name === n);
  const rules = def.blocking_rules || {}, missing = [], notes = [], custom = CUSTOM[def.spec_id];
  const optional = custom?.optional?.(v) || [];

  for (const n of rules.required_fields || []) {
    if (optional.includes(n)) continue;
    const f = field(n);
    if (f.kind === 'checkbox' ? v[n] !== true : !filled(v[n])) missing.push({ field: n, message: `Required: ${f.label}.` });
  }

  for (const t of rules.row_tables || []) {
    const f = field(t.name), item = f.row_limits?.item_label || 'Row';
    const col = c => f.columns.find(x => x.name === c).label;
    const rows = dataRows(def, v, t.name);
    let complete = 0;
    for (const { row, i } of rows) {
      const gaps = t.required_columns.filter(c => !filled(row[c]));
      if (gaps.length) missing.push({ field: t.name, row: i, message: `${item} ${i + 1}: complete ${gaps.map(col).join('; ')}.` });
      else complete++;
    }
    if (complete < t.min_complete_rows && !optional.includes(t.name)) missing.push({ field: t.name, message: `${f.label}: ${t.min_complete_rows} complete needed, ${complete} so far.` });
    if (t.max_rows != null && rows.length > t.max_rows) missing.push({ field: t.name, message: `${f.label}: ${t.max_rows} at most.` });
  }

  for (const r of rules.number_ranges || []) {
    if (!filled(v[r.name])) continue; // an empty value is the required check's business
    const n = Number(v[r.name]);
    if (!Number.isFinite(n) || (r.integer && !Number.isInteger(n)) || (r.min != null && n < r.min) || (r.max != null && n > r.max))
      missing.push({ field: r.name, message: `${field(r.name).label}: ${numberRule(r)}` });
  }

  if (custom?.extra) { const out = custom.extra(v, def); missing.push(...out.missing); notes.push(...out.notes); }
  return { ok: missing.length === 0, missing, notes };
}
