// B1L4 Contradictions and Emotional Cost. Ported from the worksheet's custom_logic_source; messages word for word.
// The worksheet wraps its row problems in "Complete before you download: ..."; the app lists each one.
import { dataRows, filled, isNo, isYes } from '../fields.js';

const SOL = /\b(improve|improved|improving|fix|fixed|fixing|training|train|culture|discipline|communication|leadership)\b/i;
const REC = /\b(should|must|ought|needs? to|we need|i need)\b/i;
const CODE = /^S[1-3]-\d{2}$/i;
const up = s => String(s).toUpperCase();

export const flags = {
  code: t => (t && !CODE.test(t)) ? 'Use the entry code from your Pain Scan Record, for example S1-04.' : '',
  missing: t => {
    const m = [];
    if (SOL.test(t)) m.push('Solution word. Say what is absent, not what to do about it.');
    if (REC.test(t)) m.push('This reads like a recommendation. Say what is absent.');
    return m.join(' ');
  },
};

const COST = [['intensity', 'intensity'], ['frequency', 'frequency'], ['stakes', 'stakes'], ['overall_emotional_cost', 'overall Emotional Cost'],
  ['missing_condition', 'missing condition'], ['economic_pull', 'economic pull']];

export function extra(v, def) {
  const missing = [], notes = [], rows = dataRows(def, v, 'contradictions');
  let nc = 0;
  for (const { row: r, i } of rows) {
    const id = 'C' + (i + 1);
    if (isNo(r.same_subject)) notes.push(id + ' is about two different subjects: that is two topics, not a contradiction.');
    const a = r.entry_code_a, b = r.entry_code_b;
    if (a && b && up(a) === up(b)) missing.push({ field: 'contradictions', row: i, message: id + ': the two codes must be different entries' });
    else if (CODE.test(a) && CODE.test(b) && up(a).slice(0, 2) === up(b).slice(0, 2)) notes.push(id + ': both entries are from the same scan. A contradiction needs at least two people.');
    if (isYes(r.same_subject) && isNo(r.both_can_be_true)) {
      nc++;
      const miss = COST.filter(([k]) => !filled(r[k])).map(([, words]) => words);
      if (miss.length) missing.push({ field: 'contradictions', row: i, message: id + ' is a contradiction: complete ' + miss.join(', ') });
    }
  }
  if (rows.length >= 3 && nc < 3) notes.push('Only ' + nc + ' of your pairs ' + (nc === 1 ? 'is a contradiction' : 'are contradictions') + '. The script asks for at least three. If you can, run another scan and look again.');
  return { missing, notes };
}
