// B4L5 Freeze the Baseline (derived spec). Ported from the worksheet's custom_logic_source; messages word for word. The
// calculations are calcs-bonus4-6.js npr, gap, stack and freeze. The worksheet locks the page once frozen; in the app
// the freeze of Mission 7 does that (L33, L34). Its result message's warning (hidden costs 0) is a hint (HK-49).
import { dataRows } from '../fields.js';
import { hiddenTotals, nprOut, gapOut, stackOut, freezeProblem, STACK } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

export const flags = {};

const frozen = (v, def) => !freezeProblem(v, def);

export function hints(v, def) {
  const out = [], at = hinter(out);
  for (const { row: r, i } of dataRows(def, v, 'instances')) {
    if (r.completed === 'No') at('instances', i, 'completed', 'completed', 'Only completed instances (payment received) belong in the set.');
    if (r.chosen_moment_proven === 'No') at('instances', i, 'chosen_moment_proven', 'not_proven', 'This instance sits outside the number until you find the paper. Do not guess.');
    if (r.cost_complete === 'No') at('instances', i, 'cost_complete', 'costs_missing', 'Find the missing costs, or the number will flatter you. A missing paper is a finding, not a failure.');
    if (r.exclusion_reason === 'Other') at('instances', i, 'exclusion_reason', 'cherry_picking', 'Leaving an order out because it looks poor is cherry-picking, and skipping breaks the baseline set.');
  }
  const h = hiddenTotals(v);
  if (h.t != null && h.e != null && h.e > h.t) at(null, null, 'hidden_costs_estimate_part', 'estimate_part', 'The estimate part cannot be more than the total.');
  if (v.share_status === 'I plan to share it' && str(v.asked_how_do_you_know) && v.asked_how_do_you_know !== 'Not shared yet') at(null, null, 'asked_how_do_you_know', 'not_shared', 'You plan to share it, so choose Not shared yet.');
  if (str(v.trusted_person_type).startsWith('Other')) at(null, null, 'trusted_person_type', 'not_staff', 'It cannot be a member of your staff or a coach.');
  if (v.any_correction === 'Yes' && !frozen(v, def)) at(null, null, 'any_correction', 'before_freeze', 'A correction note is for after the freeze. Before it, fix the evidence itself.');
  if (!nprOut(v, def).err && h.t === 0) at(null, null, 'hidden_costs_priced_total', 'hidden_zero', 'Hidden costs are 0: check that you did not leave them out.');
  return out;
}

// "No" to a correction: the notes may be empty.
export const optional = v => (v.any_correction === 'No' ? ['corrections'] : []);

export function extra(v, def) {
  const missing = [], need = (field, message, row) => missing.push({ field, ...(row != null ? { row } : {}), message });
  if (dataRows(def, v, 'instances').length < 5 && !str(v.set_size_reason)) need('set_size_reason', 'Required if you list fewer than five instances.');
  const n = nprOut(v, def), h = hiddenTotals(v);
  if (h.t != null && h.e != null && h.e > h.t) need('hidden_costs_estimate_part', 'The estimate part cannot be more than the hidden costs in total.');
  else if (n.err && !/^Complete the required boxes/.test(n.err)) need('instances', n.err);
  const st = stackOut(v);
  if (st.all && !st.pass) (v.stack_review || []).forEach((r, i) => {
    if (['complete', 'dated', 'consistent_with_others'].some(k => r[k] === 'No') && !str(r.issue_note)) need('stack_review', STACK[i] + ': say what is wrong.', i);
  });
  if (!v.freeze_timestamp) { // what stops the freeze, now that the app calculates everything else itself
    const g = gapOut(v, def), p = n.err ? '' : g.err ? g.err : freezeProblem(v, def);
    if (p) need('freeze_timestamp', p);
  }
  if (v.any_correction === 'No' && dataRows(def, v, 'corrections').length) need('corrections', 'You answered No, but there are correction notes. Change the answer or clear the notes.');
  return { missing, notes: [] };
}
