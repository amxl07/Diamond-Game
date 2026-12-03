// B2L5 Test Log and Result. Ported from the worksheet's custom_logic_source; messages word for word.
// The result comes from calcs.js (test_result, with DEC-2), which the app always runs, so the worksheet's
// "press Calculate my result again" checks have no place here.
import { dataRows, declared, filled, isYes } from '../fields.js';

const SOL = /\b(improve|fix|fixed|new system|training|train|discipline|culture|should|we need|need to)\b/i;

export const flags = {
  datefact: t => (t && !/\d/.test(t) && !/not\s+proven/i.test(t)) ? 'Write a real date from your records. Words like “usually” or “last week” are not dates.' : '',
  nofix: t => SOL.test(t) ? 'This sounds like a fix. Say where the work gets stuck, not what to do.' : '',
  rescuedef: t => (!/stepped in/i.test(t) || !/agreed escalation/i.test(t)) ? 'Add to this definition, do not weaken it. A rescue is any time you stepped in, approved, fixed or chased, without being asked through the agreed escalation.' : '',
};

const FAILURE_NOTE = [['what_broke', 'What broke'], ['where_owner_stepped_in', 'Where I stepped in'], ['what_i_would_change', 'What I would change']];

export function extra(v, def) {
  const missing = [], need = (field, message, rule) => missing.push({ field, message, rule });
  for (const { row: r, i } of dataRows(def, v, 'test_log')) {
    const n = 'Run ' + (i + 1) + ': ';
    if (isYes(r.owner_rescue) && !filled(r.rescue_note)) need('test_log', n + 'write what you did.');
    else if (isYes(r.extra_effort) && !filled(r.extra_effort_note)) need('test_log', n + 'write what happened.');
    else if (isYes(r.workaround_seen) && !filled(r.workaround_note)) need('test_log', n + 'write what the workaround was.');
  }
  if (v.decision === 'Freeze the workflow') { // L11
    if (filled(v.result) && v.result !== 'Held') need('decision', 'Your log does not support a freeze. Choose “Write a failure note”.', 'Decision: freeze needs a result of Held');
    if (!declared(v.freeze_declaration)) need('freeze_declaration', 'Required if you freeze.', 'Tick “This is now my official way of working”');
  }
  if (v.decision === 'Write a failure note') // L13
    for (const [f, rule] of FAILURE_NOTE) if (!filled(v[f])) need(f, 'Required for a failure note.', rule);
  return { missing, notes: [] };
}
