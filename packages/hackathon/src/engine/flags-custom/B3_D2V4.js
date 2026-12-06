// B3_D2V4 Step 3: Seat the Authority, Bonus 3 version (derived spec; it exports as D2V4, but it is not the flagship
// D2V4). Ported from the worksheet's custom_logic_source; messages word for word. Its seat, limit and outcome-owner
// flags are the same code as B3L1, B3L2 and B3L3. The worksheet shows its first problem; the app lists each.
import { dataRows, isNo } from '../fields.js';
import { flags as L1 } from './B3L1.js';
import { flags as L2, noForm, amountNoNumber, NO_FORM, AMOUNT_NO_NUMBER } from './B3L2.js';
import { flags as L3 } from './B3L3.js';

const FEEL = /\b(unsure|uncertain|uncomfortable|risky|feels?|feeling|big|serious|worried|not sure|if needed|gut)\b/i;

export const flags = {
  seat: L1.seat,
  limit: L2.limit,
  feeling: t => FEEL.test(t) ? 'That reads like a feeling. Use a condition anyone could check, so two different people in the seat would escalate the same decisions.' : '',
  oneseat: t => /\b(and|&|or|both|\/)\b/i.test(t) ? 'One seat only. Who does it go to?' : '',
  nexttime: t => t && !/\b(same day|within|hours?|days?|by|before|today|tomorrow|\d)/i.test(t) ? 'Say when the answer comes back, with a time, so the seat holder can act on it.' : '',
  oowner: L3.oowner,
};

const norm = s => String(s ?? '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z ]/g, '').trim();

export function hints(v, def) {
  const out = [];
  for (const { row: r, i } of dataRows(def, v, 'seat_cards')) {
    const at = (field, key, message) => out.push({ field, table: 'seat_cards', row: i, key, message });
    if (noForm(r)) at('uses_condition', 'no_form', NO_FORM);
    if (amountNoNumber(r)) at('uses_condition', 'amount_no_number', AMOUNT_NO_NUMBER);
    const es = norm(r.escalates_to), st = norm(r.seat_role);
    if (es && st && es === st) at('two_people_test', 'self_escalation', 'A seat cannot escalate to itself. Who does it go to?');
    if (isNo(r.two_people_test)) at('two_people_test', 'two_people', 'If it depends on their mood, their confidence or how well you know them, you still have a feeling. Rewrite the condition.');
    if (isNo(r.empty_chair)) at('empty_chair', 'empty_chair', 'If the card does not read true with nobody in the seat, it is built around a person. Rewrite it.');
    if (isNo(r.read_aloud_done)) at('read_aloud_done', 'read_aloud', 'Read the limit aloud to a colleague and watch where they hesitate. A hesitation means the limit is not clear yet. Do not defend it. Note it.');
    if (isNo(r.name_crossed_out)) at('name_crossed_out', 'name_crossed_out', 'Write your own name against the decision, and cross it out. You are turning control you exercised personally into control the business exercises without you.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [];
  for (const { row: r, i } of dataRows(def, v, 'seat_cards')) {
    const need = message => missing.push({ field: 'seat_cards', row: i, message: 'Seat Card ' + (i + 1) + ': ' + message });
    if (noForm(r)) need('choose at least one measurable form for the limit.');
    if (isNo(r.empty_chair)) need('the card must still read true with nobody in the seat. Rewrite it, then answer Yes.');
    if (isNo(r.name_crossed_out)) need('write your own name against the decision, and cross it out, then answer Yes.');
  }
  return { missing, notes: [] };
}
