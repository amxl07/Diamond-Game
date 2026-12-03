// B1_D2V2 Step 1: Find Your Anchor. Ported from the worksheet's custom_logic_source; messages word for word.
// The worksheet wraps its chain problems in "Fix before you download: ..."; the app lists each one.
import { WORKSHEETS } from '../../config/generated/worksheets.js';
import { dataRows, declared, filled, isNo, isYes } from '../fields.js';
import { layerCoverage } from './B1L3.js';

const SOL = /\b(improve|improved|improving|fix|fixed|fixing|training|train|culture|discipline|communication|leadership)\b/i;
const REC = /\b(should|must|ought|needs? to|we need|i need)\b/i;
const PERS = /\bmy\s+\w+\s+(manager|staff|team|accountant|supervisor|coordinator|boss|partner)\b/i;
const CODE = /^S[1-3]-\d{2}$/i;
const up = s => String(s).toUpperCase();

function ms(t, a) {
  const m = [];
  if (SOL.test(t)) m.push('Solution word. Describe what is missing, not what to do about it.');
  if (REC.test(t)) m.push(a ? 'This reads like a recommendation. Say what is missing, not what is needed.' : 'This reads like a recommendation. Say what is absent.');
  if (PERS.test(t)) m.push('This may describe a person. Describe what is absent in the structure.');
  return m.join(' ');
}

export const flags = {
  anchor_draft: t => ms(t, 1),
  issue: t => ms(t, 0),
  split: t => (/[.!?]\s+\S/.test(t) || /,\s+and\s/i.test(t) || /;/.test(t)) ? 'This may hold more than one statement. If so, split it into separate entries.' : '',
  code: t => (t && !CODE.test(t)) ? 'Use the entry code from your Pain Scan Record, for example S1-04.' : '',
  cid: t => (t && !/^C\d+$/i.test(t)) ? 'Use the pair number from your B1L4 worksheet, for example C1.' : '',
};

const label = n => WORKSHEETS.B1_D2V2.fields.find(f => f.name === n).label;
const MUST_BE_YES = ['q1_issue_contradictions', 'q2_explains_most', 'q3_structure', 'q4_everyone_changes', 'stranger_could_follow', 'points_same_way_as_draft'];
const MISTAKES = ['mistake_one_dramatic_conversation', 'mistake_describes_person', 'mistake_missing_links', 'mistake_secret_recommendation', 'mistake_too_broad', 'mistake_opinions_as_contradictions'];

// The owner's readiness to lock the Anchor (the owner's half of L5; the coach's four-question test is Phase 3).
// Returns what is not ready, in the worksheet's words; [] when ready.
export function lockNotReady(v) {
  const w = [];
  if (!declared(v.locked_declaration)) w.push('tick “I name this Anchor in my own words”');
  for (const n of MUST_BE_YES) if (!isYes(v[n])) w.push('“' + label(n).split(':')[0].slice(0, 60) + '” is not “Yes”');
  for (const n of MISTAKES) if (!isNo(v[n])) w.push('a common mistake is not answered “No”'); // G15: "No" passes here
  if (v.truth_check_done !== true) w.push('the truth check is not done');
  for (const { i, row } of dataRows(WORKSHEETS.B1_D2V2, v, 'issues')) if (!isYes(row.recurrence_confirmed)) w.push('SI' + (i + 1) + ' recurrence is not confirmed');
  return [...new Set(w)];
}

export function extra(v, def) {
  const missing = layerCoverage(v, def, 'verbatim');
  const codes = new Set(dataRows(def, v, 'entries').map(x => x.row.entry_code).filter(Boolean).map(up));
  const issues = dataRows(def, v, 'issues'), has = new Set(), p = [];
  for (const { row: r, i } of dataRows(def, v, 'chain')) {
    const id = 'CH' + (i + 1);
    if (r.issue_id) { if (parseInt(r.issue_id.slice(2), 10) > issues.length) p.push(id + ': ' + r.issue_id + ' is not one of your issues'); has.add(r.issue_id); }
    for (const k of ['entry_code_a', 'entry_code_b']) if (r[k] && !codes.has(up(r[k]))) p.push(id + ': ' + r[k] + ' is not one of the entries you listed in section 2');
    if (r.entry_code_a && r.entry_code_b && up(r.entry_code_a) === up(r.entry_code_b)) p.push(id + ': the two codes must be different entries');
  }
  for (let i = 1; i <= issues.length; i++) if (!has.has('SI' + i)) p.push('SI' + i + ' has no link in the chain');
  for (const message of p) missing.push({ field: 'chain', message });
  if (v.lock_status === 'Locked') {
    const w = lockNotReady(v);
    if (w.length) missing.push({ field: 'lock_status', message: 'You can lock only when everything is ready. Not ready: ' + w.join('; ') + '. Set the status to “Draft”, or finish the work first.', rule: 'Lock: not ready' });
  }
  return { missing, notes: [] };
}
