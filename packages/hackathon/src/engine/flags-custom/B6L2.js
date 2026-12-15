// B6L2 Initiative Statement and the Gate (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source;
// messages word for word. Its q4 flag reads the answer to question 4 as well as the note, so it takes the values.
import { str, hinter } from './_b46.js';

const RES = /^\s*(improve|increase|reduce|boost|grow|enhance|better|fix|raise|lower)\b/i;
const CHG = /\b(add|build|introduce|create|set|start|write|change|replace|remove|standardi[sz]e|record|log|install|hold|run|adopt|use|assign|define|track|send|move|launch|put|require|publish|schedule)\b/i;
const PROB = /\b(is|are|keeps?)\s+(slipping|falling|dropping|declining|late|running late|low|going down)\b|\b(slipping|falling|declining)\b|\bcustomers?\s+complain|\bcomplaints?\s+(are|keep)\b/i;
const MEM = /\b(i think|i feel|i believe|i guess|probably|maybe|not sure|from memory|i remember|i assume)\b/i;
const OUTSIDE = /\b(networking|video|webinar|youtube|instagram|linkedin|podcast|someone (told|sent|recommended)|a friend|recommended|salesperson)\b/i;
const OPINION = 'That reads like memory or opinion. Point to a record or a log.';

export const flags = {
  init: t => {
    if (!t) return '';
    const m = [];
    if (/[.!?]\s+[A-Z]/.test(t)) m.push('Write one sentence.');
    if (PROB.test(t) && !CHG.test(t)) m.push('This reads like a problem, something undesirable. An initiative is a specific, deliberate change you will build.');
    if (RES.test(t) && !CHG.test(t)) m.push('This names a result, not a change. Say what you will build or change.');
    if ((t.match(/\b(improve|reduce|tighten|increase|boost|cut|raise|lower)\b/gi) || []).length >= 2) m.push('Two or more aims in one sentence? That can be three initiatives wearing one sentence. One change, one driver, something you can watch.');
    return m.join(' ');
  },
  drv: t => /\band\b|,|;|&|\+/i.test(t) ? 'More than one driver? If you cannot get yours under one driver, you have two ideas hiding in one.' : '',
  src: t => OUTSIDE.test(t) ? 'An initiative should come from your own evidence, not from a networking event or a video someone sent you.' : '',
  ev: t => (t && MEM.test(t) ? OPINION : ''),
  q4: (t, v = {}) => {
    if (v.q4_emotional_push === 'No' && t.split(/\s+/).filter(Boolean).length < 6) return 'A quick No? Ask whether it was the evidence speaking or your pride, and say what shows it.';
    return MEM.test(t) ? OPINION : '';
  },
};

// Each answer, clean or not: Yes to questions 1 to 3, not Yes to 4, No to 5. Null until all five are answered.
const clean = v => {
  const a = ['q1_absorb', 'q2_structural_reason', 'q3_reversible', 'q4_emotional_push', 'q5_other_major_issue'].map(k => v[k]);
  return a.some(x => !str(x)) ? null : [a[0] === 'Yes', a[1] === 'Yes', a[2] === 'Yes', a[3] !== 'Yes', a[4] === 'No'];
};

export function hints(v) {
  const out = [], at = hinter(out), c = clean(v), d = v.gate_decision, s = str(v.stopped_by_question), m = [];
  if (c && d === 'Go') {
    const u = c.map((x, i) => (x ? null : i + 1)).filter(Boolean);
    if (u.length) m.push('You chose Go, but question' + (u.length > 1 ? 's ' : ' ') + u.join(', ') + (u.length > 1 ? ' do' : ' does') + ' not come back clean. The gate says Not yet when an answer is not clean. Check your decision.');
  }
  if (c && d === 'Not yet' && c.every(Boolean)) m.push('All five answers come back clean. A Not yet is allowed, but say which question stopped you and why.');
  at(null, null, 'gate_decision', 'gate', m.join(' '));
  const n = [];
  if (d === 'Go' && s) n.push('You chose Go, so no question stopped you. Clear this box.');
  if (d === 'Not yet' && s && c && c[parseInt(s, 10) - 1]) n.push('That answer comes back clean. Check which question stopped you.');
  at(null, null, 'stopped_by_question', 'stopped_by', n.join(' '));
  return out;
}

export function extra(v) {
  const missing = [], need = (field, message) => missing.push({ field, message });
  if (v.problem_not_initiative === 'No') need('problem_not_initiative', 'Rewrite your sentence as a deliberate change you will build, then answer Yes.');
  if (v.one_driver === 'No') need('one_driver', 'Choose one change under one driver, then answer Yes.');
  if (['Partly', 'Yes'].includes(v.q4_emotional_push) && !str(v.q4_note)) need('q4_note', 'Required when your answer is Partly or Yes. Write it honestly.');
  if (v.gate_decision === 'Not yet' && !str(v.stopped_by_question)) need('stopped_by_question', 'Required when the decision is Not yet.');
  return { missing, notes: [] };
}
