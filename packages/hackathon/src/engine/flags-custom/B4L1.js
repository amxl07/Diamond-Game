// B4L1 One Flow, One Truth (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source; messages word for
// word. The worksheet shows its first blocking problem; the app lists each.
import { dataRows } from '../fields.js';
import { str, hinter } from './_b46.js';

export const flags = {
  broad: t => /\b(whole|entire)\b[^.]*\b(business|company)\b|\beverything\b|\ball (our|my) (sales|orders|customers|business|clients)\b|\blast (year|quarter)\b|\bthis year\b/i.test(t) ? 'This sounds too broad. Choose one flow, with a start and an end you can date, and everything else deliberately out of scope.' : '',
  pct: t => /\d\s?(%|per ?cent|percent)|\b\d+(\.\d+)?\s?npr\b/i.test(t) ? 'It looks as if the number is in this sentence. Keep the figure on paper and give only the reason here.' : '',
};

const kept = (def, v) => dataRows(def, v, 'candidates').filter(x => x.row.kept === 'Yes').length;

export function hints(v, def) {
  const out = [], at = hinter(out), n = kept(def, v);
  for (const { row: r, i } of dataRows(def, v, 'candidates')) if (r.kept === 'Yes') {
    const m = [];
    if (['test_defined', 'test_stable', 'test_evidence'].some(t => r[t] === 'No')) m.push('This flow fails a test, and a flow that fails a test should not proceed. Choose a flow that passes, or say below what is missing.');
    if (n > 1) m.push('You have kept more than one. Keep exactly one and cut two.');
    at('candidates', i, 'kept', 'kept', m.join(' '));
  }
  return out;
}

export function extra(v, def) {
  const missing = [], rows = dataRows(def, v, 'candidates');
  for (const { row: r, i } of rows) if (r.kept === 'No' && !str(r.why_cut)) missing.push({ field: 'candidates', row: i, message: 'Candidate ' + (i + 1) + ': you cut it. Say why in one line.' });
  const n = kept(def, v);
  if (rows.length && rows.every(x => str(x.row.kept)) && n !== 1) missing.push({ field: 'candidates', message: 'Keep exactly one. You have kept ' + n + '.' });
  return { missing, notes: [] };
}
