// B1L2 Boundary and Person Register. Ported from the worksheet's custom_logic_source; messages word for word.
import { dataRows, isYes } from '../fields.js';

const TITLE = /\b(manager|director|head|supervisor|ceo|md|officer|chairman|boss|owner|vp|president)\b/i;

export const flags = {
  func: t => TITLE.test(t) ? 'This looks like a job title. Describe the function: what the person does in the chain.' : '',
};

export function extra(v, def) {
  const n = dataRows(def, v, 'register').filter(x => isYes(x.row.almost_forgotten)).length;
  const missing = n > 1 ? [{ field: 'register', message: 'Tick “the function I almost forgot” for one person at most.', rule: 'Register: one function almost forgotten at most' }] : [];
  return { missing, notes: [] };
}
