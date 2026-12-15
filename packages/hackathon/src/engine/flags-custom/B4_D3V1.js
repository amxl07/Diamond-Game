// B4_D3V1 Know Your Number, Bonus 4 version (derived spec; it exports as D3V1, but it is not the flagship D3V1, HK-61).
// Ported from the worksheet's custom_logic_source; messages word for word. The calculation is calcs-bonus4-6.js revgap.
import { DATEIDS, POINTS, notProven, revgapOf } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

export const flags = {
  dateguess: t => /\b(about|around|approx\w*|roughly|i think|pretty sure|maybe|probably)\b/i.test(t) ? 'That sounds like a guess. Write the real date from your records, or “not proven”.' : '',
};

export function hints(v) {
  const out = [], at = hinter(out);
  if (['test_defined', 'test_stable', 'test_evidence'].some(t => v[t] === 'No')) at(null, null, 'test_evidence', 'fails_test', 'A flow that fails a test should not proceed. Say what is missing below.');
  (v.proofs || []).forEach((r, i) => {
    const dv = v[DATEIDS[i]];
    if (r?.date_proven === 'Yes' && notProven(dv)) at('proofs', i, 'date_proven', 'no_date', 'You say a document backs this date, but the date above is empty or says not proven.');
    if (r?.date_proven === 'No' && str(dv) && !notProven(dv)) at('proofs', i, 'date_proven', 'no_document', 'A date with no document counts as not proven. Write “not proven” above, or find the paper.');
  });
  const c = revgapOf(v), a = v.recorded_early, r = c.err ? '' : c.res;
  if (r === 'Yes' && a === 'No') at(null, null, 'recorded_early', 'cross', 'Your calculation shows revenue recorded before it was earned. Check your answer.');
  if (r === 'No' && a === 'Yes') at(null, null, 'recorded_early', 'cross', 'Your calculation does not show revenue recorded early. Check your answer, or note where in facts.');
  return out;
}

export function extra(v) {
  const missing = [];
  for (const p of ['order', 'invoice', 'payment', 'delivery']) {
    const d = str(v[p + '_date']);
    if (d && !/\d/.test(d) && !/^not proven$/i.test(d)) missing.push({ field: p + '_date', message: 'Enter a real date, or write “not proven”.' });
  }
  if (v.recorded_early === 'Yes' && !str(v.recorded_note)) missing.push({ field: 'recorded_note', message: 'Say where, in facts.' });
  (v.proofs || []).forEach((r, i) => {
    if (r?.date_proven === 'Yes' && (!str(r.proof_type) || !str(r.proof_reference)))
      missing.push({ field: 'proofs', row: i, message: POINTS[i] + ': a document backs the date, so give the kind of document and its number.' });
  });
  return { missing, notes: [] };
}
