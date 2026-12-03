// B2L2 Workflow Map and Execution Events. Ported from the worksheet's custom_logic_source; messages word for word.
// The worksheet's "press Count my rescues again" check has no place here: the app always calculates the count.
import { filled, YES_NO } from '../fields.js';

const SOL = /\b(improve|fix|fixed|new system|training|train|discipline|culture|should)\b/i;
const INTERP = /\b(communicat\w*|poor|bad|attitude|ownership|commitment|careless\w*|lazy)\b/i;

export const flags = {
  datefact: t => (t && !/\d/.test(t) && !/not\s+proven/i.test(t)) ? 'Write a real date from your records, or “not proven”. Words like “usually” or “last week” are not dates.' : '',
  dateend: t => (t && !/\d/.test(t) && !/not\s+proven|not\s+finished/i.test(t)) ? 'Write a real date, “not proven”, or “not finished yet”.' : '',
  handoff: t => /\b(phone|called|told|verbal|remember\w*|mention\w*|usually|whatsapp)\b/i.test(t) ? 'Nothing written down? A handover that depends on someone remembering to call is a hope. Record it exactly as it is. Do not fix it now.' : '',
  eventfact: t => {
    const m = [];
    if (/[.!?]\s+\S/.test(t) || /;/.test(t) || /,\s+and\s/i.test(t)) m.push('This may hold more than one event. If so, split it: one event per entry.');
    if (SOL.test(t)) m.push('This sounds like a fix. Record only what happened.');
    if (/\bbecause\b/i.test(t)) m.push('“Because” may be a cause you have not proven. Write what happened, not why.');
    if (INTERP.test(t)) m.push('This sounds like an interpretation. Write what happened, on which date, at which seat.');
    return m.join(' ');
  },
};

export function extra(v) {
  const n = parseInt(v.order_no, 10), d = v.differs_from_order_1;
  const answered = filled(d) && YES_NO[d] !== null; // "Not applicable (this is order 1)" is no answer for orders 2 and 3
  const missing = n > 1 && !answered ? [{ field: 'differs_from_order_1', message: 'Required for orders 2 and 3.', rule: 'Different customer from order 1' }] : [];
  return { missing, notes: [] };
}
