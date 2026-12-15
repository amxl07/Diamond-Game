// One pure function per calculation in the Mission 1 to 4 and Bonus 3 worksheets (ids from config/generated/calcs.js), the
// Bonus 4 to 6 ones from calcs-bonus4-6.js (keyed "<spec_id>.<id>": B6L5's result is not B3L5's), plus
// the values the app derives where the Mission records hold no worksheet field. Calculated fields are never typed
// by the owner: blocking.js runs calculate() before it checks anything.
import { dataRows, declared, filled, isNo, isYes } from './fields.js';
import { lockNotReady } from './flags-custom/B1_D2V2.js';
import { CALC46 } from './calcs-bonus4-6.js';

export const MIN_RUNS = 3; // DEC-2 and the handover: at least 3 real runs before a test can say Held
const up = s => String(s ?? '').trim().toUpperCase();
const nulls = keys => Object.fromEntries(keys.map(k => [k, null]));

export const CALC = {
  // B1_D2V2: today's date when lock_status = Locked and every readiness condition passes; else blank.
  anchor_lock_timestamp: (v, def, { today = null } = {}) =>
    ({ lock_timestamp: v.lock_status === 'Locked' && !lockNotReady(v).length ? today : null }),

  // B2L2: events with the owner pulled in. Blank until every event has an answer.
  rescue_count: (v, def) => {
    const events = dataRows(def, v, 'events').map(x => x.row);
    if (!events.length || events.some(r => !filled(r.owner_pulled_in))) return { owner_rescue_count: null };
    return { owner_rescue_count: events.filter(r => isYes(r.owner_pulled_in)).length };
  },

  // B2L3: incidents in the chosen Failure Group, the orders they come from, and the events in no matching pair.
  bottleneck_count: (v, def) => {
    const blank = nulls(['incident_count', 'distinct_orders', 'incident_dates', 'minimum_met', 'stray_events']);
    const events = dataRows(def, v, 'events_compared').map(x => x.row), pairs = dataRows(def, v, 'pairs').map(x => x.row);
    if (!pairs.length) return blank;
    const same = pairs.filter(r => isYes(r.same_weakness));
    const paired = new Set(same.flatMap(r => [up(r.event_id_a), up(r.event_id_b)]));
    const listed = [...new Set(events.map(r => up(r.event_id)).filter(Boolean))];
    const stray_events = listed.filter(id => !paired.has(id)).sort().join(', ') || 'none';
    const g = up(v.bottleneck_group_id);
    const ids = g ? [...new Set(same.filter(r => up(r.failure_group_id) === g).flatMap(r => [up(r.event_id_a), up(r.event_id_b)]).filter(Boolean))] : [];
    if (!ids.length) return { ...blank, stray_events };
    const date = Object.fromEntries(events.map(r => [up(r.event_id), r.event_date]));
    return {
      incident_count: ids.length,
      distinct_orders: new Set(ids.map(id => id.split('-')[0])).size,
      incident_dates: ids.map(id => date[id] || '?').join('; '),
      minimum_met: ids.length >= 2,
      stray_events,
    };
  },

  // B2L5 with DEC-2: a break is an owner rescue, extra effort, a workaround or the bottleneck coming back.
  // A rescue escalated by the stated condition is the system working, not a rescue. A run not held as designed
  // is counted and shown but is not a break on its own (the worksheet counted it; the client decided otherwise).
  test_result: (v, def) => {
    const out = ['runs_logged', 'owner_rescue_count', 'extra_effort_count', 'workaround_count', 'bottleneck_reappeared_count', 'not_as_designed_count', 'chain_complete', 'result'];
    const runs = dataRows(def, v, 'test_log').map(x => x.row);
    const asked = ['held_as_designed', 'owner_rescue', 'escalated_by_condition', 'extra_effort', 'workaround_seen', 'bottleneck_reappeared'];
    if (!runs.length || runs.some(r => asked.some(q => !filled(r[q])))) return nulls(out);
    const count = test => runs.filter(test).length;
    const s = {
      runs_logged: runs.length,
      owner_rescue_count: count(r => isYes(r.owner_rescue) && !isYes(r.escalated_by_condition)),
      extra_effort_count: count(r => isYes(r.extra_effort)),
      workaround_count: count(r => isYes(r.workaround_seen)),
      bottleneck_reappeared_count: count(r => isYes(r.bottleneck_reappeared)),
      not_as_designed_count: count(r => isNo(r.held_as_designed)),
    };
    const breaks = s.owner_rescue_count + s.extra_effort_count + s.workaround_count + s.bottleneck_reappeared_count;
    return {
      ...s,
      chain_complete: filled(v.bottleneck_sentence) && filled(v.change_being_tested) && runs.length >= MIN_RUNS,
      result: breaks > 0 ? 'Did not hold' : runs.length >= MIN_RUNS ? 'Held' : 'Too few runs to say',
    };
  },

  // B2L5: today's date when the owner freezes a Held result with the declaration; else blank (L11).
  freeze_timestamp: (v, def, { today = null } = {}) =>
    ({ freeze_timestamp: v.decision === 'Freeze the workflow' && declared(v.freeze_declaration) && v.result === 'Held' ? today : null }),

  // B3L1: the People Role Map. Blank until both answers are given.
  holdrole: v => {
    const p = v.power_over_outcome, w = v.willingness;
    if (!filled(p) || !filled(w)) return { holder_role: null };
    return { holder_role: p === 'High' ? (w === 'High' ? 'Amplifier' : 'Blocker') : (w === 'High' ? 'Anchor' : 'Neutral') };
  },

  // B3L5: the handover's counts and seat result. Overrides count only when the owner answered Yes to stepping in;
  // an escalation by the stated condition is the seat working, not an override. Blank until every guard passes.
  result: (v, def) => {
    const out = ['decisions_observed', 'decided_without_owner', 'inside_limit_count', 'escalated_by_condition', 'correct_escalations',
      'overrides_logged', 'overrides_by_reason', 'most_common_reason', 'seat_result'];
    const obs = dataRows(def, v, 'observed_decisions').map(x => x.row), logged = dataRows(def, v, 'override_log').map(x => x.row);
    const yes = isYes(v.any_override), ov = yes ? logged : [];
    const asked = ['decided_by', 'inside_limit', 'escalated', 'escalated_correctly'];
    if (!filled(v.any_override) || !filled(v.day1_override_baseline) || !obs.length || obs.some(r => asked.some(q => !filled(r[q])))
      || (yes && !ov.length) || ov.some(r => !filled(r.reason) || !filled(r.told_seat_holder)) || (!yes && logged.length)) return nulls(out);
    const count = (rows, test) => rows.filter(test).length;
    const reasons = OVERRIDE_REASONS.map(k => [k, count(ov, r => r.reason === k)]), top = Math.max(...reasons.map(([, n]) => n));
    const without = count(obs, r => r.decided_by === SEAT_DECIDED);
    return {
      decisions_observed: obs.length,
      decided_without_owner: without,
      inside_limit_count: count(obs, r => isYes(r.inside_limit)),
      escalated_by_condition: count(obs, r => String(r.decided_by).startsWith('Escalated to me')),
      correct_escalations: count(obs, r => isYes(r.escalated_correctly)),
      overrides_logged: ov.length,
      overrides_by_reason: reasons.map(([k, n]) => `${k}: ${n}`).join('; '),
      most_common_reason: top > 0 ? reasons.filter(([, n]) => n === top).map(([k]) => k).join(' and ') : 'None',
      seat_result: obs.length < MIN_DECISIONS ? 'Too few decisions to say' : without >= 1 ? SEAT_DECIDED : 'Seat did not decide without me',
    };
  },

  // B3L5: today's date when the card is made Official with the declaration on a "Seat decided without me" result.
  official_timestamp: (v, def, { today = null } = {}) =>
    ({ official_timestamp: String(v.card_status ?? '').startsWith('Official') && declared(v.official_declaration) && v.seat_result === SEAT_DECIDED ? today : null }),
};

Object.assign(CALC, CALC46);
// A worksheet's calculation: its own "<spec_id>.<id>" first, then the shared id.
export const calcOf = (def, id) => CALC[`${def.spec_id}.${id}`] || CALC[id];

// B3L5's words, from the worksheet.
export const SEAT_DECIDED = 'Seat decided without me';
export const OVERRIDE_REASONS = ['Boundary unclear', 'Low confidence in the person', 'Habit', 'Genuine exception'];
const MIN_DECISIONS = 3;

// Every calculation a worksheet declares, in its order (freeze_timestamp reads test_result's result).
// opts.today: the IST date (YYYY-MM-DD) to stamp a lock or a freeze with.
export function calculate(def, values, opts = {}) {
  const out = {};
  for (const c of def.calculations || []) {
    const fn = calcOf(def, c.id);
    if (!fn) throw new Error(`No calculation ${c.id} (${def.spec_id})`);
    Object.assign(out, fn({ ...values, ...out }, def, opts));
  }
  return out;
}

// M2-A test_result: a contradiction only when both are on the same subject and cannot both be true (the worksheet
// rule, which the crosswalk adopts). 'Not a contradiction' is HK-9.
export const contradictionResult = r => !filled(r.same_subject) || !filled(r.both_can_be_true) ? null
  : isYes(r.same_subject) && isNo(r.both_can_be_true) ? 'Contradiction' : 'Not a contradiction';

// M2-B distinct_people_count: the people behind an issue's evidence, counted from its chain rows' entry codes.
// scanPeople maps a scan to its person, e.g. { S1: 'P3', S2: 'P5' }; an entry code S1-04 belongs to scan S1.
export function distinctPeopleCount(issueId, chain, scanPeople) {
  const people = new Set();
  for (const r of chain) if (r.issue_id === issueId)
    for (const code of [r.entry_code_a, r.entry_code_b]) { const p = scanPeople[up(code).split('-')[0]]; if (p) people.add(p); }
  return people.size;
}

// M2-C chain_complete (L4): the row's issue exists, its contradiction tests as a Contradiction, and both of that
// contradiction's entries exist. contradictions maps C1 -> its M2-A row; entryCodes holds the confirmed entry codes.
export function chainRowComplete(row, { issueIds, contradictions, entryCodes }) {
  const c = contradictions[up(row.contradiction_id)];
  return issueIds.includes(row.issue_id) && !!c && contradictionResult(c) === 'Contradiction'
    && entryCodes.has(up(c.entry_code_a)) && entryCodes.has(up(c.entry_code_b));
}
