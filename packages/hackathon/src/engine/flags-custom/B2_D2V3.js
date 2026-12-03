// B2_D2V3 Step 2: Fix the Flow. Ported from the worksheet's custom_logic_source; messages word for word.
// The spec lists no custom flags for this worksheet and attaches none to its fields, so these are ported but
// do not run until the client says where they go (HK-10). versiona is the worksheet's later version (NEWF).
import { dataRows, filled, isYes } from '../fields.js';

const BIG = /\b(crm|software|erp|app|hire|hiring|restructur\w*|rebuil\w*|new system|training|train)\b/i;

export const flags = {
  oneevent: t => (/[.!?]\s+\S/.test(t) || /;/.test(t) || /,\s+and\s/i.test(t)) ? 'This may hold more than one event. If so, split it: one event per entry.' : '',
  versiona: t => {
    const m = [];
    if (BIG.test(t)) m.push('This may be a bigger fix (Version A). What is the smallest change that stops this bottleneck?');
    if (t.split(/[.!?]+/).filter(x => x.trim()).length > 3) m.push('More than three sentences. Is this the smallest change?');
    return m.join(' ');
  },
  datefact: t => (t && !/\d/.test(t) && !/not\s+proven/i.test(t)) ? 'Write a real date from your records, or “not proven”. Words like “usually” or “last week” are not dates.' : '',
  q1: t => /\b(mainly|with help from|both|jointly|shared|together)\b/i.test(t) ? 'One seat only. Assisting is not owning. Do not write “mainly” or “with help from”.' : '',
  q4: t => /\b(probably|usually|roughly|more or less|mostly|about)\b/i.test(t) ? 'A clear line, not “probably done”. When is it genuinely complete?' : '',
  transferred: t => /^\s*(the\s+)?order\.?\s*$/i.test(t) ? 'Say which details, documents and confirmations are passed on, not “the order”.' : '',
  cond: t => /\b(if unsure|if uncertain|if risky|if it feels|feels? big|uncomfortable|not sure|gut)\b/i.test(t) ? 'That is a feeling. Write a condition anyone could check: an amount over the limit, a new customer, an unlisted item.' : '',
  rescuedef: t => (!/stepped in/i.test(t) || !/agreed escalation/i.test(t)) ? 'Add to this definition, do not weaken it. A rescue is any time you stepped in, approved, fixed or chased, without being asked through the agreed escalation.' : '',
};

export function extra(v, def) {
  const missing = [], need = (field, message, rule) => missing.push({ field, message, rule });
  const a = v.same_a, b = v.same_b, n = dataRows(def, v, 'events').length;
  if (filled(a) && a !== 'None found yet') {
    if (!filled(b)) need('same_b', 'Choose the second event.', 'Same kind: second event');
    else if (b === a) need('same_b', 'Choose two different events.', 'Same kind: two different events');
    if (!filled(v.same_kind)) need('same_kind', 'Say what kind of event they share.', 'The kind of event they share');
    for (const x of [a, b]) if (filled(x) && Number(x.split(' ')[1]) > n) need('same_b', 'You have only ' + n + ' event(s) written. Choose events you have written.', 'Same kind: choose events you wrote');
  }
  if (isYes(v.touches_costs_or_margins)) need('touches_costs_or_margins', 'Costs and margins come in Step 4. Remove that part of your change.', 'Change touches costs or margins');
  for (const { row: r, i } of dataRows(def, v, 'handover_checks'))
    if (r.from_step && r.from_step === r.to_step) need('handover_checks', 'Handover ' + (i + 1) + ': a handover moves work between two different steps.');
  return { missing, notes: [] };
}
