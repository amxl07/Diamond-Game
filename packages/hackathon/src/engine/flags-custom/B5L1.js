// B5L1 Activity Inventory and Loop Choice (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source;
// messages word for word. The calculation is calcs-bonus4-6.js loops; its result message's warnings are hints (HK-49).
import { dataRows } from '../fields.js';
import { loopStats, NONE } from '../calcs-bonus4-6.js';
import { str, hinter } from './_b46.js';

const VW = /\b(promptly|soon|as needed|appropriate|appropriately|regularly|serious enough|on time|timely|quickly|asap|sort it out|handle it)\b/i;
const FEEL = /\b(unsure|uncertain|uncomfortable|risky|feels?|feeling|serious|not sure|if needed)\b/i;
export const flags = {
  act: t => /\b(he|she|his|her|him)\b/i.test(t) ? 'Describe the activity, not the person. Use a seat if you must refer to someone.' : '',
  vague: t => {
    const m = t.match(VW), o = [];
    if (m) o.push('Vague word: “' + m[0].toLowerCase() + '”. Replace it with something anyone could check, such as a number of working days or hours.');
    if (FEEL.test(t)) o.push('That reads like a feeling. Use a definition anyone could check.');
    return o.join(' ');
  },
};

export function hints(v, def) {
  const out = [], at = hinter(out), rows = v.activities || [];
  const n = rows.filter(r => r?.selected === 'Yes').length;
  rows.forEach((r, i) => {
    if (!r) return;
    if (r.moves === NONE) at('activities', i, 'moves', 'leave_alone', 'It moves none of the four things. Leave it alone.');
    if (r.selected === 'Yes') {
      const m = [];
      if (r.moves === NONE) m.push('It moves none of the four things, so it does not earn a loop. Choose another.');
      if (r.repeats === 'No') m.push('It does not repeat. An Operating Loop is for an activity that repeats.');
      if (n > 3) m.push('You have chosen more than three. Choose exactly three.');
      at('activities', i, 'selected', 'selected', m.join(' '));
    }
  });
  const s = loopStats(v, def);
  if (s.complete) {
    if (s.kept < 3) at(null, null, 'kept_count', 'few_loops', 'Fewer than three earn a loop. Look again for activities that move customer satisfaction, delivery reliability, profit or operational stability.');
    else if (s.chosen === 3 && s.linked === 0) at(null, null, 'chosen_count', 'not_linked', 'None of your three is marked as sitting in the flow you steadied in Step 2 or around a seat from Step 3. Ideally at least one does, because the loop is there to protect what you built. This is a warning, not a block.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [];
  for (const { row: r, i } of dataRows(def, v, 'activities')) {
    if (r.selected !== 'Yes') continue;
    const nm = 'Activity ' + (i + 1) + ': ';
    if (r.moves === NONE) missing.push({ field: 'activities', row: i, message: nm + 'it moves none of the four things, so it cannot be one of your three.' });
    else if (!str(r.going_wrong)) missing.push({ field: 'activities', row: i, message: nm + 'write what going wrong looks like, in a form anyone could check.' });
  }
  const s = loopStats(v, def);
  if (s.complete && s.chosen !== 3) missing.push({ field: 'activities', message: 'Choose exactly three. You have chosen ' + s.chosen + '.' });
  return { missing, notes: [] };
}
