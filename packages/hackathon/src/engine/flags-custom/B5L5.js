// B5L5 Founder Dependence Profile (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source; messages
// word for word. The calculation is calcs-bonus4-6.js profile; its result message's warnings are hints (HK-49).
import { dataRows } from '../fields.js';
import { profileStats, OPX } from '../calcs-bonus4-6.js';
import { str, isInt, hinter } from './_b46.js';

const CAUSE = /\b(because|due to|as a result of|so that|reason being)\b/i;
const EMO = /\b(unhappy|angry|upset|annoyed|frustrated|furious|disappointed|worried|stressed|chaos|mess|terrible|awful|again)\b/i;
const hasCount = t => /\d/.test(t) || /\b(zero|none|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty)\b/i.test(t);
export const numCount = t => (str(t).match(/\d+(\.\d+)?/g) || []).length
  + (str(t).match(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/gi) || []).length;

export const flags = {
  datefact: t => (t && !/\d/.test(t)) ? 'Write a real date from your records.' : '',
  fact: t => {
    const o = [];
    if (CAUSE.test(t)) o.push('That gives a reason. Record what happened, not why.');
    if (EMO.test(t)) o.push('Emotional or blaming wording. Record who, what and when.');
    return o.join(' ');
  },
  oneseat: t => /\b(and|both|mainly|or|with help from)\b/i.test(t) ? 'One seat only, not two.' : '',
  category: t => t.length > 60 ? 'Use a short category name, the same words each time.' : '',
  counted: t => {
    const o = [];
    if (t && !hasCount(t)) o.push('I see no count. Tie your reading to the counts above.');
    if (CAUSE.test(t)) o.push('That gives a reason. Say what the records show, not why.');
    return o.join(' ');
  },
  statement: t => {
    const o = [];
    if (t && numCount(t) < 2) o.push('A statement of fact has two counts. Say what you handled and out of how many.');
    if (/\b(controlling|micromanag\w*|obsessive|control freak|too involved|can.t let go)\b/i.test(t)) o.push('That is a verdict about you. State the counts and leave the verdict out.');
    return o.join(' ');
  },
  improvement: t => {
    const o = [];
    if (/\b(already|have done|i did|implemented|started|launched|rolled out)\b/i.test(t)) o.push('Record it. Do not do it yet. If you decide to act, it goes through the gate first.');
    if (CAUSE.test(t)) o.push('Say what the evidence supports, not why you think it happened.');
    return o.join(' ');
  },
};

const HONEST = ['three_records_done', 'deviation_log_kept', 'cycle_done', 'corrections_closed_honest'];

export function hints(v, def) {
  const out = [], at = hinter(out);
  for (const { row: r, i } of dataRows(def, v, 'touchpoints')) {
    const k = r.work_class, m = [];
    if (k === 'Strategic') m.push('Strategic work is only what you alone can do, such as negotiating a major supplier contract only you can. If a manager could sign it, it is operational.');
    if (k === 'Governance') m.push('Governance work is reviewing outcomes and watching the system rather than working inside it.');
    if (k === 'Operational' && (!str(r.category) || !str(r.seat_with_authority))) m.push('Operational: give the category and the seat that could have decided, so recurrence can be counted.');
    at('touchpoints', i, 'work_class', 'work_class', m.join(' '));
  }
  for (const { row: r, i } of dataRows(def, v, 'seat_loads')) {
    if (['reviews_held', 'approvals_held', 'escalation_triggers'].some(k => str(r[k]) && !isInt(r[k]))) at('seat_loads', i, 'reviews_held', 'counts', 'Counts must be whole numbers, 0 or more.');
    if (isInt(r.escalation_triggers) && Number(r.escalation_triggers) >= 6) at('seat_loads', i, 'escalation_triggers', 'heavy_seat', 'At the top of six or more escalation triggers, this seat carries a lot. Check whether you have quietly made it a second version of yourself.');
  }
  for (const k of HONEST) if (['No', 'Some of them', 'None of them'].includes(v[k])) at(null, null, k, 'honest', 'An honest answer. Go back to the sheet it names when you are ready.');
  const s = profileStats(v, def);
  if (s.ok) { // the warnings in the worksheet's result message
    if (s.top === 'None recurs yet') at(null, null, 'top_recurring_category', 'thin', 'No operational category recurs yet. One event is an event, so your evidence is thin. Say so honestly.');
    if (s.n < 5) at(null, null, 'touchpoints_total', 'few', 'Fewer than five touchpoints. Look again for the small ones: approvals, escalations, supplier calls and meetings.');
    const w = str(v.window_outside_condition_count);
    if (isInt(w) && Number(w) > s.cl.Operational) at(null, null, 'window_outside_condition_count', 'missing', 'Warning: Lesson 4 counted ' + w + ' times you were involved outside the condition, but you listed only ' + s.cl.Operational + ' operational touchpoints. Did you include them all?');
    if (!dataRows(def, v, 'seat_loads').some(x => /owner|^i$|^me$|founder/i.test(str(x.row.seat)))) at(null, null, 'seat_loads', 'own_seat', 'I do not see your own seat in the list. Add it: you are one of the seats.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [], need = (field, message, row) => missing.push({ field, ...(row != null ? { row } : {}), message });
  const tps = dataRows(def, v, 'touchpoints');
  for (const { row: r, i } of tps)
    if (r.work_class === 'Operational' && !OPX.every(k => str(r[k]))) need('touchpoints', 'Touchpoint ' + (i + 1) + ': it is operational, so give the category, the seat that could have decided, and the three cost answers.', i);
  for (const { row: r, i } of dataRows(def, v, 'seat_loads'))
    if (['reviews_held', 'approvals_held', 'escalation_triggers'].some(k => str(r[k]) && !isInt(r[k]))) need('seat_loads', 'Seat ' + (i + 1) + ': counts must be whole numbers, 0 or more.', i);
  if (str(v.statement_of_fact) && numCount(v.statement_of_fact) < 2) need('statement_of_fact', 'A statement of fact has two counts. Say what you handled and out of how many.');
  const ev = str(v.evidence_links);
  if (ev) {
    const ids = tps.map(x => 'T' + (x.i + 1)), refs = (ev.match(/\bT\d+\b/gi) || []).map(x => x.toUpperCase()), good = refs.filter(x => ids.includes(x));
    if (!good.length) need('evidence_links', 'Name at least one touchpoint number from section 3, such as T2 or T5.');
    else if (refs.length !== good.length) need('evidence_links', 'One of the touchpoint numbers you named does not exist in section 3. Check the numbers.');
  }
  return { missing, notes: [] };
}
