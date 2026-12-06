// B3L5 Handover, Override Log and Result (derived spec). Ported from the worksheet's custom_logic_source; messages
// word for word. The result comes from calcs.js (result, official_timestamp), which the app always runs, so the
// worksheet's "press Calculate my result again" checks have no place here; its result message's warnings are hints.
import { dataRows, declared, filled, isNo, isYes } from '../fields.js';
import { CALC, SEAT_DECIDED } from '../calcs.js';
import { flags as L1 } from './B3L1.js';
import { flags as B2L5 } from './B2L5.js';

const FEEL = /\b(unsure|uncertain|uncomfortable|risky|feels?|feeling|big|serious|worried|not sure|if needed|gut)\b/i;

export const flags = {
  datefact: B2L5.datefact,
  seat: L1.seat,
  feeling: t => FEEL.test(t) ? 'That reads like a feeling. Use a condition anyone could check.' : '',
  overridedef: t => (!/stepped into/i.test(t) || !/agreed escalation/i.test(t)) ? 'Add to this definition, do not weaken it. An override is any time you stepped into a decision that belongs to the seat, without being asked through the agreed escalation.' : '',
};

// The worksheet fills these when they are empty. The definition may be added to, not weakened (the overridedef flag).
export const PREFILL = { override_definition: 'Any time I stepped into a decision that belongs to the seat, without being asked through the agreed escalation.', test_length_days: 7 };
export const prefill = v => ({ ...v, ...Object.fromEntries(Object.entries(PREFILL).filter(([k]) => !filled(v[k]))) });

// "No" to stepping in: the override log may be empty.
export const optional = v => isNo(v.any_override) ? ['override_log'] : [];

const STEPPED_IN = ['Seat decided, then I changed it', 'I decided'];

export function hints(v, def) {
  const out = [], at = (table, row, field, key, message) => out.push({ field, ...(table ? { table, row } : {}), key, message });
  for (const { row: r, i } of dataRows(def, v, 'override_log'))
    if (isNo(r.told_seat_holder)) at('override_log', i, 'told_seat_holder', 'told', 'An employee who watches an agreed authority overridden in silence slowly stops believing in the seat. Tell them why.');
  const obs = dataRows(def, v, 'observed_decisions');
  for (const { row: r, i } of obs) {
    const esc = String(r.escalated_correctly ?? ''), na = esc.startsWith('Not applicable');
    if (STEPPED_IN.includes(r.decided_by)) at('observed_decisions', i, 'decided_by', 'stepped_in', 'This is an override. Log it in your Founder Override Log, and tell the seat holder why.');
    const e = message => at('observed_decisions', i, 'escalated_correctly', 'escalation', message);
    if (String(r.decided_by ?? '').startsWith('Escalated to me') && isNo(r.escalated)) e('You chose “Escalated to me by the stated condition” but answered No to “Was it escalated?”.');
    if (isYes(r.escalated) && na) e('It was escalated, so say whether the condition was actually met.');
    if (isNo(r.escalated) && filled(esc) && !na) e('It was not escalated, so choose “Not applicable (not escalated)”.');
    if (isNo(r.escalated_correctly)) e('The condition was not met, so this was an escalation outside the rule. Is the condition clear to the seat?');
  }
  const s = CALC.result(v, def);
  if (s.seat_result) { // the warnings in the worksheet's result message
    const steps = obs.filter(x => STEPPED_IN.includes(x.row.decided_by)).length;
    if (s.decisions_observed < 3) at(null, null, 'seat_result', 'too_few', 'Fewer than three decisions: too few to say. Log more real decisions, or write what stopped them. Do not invent decisions.');
    if (steps > s.overrides_logged) at(null, null, 'seat_result', 'unlogged_overrides', 'Your Observed Decisions show ' + steps + ' decision(s) where you stepped in, but your override log has ' + s.overrides_logged + '. Log every step-in.');
    if (s.overrides_logged === 0) at(null, null, 'seat_result', 'no_overrides', 'A log with no overrides should make you ask whether every step-in was logged.');
    if (String(v.card_status ?? '').startsWith('Official') && s.seat_result !== SEAT_DECIDED)
      at(null, null, 'card_status', 'card_status', 'Your log does not support making it official. Choose Adjusted or Withdrawn, or keep testing.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [], status = String(v.card_status ?? '');
  if (isNo(v.any_override) && dataRows(def, v, 'override_log').length)
    missing.push({ field: 'override_log', message: 'You answered No to stepping in, but the override log has rows. Change the answer or clear the log.' });
  if (status.startsWith('Official')) {
    if (filled(v.seat_result) && v.seat_result !== SEAT_DECIDED)
      missing.push({ field: 'card_status', message: 'Your log does not support making it official. Choose Adjusted or Withdrawn.', rule: 'Decision: Official needs a seat result of “Seat decided without me”' });
    if (!declared(v.official_declaration))
      missing.push({ field: 'official_declaration', message: 'Required if you choose Official.', rule: 'Tick “This is now my official way of working”' });
  }
  if (status.startsWith('Adjusted') && !filled(v.adjusted_change))
    missing.push({ field: 'adjusted_change', message: 'Required if you choose Adjusted.', rule: 'What I changed on the card' });
  return { missing, notes: [] };
}
