// B5L4 Rhythm Observation Cycle (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source; messages word
// for word. The calculation is calcs-bonus4-6.js cycle; its result message's warning is a hint (HK-49). The worksheet
// shows its first blocking problem; the app lists each.
import { loopProblem, cycleStats } from '../calcs-bonus4-6.js';
import { str, isInt, lines, hinter } from './_b46.js';

const CAUSE = /\b(because|due to|as a result of|so that|reason being)\b/i;
const REASON = 'That gives a reason. Say what the records show, and keep the explanation until more than one record supports it.';
export const flags = {
  datefact: t => (t && !/\d/.test(t)) ? 'Write a real date from your records.' : '',
  counted: t => {
    const o = [];
    if (t && !/\d/.test(t)) o.push('I see no count. Tie your reading to a count from your log.');
    if (CAUSE.test(t)) o.push(REASON);
    return o.join(' ');
  },
  reason: t => CAUSE.test(t) ? REASON : '',
  summ: t => {
    const o = [];
    lines(t).forEach((l, i) => {
      if (!/\d/.test(l)) o.push('Line ' + (i + 1) + ' has no count. Tie each statement to a count.');
      if (l.length > 180) o.push('Line ' + (i + 1) + ' is long. Keep each statement short and checkable.');
      if (CAUSE.test(l)) o.push('Line ' + (i + 1) + ' gives a reason. State the count, not the cause.');
    });
    if (t && lines(t).length > 5) o.push('More than five lines. A few short statements, not a page of prose.');
    return o.join(' ');
  },
};

const PRES = ['presented_date', 'loops_presented', 'audience_seats', 'facts_only', 'team_corrections', 'loop_owner_understood'];
const PRESX = [...PRES, 'loop_owner_would_still_ask', 'changes_made'];

export function hints(v) {
  const out = [], at = hinter(out);
  (v.loops || []).forEach((r, i) => {
    if (!r) return;
    const T = (field, key, message) => at('loops', i, field, key, message);
    T('runs', 'counts', loopProblem(r, i).replace(/^Loop \d: /, ''));
    const d = str(r.deviations), ru = str(r.runs);
    if (isInt(d) && Number(d) === 0 && isInt(ru) && Number(ru) > 0) T('quiet_loop_check', 'quiet', 'It ran and logged nothing. A loop with no deviations is not good news yet. You have to go and check, and say which of the three honest explanations it is.');
    else if (isInt(d) && Number(d) === 0 && isInt(ru) && Number(ru) === 0) T('quiet_loop_check', 'did_not_run', 'It did not run, so there is nothing to read from it.');
    if (isInt(r.noticed_first_owner) && Number(r.noticed_first_owner) > 0) T('noticed_first_owner', 'owner_first', 'A rhythm that works catches deviations before you do. If you are the first to notice, the loop is not doing its job yet.');
    if (isInt(r.owner_outside_condition) && Number(r.owner_outside_condition) > 0) T('owner_outside_condition', 'smoke_detector', 'Each one is a smoke detector: one of the six parts is missing or vague. Which part failed?');
  });
  const s = cycleStats(v), t = str(v.l3_deviations_total);
  if (t && isInt(t) && s.complete && !s.bad && Number(t) !== s.T.dev) at(null, null, 'l3_deviations_total', 'recount', 'Your three loops add up to ' + s.T.dev + ' deviations, but your Lesson 3 total is ' + t + '. Recount from your log.');
  if (s.complete && !s.bad && !isNaN(s.d1) && !isNaN(s.b3) && (s.T.out > s.b3 || s.T.out > s.d1))
    at(null, null, 'owner_outside_total', 'rising', 'A rising trend, even a small one, is usually the earliest sign that authority is slipping back to you.');
  return out;
}

export function extra(v) {
  const missing = [], need = (field, message, row) => missing.push({ field, ...(row != null ? { row } : {}), message });
  (v.loops || []).forEach((r, i) => {
    if (!r) return;
    const p = loopProblem(r, i);
    if (p) return need('loops', p, i);
    const d = str(r.deviations), ru = str(r.runs);
    if (isInt(d) && Number(d) === 0 && isInt(ru) && Number(ru) > 0) {
      if (!str(r.quiet_loop_check)) need('loops', 'Loop ' + (i + 1) + ': it ran and logged nothing, so say your honest reading of the silence.', i);
      else if (!str(r.quiet_loop_check_evidence)) need('loops', 'Loop ' + (i + 1) + ': say what you checked to find out. A spot check, not an assumption.', i);
    }
  });
  const sl = lines(v.summary_statements);
  if (str(v.summary_statements)) {
    if (sl.length < 3 || sl.length > 5) need('summary_statements', 'Write three to five lines, one statement per line. You have ' + sl.length + '.');
    else { const nc = sl.findIndex(l => !/\d/.test(l)); if (nc >= 0) need('summary_statements', 'Line ' + (nc + 1) + ' has no count. Tie each statement to a count.'); }
  }
  if (v.presented_to_team === 'Yes') {
    for (const k of PRES) if (!str(v[k])) need(k, 'Required if you presented.');
    if (v.facts_only === 'No') need('facts_only', 'Present facts only, with process before person, then answer Yes. If you did not, present again or answer No above.');
  }
  if (v.presented_to_team === 'No' && PRESX.some(k => str(v[k]))) need('presented_to_team', 'You answered No, but the presentation boxes have entries. Change the answer or clear them.');
  return { missing, notes: [] };
}
