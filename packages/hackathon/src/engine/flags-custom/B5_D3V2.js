// B5_D3V2 Keep the Rhythm, Bonus 5 version (derived spec; it exports as D3V2, but it is not the flagship D3V2, HK-61).
// Ported from the worksheet's custom_logic_source; messages word for word. The worksheet shows its first blocking
// problem; the app lists each loop's first.
import { str, lines, hinter } from './_b46.js';

const VW = /\b(promptly|soon|as needed|appropriate|appropriately|regularly|serious enough|on time|timely|quickly|asap|sort it out|handle it)\b/i;
export const VAGUE = VW; // his flag words for M8-B, found in the record (derived.loopChecks)
const FEEL = /\b(unsure|uncertain|uncomfortable|risky|feels?|feeling|serious|not sure|if needed)\b/i;
const MEM = /\b(i['’]m sure|i am sure|i think|memory|remember|trust me|probably)\b/i;
const TIME = /\b(same day|within|hours?|days?|by|before|today|tomorrow|\d)/i;
const NW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const nums = t => [...(t.match(/\d+(\.\d+)?/g) || []).map(Number), ...t.toLowerCase().split(/[^a-z]+/).filter(w => NW[w] != null).map(w => NW[w])];
const isNum = x => /^\d+(\.\d+)?$/.test(str(x)) && Number(x) > 0;
const norm = s => str(s).toLowerCase().replace(/^the\s+/, '').replace(/[^a-z ]/g, '').trim();

export const flags = {
  vague: t => {
    const m = t.match(VW), o = [];
    if (m) o.push('Vague word: “' + m[0].toLowerCase() + '”. Replace it with a number or a condition.');
    if (FEEL.test(t)) o.push('That reads like a feeling. Use a condition anyone could check.');
    return o.join(' ');
  },
  oneseat: t => /\b(and|both|mainly|or|with help from)\b/i.test(t) ? 'One seat only, not two. Assisting is not owning.' : '',
  evidence: t => MEM.test(t) ? 'That is memory, not evidence. Name something recorded and checkable.' : '',
  when: t => {
    const o = [], m = t.match(VW);
    if (m) o.push('Vague word: “' + m[0].toLowerCase() + '”.');
    if (t && !TIME.test(t)) o.push('Say when the answer comes back, with a time, so the loop owner can act on it.');
    return o.join(' ');
  },
};

export const MISTAKES = ['mistake_vague_word', 'mistake_two_owners', 'mistake_escalation_is_feeling', 'mistake_correction_sort_it_out', 'mistake_evidence_is_memory'];

export function hints(v) {
  const out = [], at = hinter(out), rs = v.loops || [];
  rs.forEach((r, i) => {
    if (!r) return;
    const m = [], a = norm(r.activity);
    if (a) rs.forEach((q, j) => { if (j !== i && norm(q?.activity) === a) m.push('Loop ' + (i + 1) + ' and loop ' + (j + 1) + ' describe the same activity. Choose three different ones.'); });
    const os = norm(r.owner_seat), es = norm(r.escalates_to_seat);
    if (os && es && os === es) m.push('The loop owner and the escalation seat are the same. A seat cannot escalate to itself.');
    at('loops', i, 'loop_id', 'loop', [...new Set(m)].join(' '));
    const th = str(r.escalation_threshold_number), cond = str(r.escalation_condition);
    if (th && !isNum(th)) at('loops', i, 'escalation_threshold_number', 'threshold', 'Enter a number greater than 0.');
    else if (th && cond && !nums(cond).includes(Number(th))) at('loops', i, 'escalation_threshold_number', 'threshold', 'I do not see the number ' + th + ' in your escalation condition. The threshold should be the number in the condition above.');
    const ct = str(r.correction_time_number);
    if (ct && !isNum(ct)) at('loops', i, 'correction_time_number', 'correction_time', 'Enter a number greater than 0.');
    if (r.stranger_test === 'No') at('loops', i, 'stranger_test', 'stranger_test', 'Read it as a new employee in their first week. Underline every place you would have to ask someone, replace each with a number or a condition, then answer Yes.');
    for (const k of MISTAKES) if (r[k] === 'Yes') at('loops', i, k, 'mistake', 'Fix the record, then answer No.');
    if (r.no_early_stepin === 'No') at('loops', i, 'no_early_stepin', 'early_stepin', 'The boundary runs both ways. The seat holder does not guess whether something is serious enough, and you do not get to step in earlier just because the order happened to cross your desk.');
  });
  return out;
}

export function extra(v) {
  const missing = [];
  (v.loops || []).forEach((r, i) => {
    if (!r) return;
    const n = 'Loop ' + (i + 1) + ': ', ct = str(r.correction_time_number), th = str(r.escalation_threshold_number);
    let m = '';
    if (ct && !isNum(ct)) m = n + 'the correction time must be a number greater than 0.';
    else if (th && !isNum(th)) m = n + 'the escalation threshold must be a number greater than 0.';
    else if (str(r.correction_steps) && lines(r.correction_steps).length < 2) m = n + 'list the correction steps in order, one per line. At least two.';
    else if (str(r.evidence_items) && lines(r.evidence_items).length < 2) m = n + 'name at least two observable evidence items, one per line.';
    else if (r.stranger_test === 'No') m = n + 'read the record as a new employee, replace every vague word, then answer Yes to the stranger test.';
    else if (MISTAKES.some(k => r[k] === 'Yes')) m = n + 'one of the five common mistakes is still in the record. Fix it, then answer No.';
    else if (r.no_early_stepin === 'No') m = n + 'the loop only works if you do not step in earlier than your escalation condition says.';
    else if (str(r.version_no) && str(r.version_no) !== '1' && !str(r.revision_reason)) m = n + 'this is version ' + str(r.version_no) + '. Write the date and the reason for the revision.';
    if (m) missing.push({ field: 'loops', row: i, message: m });
  });
  return { missing, notes: [] };
}
