// B3L3 Honest Audit and Outcome Owner (derived spec). Ported from the worksheet's custom_logic_source; messages
// word for word. The worksheet shows its first problem; the app lists each.
import { dataRows, filled, isYes } from '../fields.js';

export const flags = {
  oowner: t => /\b(owner|founder|i|me|my|myself)\b/i.test(t) ? 'The person who decides must also own the outcome. If the owner owns the outcome, the owner is the one deciding. Write the seat that decides.' : '',
};

export const hints = (v, def) => dataRows(def, v, 'decision_owners').filter(x => isYes(x.row.approve_but_someone_else_answers)).map(({ i }) =>
  ({ field: 'approve_but_someone_else_answers', table: 'decision_owners', row: i, key: 'hidden_authority',
    message: 'This is the hidden authority failure: you deciding and someone else answering. It does not feel like overreach. It feels like helping.' }));

export function extra(v, def) {
  const missing = [];
  for (const { row: r, i } of dataRows(def, v, 'decision_owners'))
    if (isYes(r.approve_but_someone_else_answers) && !filled(r.who_answers_today))
      missing.push({ field: 'decision_owners', row: i, message: 'Decision ' + (i + 1) + ': write the seat that would answer for the result today.' });
  return { missing, notes: [] };
}
