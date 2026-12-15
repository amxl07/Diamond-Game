// B5L3 Deviation Log (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source; messages word for word.
// The calculation is calcs-bonus4-6.js log; its result message's warnings are hints (HK-49). The worksheet shows its
// first blocking problem; the app lists each entry's first.
import { dataRows } from '../fields.js';
import { logStats, logProblem, late, LOOPS, NOTC, YC, NC, CM } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

const VW = /\b(promptly|soon|as needed|appropriate|appropriately|regularly|serious enough|on time|timely|quickly|asap|sort it out|sorted|handle it|handled|dealt with|taken care of)\b/i;
const CAUSE = /\b(because|due to|as a result of|so that|reason being)\b/i;
const EMO = /\b(unhappy|angry|upset|annoyed|frustrated|furious|disappointed|worried|stressed|chaos|mess|terrible|awful|again)\b/i;
const MEM = /\b(i['’]m sure|i am sure|i think|memory|remember|trust me|probably)\b/i;
const isNum = x => /^\d+(\.\d+)?$/.test(str(x)) && Number(x) > 0;

export const flags = {
  datefact: t => (t && !/\d/.test(t)) ? 'Write a real date from your records. Words like “usually” or “last week” are not dates.' : '',
  fact: t => {
    const o = [];
    if (CAUSE.test(t)) o.push('That gives a reason. Record what happened, not why you think it happened.');
    if (EMO.test(t)) o.push('Emotional or blaming wording. Record who, what and when.');
    return o.join(' ');
  },
  steps: t => { const m = t.match(VW); return m ? 'Not a step in order: “' + m[0].toLowerCase() + '”. List what was actually done, one step per line.' : ''; },
  evidence: t => MEM.test(t) ? 'That is memory, not evidence. Name something recorded and checkable.' : '',
};

// "No" to a deviation in the window: the log may be empty.
export const optional = v => (v.any_deviation === 'No' ? ['deviation_log'] : []);

export function hints(v, def) {
  const out = [], at = hinter(out);
  for (const { row: r, i } of dataRows(def, v, 'deviation_log')) {
    const T = (field, key, message) => at('deviation_log', i, field, key, message);
    if (r.standard_broken === 'No') T('standard_broken', 'not_a_deviation', 'If the agreed standard was not broken, it is not a deviation. Remove this entry, or check the deviation definition in your record.');
    if (r.noticed_first_by === 'The owner') T('noticed_first_by', 'owner_first', 'A rhythm that works catches deviations before you do. If you are the first to notice, the loop is not doing its job yet.');
    if (r.correction_followed_in_order === 'No') T('correction_followed_in_order', 'not_followed', 'If the agreed correction was not followed, ask which part of the record was missing or vague. Record what actually happened.');
    const a = str(r.agreed_time_number), t = str(r.time_taken_number);
    if (a && !isNum(a)) T('agreed_time_number', 'number', 'Enter a number greater than 0.');
    if (t && !isNum(t)) T('time_taken_number', 'number', 'Enter a number greater than 0.');
    else if (late(r)) T('time_taken_number', 'late', 'Later than the agreed time, so this will not count as closed on time.');
    const m = [];
    if (r.escalation_required === 'Yes' && r.escalated === 'No') m.push('Escalation was required but did not happen. Which of the six parts failed?');
    if (r.escalation_required === 'No' && r.escalated === 'Yes') m.push('It was escalated although your condition did not require it. Is the condition clear to the loop owner?');
    T('escalated', 'escalation', m.join(' '));
    const e = r.escalated, ec = str(r.escalated_by_condition), n = [];
    if (e === 'Yes' && ec === NOTC) n.push('It was escalated, so say whether the condition was actually met.');
    if (e === 'No' && ec && ec !== NOTC) n.push('It was not escalated, so choose “Not applicable (not escalated)”.');
    if (ec === NC) n.push('The condition was not met, so this was an escalation outside the rule. Is the condition clear?');
    T('escalated_by_condition', 'condition', n.join(' '));
    const q = [], rs = str(r.owner_reason);
    if (r.owner_involved === 'No' && rs) q.push('You said you were not involved, so leave the reason blank.');
    if (r.owner_involved === 'Yes' && rs && rs !== CM) q.push('Treat this as a smoke detector. It tells you one of the six parts is missing or vague, usually the owner, the escalation rule or a number. Say which part failed in the next box.');
    if (rs === CM && ec !== YC) q.push('You chose “Condition met”, but the escalation line does not say the condition was met.');
    T('owner_reason', 'owner_reason', q.join(' '));
    if (r.solved_the_problem === 'No') T('solved_the_problem', 'not_solved', 'The correction did not solve the problem. Record that as a fact and do not explain it yet.');
  }
  if (!logProblem(v, def)) { // the warnings in the worksheet's result message
    const s = logStats(v, def);
    if (v.any_deviation === 'No') at(null, null, 'deviations_logged', 'quiet_window', 'No deviations logged. A quiet window needs checking, not applause. Check whether it is stable, whether nobody is watching closely, or whether the deviation was never defined precisely enough to catch anything. Do the spot check you planned.');
    else {
      const q = LOOPS.filter(k => s.by[k] === 0);
      if (q.length) at(null, null, 'deviations_by_loop', 'quiet_loop', q.join(' and ') + ' logged nothing. A quiet loop needs checking, not applause.');
      if (s.out) at(null, null, 'owner_outside_condition_count', 'smoke_detector', 'Each involvement outside the condition is a smoke detector. Ask which of the six parts failed.');
    }
  }
  return out;
}

export function extra(v, def) {
  const missing = [], rows = dataRows(def, v, 'deviation_log');
  if (v.any_deviation === 'No') {
    if (rows.length) missing.push({ field: 'deviation_log', message: 'You answered No, but the log has entries. Change the answer or clear the log.' });
    if (!str(v.quiet_note)) missing.push({ field: 'quiet_note', message: 'Required if no deviation happened.' });
  }
  for (const { row: r, i } of rows) {
    const n = 'Deviation ' + (i + 1) + ': ', ec = str(r.escalated_by_condition), rs = str(r.owner_reason);
    let m = '';
    if (str(r.agreed_time_number) && !isNum(r.agreed_time_number)) m = n + 'the agreed correction time must be a number greater than 0.';
    else if (str(r.time_taken_number) && !isNum(r.time_taken_number)) m = n + 'the time taken must be a number greater than 0.';
    else if (r.standard_broken === 'No') m = n + 'the agreed standard was not broken, so it is not a deviation. Remove the entry.';
    else if (r.escalated === 'Yes' && ec === NOTC) m = n + 'it was escalated, so say whether the condition was actually met.';
    else if (r.escalated === 'No' && ec && ec !== NOTC) m = n + 'it was not escalated, so choose “Not applicable (not escalated)”.';
    else if (r.owner_involved === 'Yes' && !rs) m = n + 'you were involved, so give the reason.';
    else if (r.owner_involved === 'No' && rs) m = n + 'you said you were not involved, so clear the reason.';
    else if (((r.owner_involved === 'Yes' && rs !== CM) || late(r)) && !str(r.part_that_failed)) m = n + 'which of the six parts failed? Choose one.';
    if (m) missing.push({ field: 'deviation_log', row: i, message: m });
  }
  return { missing, notes: [] };
}
