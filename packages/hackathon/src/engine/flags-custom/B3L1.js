// B3L1 Decision Inventory and Seat Choice (derived spec). Ported from the worksheet's custom_logic_source; messages
// word for word. The role comes from calcs.js (holdrole), which the app always runs, so the worksheet's "press
// Calculate my role result again" checks have no place here. The worksheet shows its first problem; the app lists each.
import { dataRows, filled, isNo, isYes } from '../fields.js';

export const flags = {
  dec: t => /\b(he|she|his|her|him)\b/i.test(t) ? 'Describe the decision, not the person who asked. Use a seat if you must refer to someone.' : '',
  seat: t => /\b(i|me|my|myself|mine|boss)\b/i.test(t) || /\b(owner|founder)\b/i.test(t) ? 'The seat is a role someone else will hold, not you. Write a role such as the Sales Coordinator.' : '',
};

// The worksheet's advice beside each role result.
export const ADVICE = {
  Amplifier: 'Power and willingness are both high: ready to hold the seat.',
  Anchor: 'Willing, but without the standing to make the seat stick. You will need to build their credibility alongside the title.',
  Neutral: 'Neither for nor against, waiting. You asked for one willing person: is there someone more willing for the first handover?',
  Blocker: 'Real power, little willingness. A clearly owned seat can threaten informal control they enjoy in the grey area. Name this now. It is far cheaper than discovering it in the middle of your test. You asked for one willing person: is there someone more willing?',
};

// Beside each chosen decision: what makes it a weak first choice.
const CHOICE = [
  [r => isNo(r.repeats), 'This one does not repeat. A good first three repeat.'],
  [r => isNo(r.describable_as_rule), 'You cannot yet describe it as a rule. A good first three can be described as a rule.'],
  [r => isNo(r.reversible), 'You could not reverse it. A good first three could be reversed if the first handover goes wrong.'],
  [r => isYes(r.high_stakes), 'High-stakes decisions wait. Leave them for later, or write why you are choosing it now.'],
  [r => isNo(r.stranger_test), 'The seat does not pass the stranger test yet. “Priya approves” is a person. “The Finance Manager approves” is a seat.'],
];

const chosen = (def, v) => dataRows(def, v, 'decisions').filter(x => isYes(x.row.selected));

export function hints(v, def) {
  const rows = chosen(def, v), out = [];
  for (const { row: r, i } of rows) {
    const at = message => out.push({ field: 'selected', table: 'decisions', row: i, key: 'choice', message });
    for (const [test, message] of CHOICE) if (test(r)) at(message);
    if (rows.length > 3) at('You have chosen more than three. Choose exactly three.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [], need = (row, message) => missing.push({ field: 'decisions', row, message });
  for (const { row: r, i } of chosen(def, v)) {
    const d = 'Decision ' + (i + 1) + ': ';
    if (!filled(r.seat_role)) need(i, d + 'write the seat (a role).');
    if (!filled(r.stranger_test)) need(i, d + 'answer the stranger test.');
    if (isYes(r.high_stakes) && !filled(r.high_stakes_reason)) need(i, d + 'it is high stakes. Write why you are choosing it now, or choose another.');
  }
  const rows = dataRows(def, v, 'decisions'), n = chosen(def, v).length;
  if (n !== 3 && rows.length && rows.every(x => filled(x.row.selected))) // the count waits until every decision is answered
    missing.push({ field: 'decisions', message: 'Choose exactly three. You have chosen ' + n + '.' });
  return { missing, notes: [] };
}
