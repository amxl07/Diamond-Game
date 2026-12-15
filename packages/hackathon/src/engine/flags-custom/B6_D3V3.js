// B6_D3V3 Initiative Lock Sheet, Bonus 6 version (derived spec; it exports as D3V3, but it is not the flagship D3V3,
// HK-61). Ported from the worksheet's custom_logic_source; messages word for word. Its three "dup_" flags compare a
// number's name with the other two, so they take the values. The lock date is calcs-bonus4-6.js locked_on.
import { str, hinter } from './_b46.js';

const FEEL = /\b(unsure|uncertain|uncomfortable|risky|feels?|feeling|gets? hard|if things|worried|not sure)\b/i;
const MEMS = /\b(memory|i think|about|roughly|guess|around|i believe|probably)\b/i;
const norm = s => str(s).toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const dup = me => (t, v = {}) => {
  if (!t) return '';
  const x = norm(t);
  return ['perf', 'health', 'learn'].filter(k => k !== me).some(k => { const y = norm(v[k + '_name']); return y && y === x; }) ? 'The three numbers should be different from each other.' : '';
};
const feeling = t => (FEEL.test(t) ? 'That reads like a feeling. Use a number or a repeated pattern from your records.' : '');

export const flags = {
  change: t => /^\s*(improve|increase|grow|boost|reduce|better|more)\b/i.test(t) ? 'That reads like a goal, not a change. What is the specific change you will build?' : '',
  onedriver: t => /\b(and|,|&)\b|,/.test(t) ? 'One driver per initiative. If you need two, you have two ideas.' : '',
  source: t => MEMS.test(t) ? 'That sounds like memory. Name a record or a log.' : '',
  feeling: t => { const m = feeling(t); return /\bweeks?\b/i.test(t) ? (m ? m + ' ' : '') + 'Count in observations (days, runs or entries), not weeks.' : m; },
  dup_perf: dup('perf'), dup_health: dup('health'), dup_learn: dup('learn'),
  oneseat: t => /\b(and|both|mainly|or|with help from)\b/i.test(t) ? 'One seat only, not two.' : '',
};

// The gate says Not yet: the sheet waits, so it is not locked and has no lock date.
export const optional = v => (v.gate_decision === 'Not yet' ? ['locked', 'locked_on'] : []);

export function hints(v) {
  const out = [], at = hinter(out);
  if (v.gate_decision === 'Not yet' && v.locked === true) at(null, null, 'gate_decision', 'not_yet', 'The gate says Not yet, so the sheet waits and is not locked. Clear the lock tick.');
  if (/^Reported/.test(str(v.baseline_status))) at(null, null, 'baseline_status', 'reported', 'Your baseline is not frozen yet. Cite the reported figure for now, and add a dated note beside it once it is frozen in Bonus 4, Lesson 5.');
  const c = str(v.rollback_count);
  if (v.rollback_unit === 'Days' && /^\d+$/.test(c) && Number(c) > 10) at(null, null, 'rollback_unit', 'window', 'Your window is 7 to 10 days. A condition of more than 10 days can never be met inside it.');
  return out;
}

export function extra(v) {
  const missing = [];
  if (v.gate_decision === 'Not yet' && v.locked === true) missing.push({ field: 'locked', message: 'The gate says Not yet, so the sheet waits and is not locked. Clear this tick.' });
  return { missing, notes: [] };
}
