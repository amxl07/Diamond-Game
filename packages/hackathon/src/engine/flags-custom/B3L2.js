// B3L2 Step Owners and Limits (derived spec). Ported from the worksheet's custom_logic_source; messages word for
// word. The worksheet shows its first problem; the app lists each.
import { dataRows, filled, isNo, isYes } from '../fields.js';

const VAGUE = /\b(reasonable|normal|as needed|whatever comes up|appropriate|sensible|handle|use your judgement|use your judgment|small|big|large)\b/i;

export const flags = {
  oseat: t => {
    const m = [];
    if (/\b(mainly|with help from|both|jointly|shared|together|and\/or)\b/i.test(t) || /\b[a-z]+ (and|&) (the )?[a-z]+/i.test(t)) m.push('One seat only. Assisting is not owning. Do not write “mainly”, “with help from” or two seats.');
    if (/\b(owner|founder|i|me|myself)\b/i.test(t)) m.push('Is the founder still the owner of this step out of habit? If someone else could own it, write that seat.');
    return m.join(' ');
  },
  limit: t => {
    const m = [];
    if (VAGUE.test(t)) m.push('A word with no measure. Replace it with a number or a condition.');
    if (!/[\d[]/.test(t) && !/\b(up to|within|below|above|over|under|only|existing|approved|more than|less than|beyond)\b/i.test(t)) m.push('A limit needs a number or a condition.');
    return m.join(' ');
  },
};

// A limit's measurable forms (B3L2 and the Bonus 3 Seat Cards).
const FORMS = ['uses_amount', 'uses_category', 'uses_count_or_frequency', 'uses_condition'];
export const noForm = r => FORMS.every(k => filled(r[k])) && !FORMS.some(k => isYes(r[k]));
export const amountNoNumber = r => isYes(r.uses_amount) && !/[\d[]/.test(r.limit_text ?? '');
export const NO_FORM = 'No measurable form chosen. A real limit uses an amount, a category, a count or frequency, or a condition.';
export const AMOUNT_NO_NUMBER = 'You said it uses an amount, but I see no number or [bracket] in the limit.';

export function hints(v, def) {
  const out = [];
  for (const { row: r, i } of dataRows(def, v, 'limits')) {
    const at = (key, message) => out.push({ field: 'read_aloud_done', table: 'limits', row: i, key, message });
    if (noForm(r)) at('no_form', NO_FORM);
    if (amountNoNumber(r)) at('amount_no_number', AMOUNT_NO_NUMBER);
    if (isNo(r.read_aloud_done)) at('read_aloud', 'Read it aloud to a colleague and watch where they hesitate. A hesitation means the limit is not clear yet. Do not defend it. Note it.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [], seen = new Set();
  for (const { row: r, i } of dataRows(def, v, 'step_owners')) {
    const s = r.step;
    if (!filled(s) || s === 'Other step') continue;
    if (seen.has(s)) missing.push({ field: 'step_owners', row: i, message: 'Step ' + (i + 1) + ': “' + s + '” appears twice. One step, one row.' });
    seen.add(s);
  }
  for (const { row: r, i } of dataRows(def, v, 'limits'))
    if (noForm(r)) missing.push({ field: 'limits', row: i, message: 'Limit ' + (i + 1) + ': choose at least one measurable form (amount, category, count or frequency, condition).' });
  return { missing, notes: [] };
}
