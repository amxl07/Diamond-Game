// Field kinds: check one value and return it in the form the app stores. Works for the worksheet kinds in the
// client's spec (select, checkbox, number, short and long text, row_table) and the app's record kinds in
// records.js (yes_no, multi_select, date, datetime, link, link_list).
//
// Text in any language is accepted (V12). Nothing here rewrites what the owner typed.
import { parseRupees } from '@diamond/core/lib/util.js';

// G15: the worksheets ask Yes/No (or similar) where the Mission holds a boolean. The mapping goes by the words,
// never by position: "No" is the passing answer for the six Anchor mistakes and touches_costs_or_margins, and
// their lists put "No" first.
export const YES_NO = {
  'Yes': true,
  'No': false,
  'Not yet': false,
  'Voice note, with their permission': true,
  'Written notes only': false,
  'No, my Anchor points here': false,
  'Yes, at least partly it is urgency': true,
  'Not sure, I will rewrite it': false,
  'Not applicable (this is order 1)': null,
};

export const NOT_PROVEN = 'not proven';

export const filled = v => v !== undefined && v !== null && v !== '' &&
  !(typeof v === 'string' && !v.trim()) && !(Array.isArray(v) && !v.length);
// Booleans from the app, or the worksheet's words.
export const isYes = v => v === true || YES_NO[v] === true;
export const isNo = v => v === false || YES_NO[v] === false;

// A row counts as data when the owner typed something in it. Numbering columns the worksheet fills in
// (fire_no, person_ref, the aux id columns such as event_id and run_id) do not count.
export const rowHasData = (table, row) => !!row && table.columns.some(c => !c.read_only && !c.aux_id_column && filled(row[c.name]));
// The rows of a table that hold data, with their position (row numbers and codes follow the position).
export const dataRows = (def, values, name) => {
  const table = def.fields.find(f => f.name === name);
  return (values[name] || []).map((row, i) => ({ row, i })).filter(x => rowHasData(table, x.row));
};
// A declaration: the worksheet's tick box, or the app's typed declaration (DEC-3).
export const declared = v => v === true || (typeof v === 'string' && filled(v));

export function numberRule({ min = null, max = null, integer = true }) {
  const what = integer ? 'A whole number' : 'A number';
  if (min != null && max != null) return `${what} from ${min} to ${max}.`;
  if (min != null) return `${what}, ${min} or more.`;
  if (max != null) return `${what}, ${max} or less.`;
  return what + '.';
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const realDate = s => {
  const m = DATE.exec(s); if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};

const ok = value => ({ ok: true, value });
const bad = error => ({ ok: false, error });

// normalise(field, raw) -> { ok: true, value } or { ok: false, error }. An empty value is { ok: true, value: null };
// whether it may be empty is blocking.js's question, not this one.
export function normalise(field, raw) {
  if (!filled(raw) && field.kind !== 'checkbox') return ok(null);
  switch (field.kind) {
    case 'short_text': case 'long_text': case 'readonly_text':
      return typeof raw === 'string' ? ok(raw) : bad('Type text.');
    case 'select':
      return field.choices?.includes(raw) ? ok(raw) : bad('Choose one of the listed answers.');
    case 'multi_select': { // DEC-5: stakes allows several answers
      if (!Array.isArray(raw) || !raw.every(x => field.choices.includes(x))) return bad('Choose from the listed answers.');
      return ok(field.choices.filter(c => raw.includes(c))); // the list's order, each answer once
    }
    case 'checkbox':
      return raw === true || raw === false || raw == null ? ok(raw === true) : bad('Tick the box or leave it empty.');
    case 'yes_no':
      if (raw === true || raw === false) return ok(raw);
      return raw in YES_NO && (!field.choices || field.choices.includes(raw)) ? ok(YES_NO[raw]) : bad('Choose one of the listed answers.');
    case 'number': {
      if (field.money) { // V14: money is whole paise; the owner types rupees, up to two decimals (parseRupees)
        const p = parseRupees(raw);
        return p != null && p >= 0 ? ok(p) : bad('A figure in rupees, up to two decimals.');
      }
      const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN;
      const integer = field.integer || field.data_type === 'integer';
      const min = field.min ?? null, max = field.max ?? null;
      if (!Number.isFinite(n) || (integer && !Number.isInteger(n)) || (min != null && n < min) || (max != null && n > max)) return bad(numberRule({ min, max, integer }));
      return ok(n);
    }
    case 'date': // A6, DEF-3
      if (field.not_proven && typeof raw === 'string' && raw.trim().toLowerCase() === NOT_PROVEN) return ok(NOT_PROVEN);
      return typeof raw === 'string' && realDate(raw) ? ok(raw) : bad(field.not_proven ? 'Choose a real date, or “not proven”.' : 'Choose a real date.');
    case 'datetime':
      return typeof raw === 'string' && !Number.isNaN(Date.parse(raw)) ? ok(raw) : bad('A date and time.');
    case 'link':
      return typeof raw === 'string' ? ok(raw) : bad('Choose a record.');
    case 'link_list':
      return Array.isArray(raw) && raw.every(x => typeof x === 'string' && x) ? ok([...new Set(raw)]) : bad('Choose records.');
    case 'row_table': {
      if (!Array.isArray(raw)) return bad('Rows are a list.');
      const max = field.row_limits?.max;
      if (max != null && raw.filter(r => rowHasData(field, r)).length > max) return bad(`${field.label}: ${max} at most.`);
      const rows = [];
      for (const [i, row] of raw.entries()) {
        const out = {};
        for (const c of field.columns) {
          const r = normalise(c, row?.[c.name]);
          if (!r.ok) return bad(`${field.row_limits?.item_label || 'Row'} ${i + 1}, ${c.label}: ${r.error}`);
          if (r.value !== null) out[c.name] = r.value;
        }
        rows.push(out);
      }
      return ok(rows);
    }
    case 'info_block': case 'calculate_button':
      return ok(null); // nothing to store
    default:
      throw new Error('Unknown field kind ' + field.kind);
  }
}
