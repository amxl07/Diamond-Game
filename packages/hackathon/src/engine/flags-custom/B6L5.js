// B6L5 Pace Review and Result Record (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source; messages
// word for word. The calculation is calcs-bonus4-6.js result (B6L5.result, not B3L5's).
import { resultStats, isNumber, dirOf } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

const MEM = /\b(i think|i feel|i believe|i guess|probably|maybe|not sure|from memory|i remember|i assume)\b/i;
export const flags = {
  ev: t => (t && MEM.test(t) ? 'That reads like memory or opinion. Point to a record or a log.' : ''),
  later: t => /\bday\s*180\b|\b\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(t) ? 'No fixed date is needed. Say when and how you will look again, such as after your next cycle.' : '',
  unexp: t => /\b(explains?|explained|which is why|that is why|that’s why|that's why|because)\b/i.test(t) ? 'Keep it separate. Do not use unexpected learning to explain a miss.' : '',
  nextgate: t => (/\b(start|launch|begin)\b/i.test(t) && !/\bgate\b/i.test(t)) ? 'A second initiative goes through the gate again. Say so.' : '',
};

export function hints(v) {
  const out = [], at = hinter(out), q1 = v.q1_strain_increased, q2 = v.q2_temporary_or_recurring, m = [];
  if (q1 === 'Yes' && q2 === 'No strain to judge') m.push('You said strain increased, so say whether it is temporary or recurring.');
  if (q1 === 'No' && (q2 === 'Temporary' || q2 === 'Recurring')) m.push('You said strain did not increase, so there is none to judge. Check your answers.');
  at(null, null, 'q2_temporary_or_recurring', 'strain', m.join(' '));
  if (q1 === 'Yes' && q2 === 'Recurring' && v.q4_pace_decision === 'Maintain') at(null, null, 'q4_pace_decision', 'asymmetry', 'Strain is recurring. The asymmetry rule says slow down immediately. Check your decision.');
  const oc = str(v.outcome), rb = v.rolled_back, s = resultStats(v), n = [];
  if (oc === 'Rolled back' && rb === 'No') n.push('You chose Rolled back, but answered No to “Did I roll back during the window?”.');
  if (oc && oc !== 'Rolled back' && rb === 'Yes') n.push('You rolled back during the window, so the outcome would normally be Rolled back. Check.');
  if (s.complete && !s.bad) {
    if (oc === 'Confirmed' && (s.nx > 0 || s.te > 0)) n.push('Confirmed means the evidence closely matches, but ' + (s.nx + s.te) + ' number(s) are not read as expected. Check your outcome.');
    if (oc === 'Not confirmed' && s.ex === 3) n.push('All three numbers were read as expected. Check your outcome.');
  }
  at(null, null, 'outcome', 'outcome', n.join(' '));
  (v.results || []).forEach((r, i) => {
    if (!r) return;
    const a = str(r.locked_start), b = str(r.observed_value), e = str(r.expected_direction), rd = str(r.read), w = [];
    if (a && !isNumber(a)) at('results', i, 'locked_start', 'number', 'Enter a number only. Put the unit in the name on your lock sheet.');
    if (b && !isNumber(b)) w.push('Enter a number only.');
    else if (isNumber(a) && isNumber(b) && e && rd) {
      const d = dirOf(a, b);
      if (rd === 'As I expected' && ((e === 'Up' && d !== 'Up') || (e === 'Down' && d !== 'Down'))) w.push('Your numbers show ' + d + ' against the locked start, but you locked ' + e + ' and read it as expected. Check your reading.');
      if (rd === 'As I expected' && e === 'Hold' && d !== 'Same') w.push('Hold means the number stays near its start. Yours moved ' + d + '. Check whether it held inside your rollback trigger.');
      if (rd === 'Not as I expected' && ((e === 'Up' && d === 'Up') || (e === 'Down' && d === 'Down') || (e === 'Hold' && d === 'Same'))) w.push('Your number moved the way you locked, but you read it as not as expected. Check your reading.');
    }
    at('results', i, 'read', 'read', w.join(' '));
  });
  return out;
}

export function extra(v) {
  const missing = [], need = (field, message, row) => missing.push({ field, ...(row != null ? { row } : {}), message });
  (v.results || []).forEach((r, i) => {
    const a = str(r?.locked_start), b = str(r?.observed_value);
    if (a && !isNumber(a)) need('results', 'Row ' + (i + 1) + ': enter a number only for the locked starting value.', i);
    else if (b && !isNumber(b)) need('results', 'Row ' + (i + 1) + ': enter a number only for the observed value.', i);
  });
  if (v.rolled_back === 'Yes' && !str(v.rollback_facts)) need('rollback_facts', 'Required if you rolled back.');
  if (/^Interim/.test(str(v.outcome))) {
    if (!str(v.why_interim)) need('why_interim', 'Required if the outcome is Interim.');
    if (!str(v.review_later)) need('review_later', 'Required if the outcome is Interim.');
  }
  if (v.learning_kept_separate === 'No') need('learning_kept_separate', 'Keep unexpected learning separate from the three numbers and never use it to explain a miss. Then answer Yes.');
  return { missing, notes: [] };
}
