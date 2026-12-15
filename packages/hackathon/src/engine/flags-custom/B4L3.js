// B4L3 Hidden Costs and Energy Audit (derived spec). Ported from the worksheet's custom_logic_source; messages word for
// word. The calculations are calcs-bonus4-6.js hidden and audit; the worksheet shows its first blocking problem in each
// table, the app lists each.
import { dataRows } from '../fields.js';
import { hiddenStats, auditStats } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

const GUESS = /\b(about|around|approx\w*|roughly|i think|pretty sure|maybe|probably)\b/i, ME = /\b(i|me|my|myself|mine)\b/i;
export const flags = {
  datefact: t => (t && !/\d/.test(t)) ? 'Write a real date from your records, as day/month/year. Words like “usually” or “last week” are not dates.' : GUESS.test(t) ? 'That sounds like a guess. Write the real date from your records.' : '',
  solution: t => /\b(improve|fix|fixed|new system|training|discipline|culture)\b/i.test(t) ? 'This records what happened. Park any fix in the note at the end.' : '',
  seat: t => ME.test(t) ? 'Write the seat as a role, such as the Sales Coordinator. Staff names go only in the private field.' : '',
  seatrole: t => ME.test(t) ? 'Write the seat as a role, such as the Sales Coordinator. If no seat had the authority, say so in the first box.' : '',
};

export function hints(v, def) {
  const out = [], at = hinter(out);
  for (const { row: r, i } of dataRows(def, v, 'hidden_costs')) {
    const h = str(r.hours), u = str(r.rupees), m = [];
    if ((h || u) && r.is_estimate === 'No' && !str(r.evidence_ref)) m.push('A figure with no document behind it is an estimate. Mark it Yes, or add the document reference.');
    if (!h && !u) m.push('Add hours, rupees, or both.');
    at('hidden_costs', i, 'is_estimate', 'estimate', m.join(' '));
  }
  for (const { row: r, i } of dataRows(def, v, 'commercial_decisions'))
    if (r.inside_seat_limit === 'No') at('commercial_decisions', i, 'inside_seat_limit', 'limit_first', 'Look at the limit first, which you set, before you look at the person.');
  auditStats(v).rows.forEach((x, i) => {
    if (!x?.al) return;
    const m = ['Fatigue Alert. It is not a fault and not a to-do. It is a question to ask.'];
    if (x.rf.every(a => a === 'No')) m.push('All four Red Flag answers are No. If you answered No quickly, ask whether it was the evidence speaking or your pride.');
    at('energy_audit', i, 'fatigue_alert', 'fatigue_alert', m.join(' '));
  });
  return out;
}

export function extra(v, def) {
  const missing = [], need = (field, message, row) => missing.push({ field, ...(row != null ? { row } : {}), message });
  for (const { row: r, i } of dataRows(def, v, 'hidden_costs')) { const d = str(r.cost_date); if (d && !/\d/.test(d)) need('hidden_costs', 'Hidden cost ' + (i + 1) + ': write a real date, as day/month/year.', i); }
  const s = hiddenStats(v, def);
  if (s.complete && !s.figure) need('hidden_costs', 'Give hours, rupees, or both for every hidden cost.');
  if (s.neg) need('hidden_costs', 'Hours and rupees cannot be negative.');
  if (!s.money) missing.push({ field: 'hidden_costs', rule: 'HK-74', message: 'Rupees: whole paise, two decimals at most.' });
  auditStats(v).rows.forEach((x, i) => {
    if (!x?.al) return;
    if (!x.all) need('energy_audit', 'Activity ' + (i + 1) + ' scores 9 or above. Answer all four Red Flag questions.', i);
    else if (!x.q) need('energy_audit', 'Activity ' + (i + 1) + ' scores 9 or above. Write the question beside the score.', i);
  });
  for (const { row: r, i } of dataRows(def, v, 'commercial_decisions')) { const d = str(r.decision_date); if (d && !/\d/.test(d)) need('commercial_decisions', 'Decision ' + (i + 1) + ': write a real date, as day/month/year.', i); }
  return { missing, notes: [] };
}
