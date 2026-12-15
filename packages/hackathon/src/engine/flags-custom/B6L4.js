// B6L4 Progress Log and Strain Log (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source; messages
// word for word. The calculation is calcs-bonus4-6.js logs; its result message's warning is a hint (HK-49).
import { dataRows } from '../fields.js';
import { logsProblem } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

const CAUSE = /\b(because|due to|as a result of|so that|reason being|which is why)\b/i;
const OPIN = /\b(dramatically|brilliantly|amazing|amazingly|massively|a lot|really well|working well|working great|going great|terrible|awful|huge|struggling|confusing|lazy|careless|incompetent)\b/i;
const NUMW = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|none|half|all|every)\b/i;

export const flags = {
  datefact: t => (t && !/\d/.test(t)) ? 'Write a real day or date from your records. Words like “usually” or “last week” are not dates.' : '',
  fact: t => {
    const o = [];
    if (CAUSE.test(t)) o.push('That gives a reason. Record what changed, not why you think it did.');
    if (OPIN.test(t)) o.push('That is opinion or blame. Record what changed.');
    return o.join(' ');
  },
  saw: t => {
    const o = [];
    if (CAUSE.test(t)) o.push('That gives a reason. Record what you saw, not why you think it happened.');
    if (OPIN.test(t)) o.push('That is opinion. Someone who disagrees would have something to push back on.');
    if (t && !/\d/.test(t) && !NUMW.test(t)) o.push('Add a number, a timeframe or a measure if you can. Facts survive scrutiny.');
    return o.join(' ');
  },
  sfact: t => {
    const o = [];
    if (CAUSE.test(t)) o.push('That gives a reason. Record what happened, not why you think it happened.');
    if (OPIN.test(t)) o.push('That is opinion or blame. Record who, what and when.');
    return o.join(' ');
  },
};

// "No" to strain in the window: the Strain Log may be empty.
export const optional = v => (v.any_strain === 'No' ? ['strain_log'] : []);

export function hints(v, def) {
  const out = [], at = hinter(out);
  for (const { row: r, i } of dataRows(def, v, 'progress_log')) {
    if (r.neutral_test === 'No') at('progress_log', i, 'neutral_test', 'neutral', 'Rewrite the entry until someone who disagrees with you would have nothing to push back on. Then answer Yes.');
    if (r.no_cause_claimed === 'No') at('progress_log', i, 'no_cause_claimed', 'no_cause', 'Early movement is evidence and nothing more. Save the explanation for when you have enough to support one.');
  }
  const run = {};
  for (const { row: r, i } of dataRows(def, v, 'strain_log')) {
    const c = str(r.category), m = [];
    if (!c) continue;
    run[c] = (run[c] || 0) + 1;
    if (r.appeared_before === 'No' && run[c] > 1) m.push('You already logged this category earlier in this window. Answer Yes.');
    if (run[c] >= 3) m.push('This category is now logged ' + run[c] + ' times: a pattern. Patterns get raised and acted on. Check your rollback trigger.');
    else if (run[c] === 2) m.push('Second time. Watch it.');
    at('strain_log', i, 'category', 'category', m.join(' '));
  }
  if (v.rollback_check === 'Yes') at(null, null, 'rollback_check', 'rollback', 'Do what your Rollback Trigger Card says. Rolling back is not failure. It is evidence that governance is working. When strain appears, slow down immediately.');
  if (!logsProblem(v, def) && v.any_strain === 'No') at(null, null, 'strain_entries', 'quiet', 'No strain logged. A quiet Strain Log needs checking, not applause. Check each of the six categories, especially your own step-ins.');
  return out;
}

export function extra(v, def) {
  const missing = [];
  if (v.any_strain === 'No') {
    if (dataRows(def, v, 'strain_log').length) missing.push({ field: 'strain_log', message: 'You answered No in section 4, but the Strain Log has entries. Change the answer or clear the log.' });
    if (!str(v.quiet_strain_note)) missing.push({ field: 'quiet_strain_note', message: 'Required if no strain appeared.' });
  }
  for (const { row: r, i } of dataRows(def, v, 'progress_log')) {
    const n = 'Progress Log entry ' + (i + 1) + ': ';
    if (r.neutral_test === 'No') missing.push({ field: 'progress_log', row: i, message: n + 'rewrite it until someone who disagrees would have nothing to push back on, then answer Yes.' });
    else if (r.no_cause_claimed === 'No') missing.push({ field: 'progress_log', row: i, message: n + 'claim no cause from early movement, then answer Yes.' });
  }
  return { missing, notes: [] };
}
