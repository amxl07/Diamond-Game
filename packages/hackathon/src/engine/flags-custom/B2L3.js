// B2L3 Bottleneck Note. Ported from the worksheet's custom_logic_source; messages word for word.
// The counts come from calcs.js (bottleneck_count), which the app always runs, so the worksheet's
// "press Count my incidents again" checks have no place here. eid and grp are ported but the spec
// attaches them to no field (the worksheet runs them as row hints).
import { dataRows, filled, isNo, isYes } from '../fields.js';

const SOL = /\b(improve|fix|fixed|new system|training|train|discipline|culture|should|we need|need to)\b/i;
const EIDRE = /^O[1-3]-E\d{1,2}$/i;
const norm = s => String(s ?? '').trim().toUpperCase();

export const flags = {
  datefact: t => (t && !/\d/.test(t) && !/not\s+proven/i.test(t)) ? 'Write a real date from your records, or “not proven”. Words like “usually” or “last week” are not dates.' : '',
  anchor: t => {
    const m = [];
    if (SOL.test(t)) m.push('This sounds like a solution or a recommendation. Say what is missing, not what to do.');
    if (/[.!?]\s+\S/.test(t)) m.push('An Anchor is one sentence.');
    return m.join(' ');
  },
  eid: t => (t && !EIDRE.test(t.trim())) ? 'Use the event ID from B2L2, like O1-E3.' : '',
  grp: t => (t && !/^G\d+$/i.test(t.trim())) ? 'Write the group as G1, G2 and so on.' : '',
  pairreason: t => {
    const m = [];
    if (/\b(felt|frustrat\w*|annoy\w*|angry)\b/i.test(t)) m.push('Frustration makes events feel alike. Does it show the same weakness at the same step?');
    if (SOL.test(t)) m.push('This sounds like a fix. Say what is the same, not what to do.');
    return m.join(' ');
  },
  bsent: t => {
    const m = [];
    if (SOL.test(t)) m.push('This sounds like a fix. Say where the work gets stuck, not what to do.');
    if (/[.!?]\s+[A-Z]/.test(t)) m.push('Keep it to one sentence.');
    return m.join(' ');
  },
};

export function extra(v, def) {
  const missing = [], need = (field, message, rule) => missing.push({ field, message, rule });
  const events = dataRows(def, v, 'events_compared'), ids = new Set(events.map(x => norm(x.row.event_id)).filter(Boolean));
  for (const { row: r, i } of dataRows(def, v, 'pairs')) {
    const a = norm(r.event_id_a), b = norm(r.event_id_b), n = 'Pair ' + (i + 1);
    if (a && b && a === b) need('pairs', n + ': choose two different events.');
    else if ((a && !ids.has(a)) || (b && !ids.has(b))) need('pairs', n + ': choose events from your list above.');
    else if (isYes(r.same_weakness) && !filled(r.failure_group_id)) need('pairs', n + ': name the Failure Group.');
  }
  const seen = new Set();
  if (events.some(({ row }) => { const k = norm(row.event_id); const dupe = k && seen.has(k); seen.add(k); return dupe; }))
    need('events_compared', 'Each event ID can be listed once.', 'Events: each ID once');
  if (v.bottleneck_status === 'Named') {
    const g = v.bottleneck_group_id;
    if (!filled(g)) need('bottleneck_group_id', 'Required if Named.', 'Failure Group that sets the pace');
    if (!filled(v.bottleneck_sentence)) need('bottleneck_sentence', 'Required if Named.', 'My bottleneck sentence');
    if (!filled(v.everything_waiting_on)) need('everything_waiting_on', 'Required if Named.', 'What is everything else waiting on');
    if (!filled(v.connects_to_anchor)) need('connects_to_anchor', 'Required if Named.', 'Does it connect to my Anchor');
    else if (isYes(v.connects_to_anchor) && !filled(v.anchor_connection)) need('anchor_connection', 'Required if you answered Yes.', 'How it connects to my Anchor');
    if (filled(g)) {
      if (v.incident_count == null) need('bottleneck_group_id', 'No pair is marked “Yes” with the Failure Group ' + norm(g) + '. Check the group name.');
      else if (isNo(v.minimum_met)) need('minimum_met', 'A bottleneck needs at least two incidents. Choose “Not yet clustered”, or trace another order.', 'A bottleneck needs at least two incidents');
    }
  }
  if (v.bottleneck_status === 'Not yet clustered' && !filled(v.next_step)) need('next_step', 'Required if “Not yet clustered”.', 'What I will do next');
  return { missing, notes: [] };
}
