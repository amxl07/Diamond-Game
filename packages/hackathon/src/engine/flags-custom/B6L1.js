// B6L1 Ideas Alive and the Three Principles (derived spec, Phase 8a). Ported from the worksheet's custom_logic_source;
// messages word for word. It has no custom flags and no calculation.
import { dataRows } from '../fields.js';
import { str, hinter } from './_b46.js';

export const flags = {};
const isCount = x => /^\d+$/.test(str(x)) && Number(x) <= 99;
const notFrozen = v => /^Not yet/.test(str(v.baseline_frozen));

// Not choosing to list the ideas: the list may be empty.
export const optional = v => (v.list_ideas !== 'Yes' ? ['ideas_list'] : []);

export function hints(v, def) {
  const out = [], at = hinter(out), a = v.ideas_alive, b = v.ideas_moved_frozen;
  if (isCount(a) && isCount(b) && Number(b) > Number(a)) at(null, null, 'ideas_moved_frozen', 'more_than_alive', 'This is more than the number of ideas alive. It cannot be.');
  else if (notFrozen(v) && isCount(b) && Number(b) > 0) at(null, null, 'ideas_moved_frozen', 'not_frozen', 'You have not frozen a baseline yet, so no idea can have moved it. Check this count.');
  if (v.list_ideas === 'Yes') {
    const rows = dataRows(def, v, 'ideas_list').filter(x => str(x.row.idea_text) && str(x.row.moved_frozen)), n = rows.length, mv = rows.filter(x => x.row.moved_frozen === 'Yes').length, m = [];
    if (n && isCount(a) && Number(a) !== n) m.push('You listed ' + n + ' ideas but entered ' + a + ' as ideas alive. Make them match, or add the missing ideas.');
    if (n && isCount(b) && Number(b) !== mv) m.push('You marked ' + mv + ' ideas as having moved your frozen number but entered ' + b + '.');
    at(null, null, 'list_ideas', 'list', m.join(' '));
  }
  for (const { row: r, i } of dataRows(def, v, 'ideas_list'))
    if (r.moved_frozen === 'Yes' && notFrozen(v)) at('ideas_list', i, 'moved_frozen', 'not_frozen', 'You have not frozen a baseline yet, so this idea cannot have moved it.');
  return out;
}

export function extra(v, def) {
  const missing = [];
  if (isCount(v.ideas_alive) && isCount(v.ideas_moved_frozen) && Number(v.ideas_moved_frozen) > Number(v.ideas_alive))
    missing.push({ field: 'ideas_moved_frozen', message: 'This cannot be more than the number of ideas alive.' });
  if (v.list_ideas !== 'Yes' && dataRows(def, v, 'ideas_list').length)
    missing.push({ field: 'ideas_list', message: 'You have written ideas but not answered Yes to “Do I want to list my ideas below?”. Answer Yes, or clear the list.' });
  return { missing, notes: [] };
}
