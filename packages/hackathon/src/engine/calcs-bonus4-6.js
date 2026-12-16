// The calculations of the Bonus 4, 5 and 6 worksheets (derived spec, Phase 8a), ported from each worksheet's own code
// (CALC.<id> in custom_logic_source), with its words. calcs.js merges them into CALC, keyed "<spec_id>.<id>", since
// B6L5's "result" shares its id with B3L5's.
//
// Each calculation returns its outputs, or nulls where the worksheet shows an error instead; a row table's calculated
// columns come back on the table's rows. The stats functions are exported for the worksheets' row hints and blocking
// checks (flags-custom), so the two never disagree. The worksheets' "press Calculate again" checks have no place here:
// the app always recalculates (WS_CALC).
//
// Money is whole paise and never a float (parseRupees); the worksheets' rupee totals are written as they write them,
// two decimals at most with no trailing zeros. Percentages are worked out in integers and rounded half up to one
// decimal, as the worksheets' Math.round and toFixed(1) do (L31, HK-74).
import { parseRupees } from '@diamond/core/lib/util.js';
import { dataRows, filled } from './fields.js';

const str = x => String(x ?? '').trim();
const yes = x => x === true || str(x) === 'Yes';
const num = x => (str(x) === '' ? NaN : Number(x)); // the worksheets' num(): empty is not 0
const isInt = x => /^\d+$/.test(str(x));
const isPos = x => /^\d+(\.\d+)?$/.test(str(x)) && Number(x) > 0; // B5L3, B5_D3V2: a number greater than 0
const r2 = x => String(Math.round(x * 100) / 100); // hours, as the worksheets write them
const nulls = keys => Object.fromEntries(keys.map(k => [k, null]));
// A table's rows with data, and a copy of the table to write calculated columns back into.
const rowsOf = (def, v, name) => dataRows(def, v, name);
const withColumns = (v, name, cols) => ({ [name]: (v[name] || []).map((r, i) => ({ ...r, ...cols(i) })) });

/* ---------------- exact numbers ---------------- */
// Paise from a number or numeric text; null if it is not money (more than two decimals, or not a number).
export const paise = x => (typeof x === 'number' ? (Number.isFinite(x) ? parseRupees(String(x)) : null) : parseRupees(x));
// Rupees as the worksheets write them (String(Math.round(x * 100) / 100)), from paise.
export function rupeesText(p) {
  const a = Math.abs(p), frac = a % 100;
  return (p < 0 ? '-' : '') + Math.floor(a / 100) + (frac ? '.' + String(frac).padStart(2, '0').replace(/0$/, '') : '');
}
const floorDiv = (a, b) => { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; };
// round(a / b), half up as Math.round does; b > 0.
const roundDiv = (a, b) => floorDiv(2n * BigInt(a) + BigInt(b), 2n * BigInt(b));
// Tenths as "12.3" (and "-0.3"); never "-0.0".
export const tenthsText = t => { t = BigInt(t); const a = t < 0n ? -t : t; return (t < 0n ? '-' : '') + (a / 10n) + '.' + (a % 10n); };
// ratio x 100, one decimal, half up: tenths of a percent from two integers (den > 0).
export const percent1 = (num, den) => tenthsText(roundDiv(BigInt(num) * 1000n, den));
// A typed decimal (the reported and expected NPR) as millionths, exactly; null if it is not a plain number.
const MICRO = 1000000n;
function micro(x) {
  const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(str(x));
  if (!m) return null;
  const v = BigInt(m[2]) * MICRO + BigInt((m[3] || '').padEnd(6, '0').slice(0, 6) || '0');
  return m[1] ? -v : v;
}
// A typed or calculated figure as tenths text, half up ("10" -> "10.0"); and the gap a - b in percentage points, one
// decimal (B4L5 gap's f1). Null if either is not a plain number. Mission 7's three figures (M7-F) use them.
export const tenths1 = x => { const m = micro(x); return m == null ? null : tenthsText(roundDiv(m, MICRO / 10n)); };
export const pointsGap = (a, b) => { const x = micro(a), y = micro(b); return x == null || y == null ? null : tenthsText(roundDiv(x - y, MICRO / 10n)); };

/* ---------------- B4L1: the date the expected figure was written on paper ---------------- */
const paper_date = (v, def, { today = null } = {}) => ({ expected_written_date: v.expected_on_paper === true ? today : null });

/* ---------------- B4_D3V1: recorded versus earned ---------------- */
export const DATEIDS = ['order_date', 'invoice_date', 'payment_date', 'delivery_date', 'books_date'];
export const POINTS = ['Order comes in', 'Invoice goes out', 'Payment lands', 'Work is delivered', 'Recorded in my books'];
const MOMENT = { 'The order comes in': 0, 'The invoice goes out': 1, 'The payment lands': 2, 'The work is delivered': 3 };
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
export function parseDate(t) {
  t = str(t);
  let d, m, y, x;
  if ((x = t.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/))) { d = +x[1]; m = +x[2] - 1; y = +x[3]; }
  else if ((x = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +x[1]; m = +x[2] - 1; d = +x[3]; }
  else if ((x = t.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/))) { d = +x[1]; m = MON[x[2].slice(0, 3).toLowerCase()]; y = +x[3]; if (m == null) return null; }
  else return null;
  const dt = new Date(Date.UTC(y, m, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}
export const notProven = t => !str(t) || /^not\s+proven$/i.test(str(t));
// { err } before a moment is chosen; otherwise { res, gap, msg }, as the worksheet's compute().
export function revgapOf(v) {
  const mom = v.chosen_moment;
  if (!filled(mom) || !(mom in MOMENT)) return { err: 'Choose the moment you count as earned first.' };
  const ei = MOMENT[mom], ed = v[DATEIDS[ei]], bd = v.books_date, rs = v.proofs || [];
  const cannot = why => ({ res: 'Cannot compute', gap: '', msg: 'Cannot compute: ' + why + ' The honest next step is to find the paper. That is a valid result.' });
  if (notProven(ed)) return cannot('the date of your chosen moment is not proven.');
  if (notProven(bd)) return cannot('the date your books recorded the revenue is not proven.');
  if (!yes(rs[ei]?.date_proven)) return cannot('no document backs the date of your chosen moment.');
  if (!yes(rs[4]?.date_proven)) return cannot('no document backs the books date.');
  const E = parseDate(ed), B = parseDate(bd);
  if (E == null || B == null) return cannot('a date cannot be read. Write dates as day/month/year, for example 12/03/2026.');
  const gap = Math.round((E - B) / 86400000);
  if (gap > 0) return { res: 'Yes', gap: String(gap), msg: 'Revenue was recorded ' + gap + ' day(s) before the work was earned. This is a finding, not a mistake you are being caught in. It happens in businesses far bigger than yours. We are documenting reality, not judging decisions.' };
  return { res: 'No', gap: String(gap), msg: 'Revenue was recorded on or after the day it was earned (gap ' + gap + ' days).' };
}
const revgap = v => { const c = revgapOf(v); return c.err ? nulls(['recorded_before_earned', 'gap_days']) : { recorded_before_earned: c.res, gap_days: c.gap || null }; };

/* ---------------- B4L3: hidden costs and the energy audit ---------------- */
const HIDDEN_REQ = ['cost_date', 'cost_type', 'what_happened', 'seat_involved', 'is_estimate', 'where_in_accounts'];
const HIDDEN_OUT = ['hidden_cost_count', 'hidden_hours_total', 'hidden_hours_estimate', 'hidden_rupees_total', 'hidden_rupees_estimate', 'hidden_not_in_accounts'];
export function hiddenStats(v, def) {
  const s = { n: 0, complete: true, figure: true, money: true, hrs: 0, hrsE: 0, rup: 0, rupE: 0, nowhere: 0, neg: false };
  for (const { row: r } of rowsOf(def, v, 'hidden_costs')) {
    if (HIDDEN_REQ.some(k => !str(r[k]))) { s.complete = false; continue; }
    const h = num(r.hours), u = str(r.rupees) === '' ? null : paise(r.rupees), e = yes(r.is_estimate);
    if (isNaN(h) && u == null && str(r.rupees) === '') { s.figure = false; continue; }
    if (str(r.rupees) !== '' && u == null) { s.money = false; continue; } // HK-74: whole paise
    if (h < 0 || (u != null && u < 0)) s.neg = true;
    s.n++;
    if (!isNaN(h)) { s.hrs += h; if (e) s.hrsE += h; }
    if (u != null) { s.rup += u; if (e) s.rupE += u; }
    if (r.where_in_accounts === 'Nowhere') s.nowhere++;
  }
  s.out = { hidden_cost_count: String(s.n), hidden_hours_total: r2(s.hrs), hidden_hours_estimate: r2(s.hrsE), hidden_rupees_total: rupeesText(s.rup),
    hidden_rupees_estimate: rupeesText(s.rupE), hidden_not_in_accounts: String(s.nowhere) };
  return s;
}
const hidden = (v, def) => { const s = hiddenStats(v, def); return s.complete && s.figure && s.money && !s.neg && s.n >= 5 ? s.out : nulls(HIDDEN_OUT); };

export const RED_FLAGS = ['rf_needs_me', 'rf_complex', 'rf_complaints', 'rf_drained'];
export function auditStats(v) {
  const s = { complete: true, alerts: 0, rows: [] };
  for (const r of v.energy_audit || []) {
    if (!str(r?.activity) || ['mental', 'operational', 'emotional'].some(k => str(r[k]) === '')) { s.complete = false; s.rows.push(null); continue; }
    const t = Number(r.mental) + Number(r.operational) + Number(r.emotional), al = t >= 9;
    const rf = RED_FLAGS.map(k => str(r[k])), all = rf.every(Boolean);
    if (al) s.alerts++;
    s.rows.push({ t, al, all, cnt: all ? rf.filter(x => x === 'Yes').length : null, rf, q: str(r.question_beside_score) });
  }
  return s;
}
const audit = v => {
  const s = auditStats(v);
  return {
    audit_alert_count: s.complete ? String(s.alerts) : null,
    ...withColumns(v, 'energy_audit', i => {
      const x = s.complete && s.rows[i];
      return x ? { total: String(x.t), fatigue_alert: x.al ? 'Yes' : 'No', rf_count: x.al && x.all ? String(x.cnt) : null } : { total: null, fatigue_alert: null, rf_count: null };
    }),
  };
};

/* ---------------- B4L4: leaks, patterns and impact ---------------- */
export const IMPACT = ['it_profit_unpredictable', 'it_repeated_delays', 'it_planning_confidence', 'it_keeps_affecting_customers', 'it_triggers_decisions'];
export const lookedAcross = v => (isInt(v.instances_looked_at) ? Number(v.instances_looked_at) : NaN);
export function leakStats(v, def) {
  const s = { complete: true, bad: '', rows: {}, patterns: 0, incidents: 0, allAnswered: true, L: lookedAcross(v) };
  const leaks = rowsOf(def, v, 'leaks');
  for (const { row: r, i } of leaks) {
    const c = str(r.leak_count), n = str(r.instances_affected);
    if (!str(r.pattern_text) || !c || !str(r.leak_dates) || !n || !str(r.feeling_check)) { s.complete = false; s.rows[i] = null; continue; }
    if (!isInt(c) || Number(c) < 1 || !isInt(n) || Number(n) < 1) { s.bad ||= 'Leak ' + (i + 1) + ': the count and the number of instances must be whole numbers, 1 or more.'; s.rows[i] = null; continue; }
    if (!isNaN(s.L) && Number(n) > s.L) { s.bad ||= 'Leak ' + (i + 1) + ': it cannot appear in more instances (' + n + ') than the ' + s.L + ' you looked across.'; s.rows[i] = null; continue; }
    if (Number(c) < Number(n)) { s.bad ||= 'Leak ' + (i + 1) + ': the count (' + c + ') cannot be lower than the number of instances (' + n + ').'; s.rows[i] = null; continue; }
    const pat = Number(n) >= 2, ans = IMPACT.filter(k => str(r[k])).length, y = IMPACT.filter(k => str(r[k]) === 'Yes').length;
    if (pat && ans < 5) s.allAnswered = false;
    if (pat) s.patterns++; else s.incidents++;
    s.rows[i] = { pat, count: Number(c), score: pat && ans === 5 ? y : null };
  }
  const pr = Object.values(s.rows).filter(x => x?.pat);
  for (const x of pr) x.fr = 1 + pr.filter(y => y.count > x.count).length;
  return s;
}
const LEAK_OUT = ['leak_pattern_count', 'leak_incident_count'];
const leaks = (v, def) => {
  const s = leakStats(v, def), ok = !(isNaN(s.L) || s.L < 1 || s.L > 5) && s.complete && !s.bad && s.allAnswered;
  return {
    ...(ok ? { leak_pattern_count: String(s.patterns), leak_incident_count: String(s.incidents) } : nulls(LEAK_OUT)),
    ...withColumns(v, 'leaks', i => {
      const x = ok && s.rows[i];
      return x ? { incident_or_pattern: x.pat ? 'Pattern' : 'Incident (not ranked)', impact_score: x.pat ? String(x.score) : null, frequency_rank: x.pat ? String(x.fr) : null }
        : { incident_or_pattern: null, impact_score: null, frequency_rank: null };
    }),
  };
};

/* ---------------- B4L5: the Net Profit Ratio, the three figures, the stack and the freeze ---------------- */
export const STACK = ['Revenue Timeline (Lesson 2)', 'Hidden Cost Record (Lesson 3)', 'Commercial Decision Record (Lesson 3)', 'Visibility Distortion Record (Lesson 4)', 'Leakage Record (Lesson 4)', 'Impact Trace (Lesson 4)'];
const INSTANCE_NEED = ['instance_ref', 'completed', 'order_confirmation_ref', 'invoice_ref', 'bank_entry_ref', 'delivery_proof_ref', 'books_entry_ref', 'chosen_moment_proven'];
export function instStats(v, def) {
  const s = { err: '', complete: true, n: 0, inc: 0, rev: 0, dir: 0, excl: [], rows: {} };
  for (const { row: r, i } of rowsOf(def, v, 'instances')) {
    const g = k => str(r[k]), N = i + 1;
    if (INSTANCE_NEED.some(k => !g(k))) { s.complete = false; s.rows[i] = null; continue; }
    s.n++;
    if (g('completed') !== 'Yes') { s.err ||= 'Instance ' + N + ': only completed instances (payment received) belong in the set. Remove it, or wait until payment is received.'; s.rows[i] = null; continue; }
    if (g('chosen_moment_proven') === 'Yes') {
      const rv = paise(r.revenue_earned), dc = paise(r.direct_cost);
      if (rv == null || dc == null || rv < 0 || dc < 0) { s.err ||= 'Instance ' + N + ': enter the revenue earned and the direct costs (0 or more).'; s.rows[i] = null; continue; }
      if (!g('cost_evidence_refs') || !g('cost_complete')) { s.err ||= 'Instance ' + N + ': give the cost papers, and say whether you found every cost.'; s.rows[i] = null; continue; }
      s.inc++; s.rev += rv; s.dir += dc; s.rows[i] = { inc: true };
    } else {
      if (!g('exclusion_reason')) { s.err ||= 'Instance ' + N + ': the date of your chosen moment is not proven, so it is excluded for now. Say why.'; s.rows[i] = null; continue; }
      s.excl.push(g('instance_ref') + ' (' + g('exclusion_reason').toLowerCase() + ')'); s.rows[i] = { inc: false };
    }
  }
  return s;
}
export const hiddenTotals = v => ({ t: paise(v.hidden_costs_priced_total), e: paise(v.hidden_costs_estimate_part) });
export function nprOut(v, def) {
  const s = instStats(v, def), h = hiddenTotals(v);
  if (!s.complete) return { err: 'Complete the required boxes in every instance first.' };
  if (s.err) return { err: s.err };
  if (h.t == null || h.e == null) return { err: 'Fill in your hidden costs and the estimate part in section 2 first (0 if none).' };
  if (h.t < 0 || h.e < 0) return { err: 'Hidden cost figures cannot be negative.' };
  if (h.e > h.t) return { err: 'The estimate part cannot be more than the hidden costs in total.' };
  if (!s.inc) return { err: 'No instance is counted yet. Revenue counts only where your chosen moment is proven. Find the papers, then calculate.' };
  if (s.rev <= 0) return { err: 'Revenue earned is 0, so a ratio cannot be calculated.' };
  const net = s.rev - s.dir - h.t, den = s.dir + h.t;
  return { s, out: { included_instances: String(s.inc), total_revenue_earned: rupeesText(s.rev), total_direct_costs: rupeesText(s.dir), net_kept: rupeesText(net),
    npr_percent: percent1(net, s.rev), estimate_share_percent: den > 0 ? percent1(h.e, den) : '0.0',
    excluded_note: s.excl.length ? 'Left outside for now: ' + s.excl.join('; ') : 'None excluded' } };
}
const NPR_OUT = ['included_instances', 'total_revenue_earned', 'total_direct_costs', 'net_kept', 'npr_percent', 'estimate_share_percent', 'excluded_note'];
const npr = (v, def) => {
  const n = nprOut(v, def);
  return { ...(n.err ? nulls(NPR_OUT) : n.out), ...withColumns(v, 'instances', i => ({ included: n.err ? null : n.s.rows[i]?.inc ? 'Yes' : 'No: excluded for now' })) };
};
export function gapOut(v, def) {
  const n = nprOut(v, def);
  if (n.err) return { err: 'Calculate your Net Profit Ratio first.' };
  if (micro(v.reported_npr) == null || micro(v.expected_npr) == null) return { err: 'Type your Day 1 reported figure and your expected figure first.' };
  const vf = n.out.npr_percent; // f1(reported - verified), f1(expected - verified)
  return { out: { verified_npr: vf, gap_reported_verified: pointsGap(v.reported_npr, vf), gap_expected_verified: pointsGap(v.expected_npr, vf) } };
}
const gap = (v, def) => { const g = gapOut(v, def); return g.err ? nulls(['verified_npr', 'gap_reported_verified', 'gap_expected_verified']) : g.out; };
export function stackOut(v) {
  let pass = true, all = true;
  for (const r of v.stack_review || []) for (const k of ['complete', 'dated', 'consistent_with_others']) { const x = str(r?.[k]); if (!x) all = false; else if (x !== 'Yes') pass = false; }
  return { all: all && (v.stack_review || []).length === STACK.length, pass };
}
const stack = v => { const s = stackOut(v); return { stack_all_pass: s.all ? (s.pass ? 'Yes' : 'No') : null }; };
// What stops the freeze, in the worksheet's words (its freshProblem, without the checks the app makes needless); '' when nothing does.
export function freezeProblem(v, def) {
  if (nprOut(v, def).err) return 'Calculate your Net Profit Ratio first.';
  if (gapOut(v, def).err) return 'Type your Day 1 reported figure and your expected figure, then press Calculate the three figures.';
  const s = stackOut(v);
  if (!s.all) return 'Press Check my evidence stack.';
  if (!s.pass) return 'Your evidence stack does not pass. Fix the weak record first. A freeze on a weak stack means nothing.';
  if (v.set_rule_confirmed !== true) return 'Tick that your set is the last completed instances, none skipped.';
  if (rowsOf(def, v, 'instances').length < 5 && !str(v.set_size_reason)) return 'You listed fewer than five instances: say why.';
  if (v.arithmetic_checked !== true) return 'Tick that you checked the arithmetic.';
  if (v.expected_on_paper !== true) return 'Tick that you wrote the expected figure on paper first.';
  if (v.freeze_declaration !== true) return 'Tick the declaration first.';
  return '';
}
const freeze = (v, def, { today = null } = {}) => ({ freeze_timestamp: freezeProblem(v, def) ? null : today });

/* ---------------- B5L1: which activities earn a loop ---------------- */
export const NONE = 'None of these';
const LOOP_OUT = ['kept_count', 'cut_count', 'chosen_count'];
export function loopStats(v, def) {
  const s = { complete: true, rows: {}, kept: 0, cut: 0, chosen: 0, linked: 0 };
  const all = v.activities || [];
  all.forEach((r, i) => {
    if (!str(r?.activity_text) || !str(r.repeats) || !str(r.moves) || !str(r.selected)) { s.complete = false; s.rows[i] = null; return; }
    if (r.moves === NONE) s.cut++; else s.kept++;
    if (r.selected === 'Yes') { s.chosen++; if (['The flow I steadied in Step 2', 'A seat from Step 3'].includes(r.anchor_link)) s.linked++; }
    s.rows[i] = { mv: r.moves };
  });
  return s;
}
const loops = (v, def) => {
  const s = loopStats(v, def);
  return { ...(s.complete ? { kept_count: String(s.kept), cut_count: String(s.cut), chosen_count: String(s.chosen) } : nulls(LOOP_OUT)),
    ...withColumns(v, 'activities', i => ({ earns_loop: s.complete ? (s.rows[i].mv === NONE ? 'Leave it alone' : 'Earns a loop') : null })) };
};

/* ---------------- B5L3: the deviation log ---------------- */
export const LOOPS = ['Loop 1', 'Loop 2', 'Loop 3'];
export const NOTC = 'Not applicable (not escalated)', YC = 'Yes, the condition was met', NC = 'No, the condition was not met', CM = 'Condition met';
const LOG_OUT = ['deviations_logged', 'deviations_by_loop', 'closed_on_time_count', 'closed_on_time_rate', 'noticed_first_loop_owner_count', 'noticed_first_owner_count', 'owner_involved_count', 'owner_outside_condition_count'];
export const late = r => isPos(r.agreed_time_number) && isPos(r.time_taken_number) && Number(r.time_taken_number) > Number(r.agreed_time_number);
function rowOK(def, r) {
  const cols = def.fields.find(f => f.name === 'deviation_log').columns;
  if (!cols.every(c => c.aux_id_column || !c.required || str(r[c.name]))) return false;
  if (!isPos(r.agreed_time_number) || !isPos(r.time_taken_number)) return false;
  return !(str(r.owner_involved) === 'Yes' && !str(r.owner_reason));
}
const rate = (part, whole) => (whole ? percent1(part, whole) + '%' : 'n/a');
export function logStats(v, def) {
  const s = { n: 0, by: Object.fromEntries(LOOPS.map(k => [k, 0])), closed: 0, nfo: 0, nfm: 0, inv: 0, out: 0, valid: true, rows: {} };
  if (v.any_deviation === 'Yes') for (const { row: r, i } of rowsOf(def, v, 'deviation_log')) {
    if (!rowOK(def, r)) { s.valid = false; s.rows[i] = null; continue; }
    const within = !late(r), closed = within && str(r.evidence_refs) !== '';
    s.n++; s.by[r.loop_id]++; if (closed) s.closed++;
    if (r.noticed_first_by === 'Loop owner') s.nfo++;
    if (r.noticed_first_by === 'The owner') s.nfm++;
    if (r.owner_involved === 'Yes') { s.inv++; if (r.owner_reason !== CM) s.out++; }
    s.rows[i] = { within: within ? 'Yes' : 'No', closed: closed ? 'Yes' : 'No' };
  }
  s.byS = LOOPS.map(k => k + ': ' + s.by[k]).join('; ');
  s.rate = rate(s.closed, s.n);
  return s;
}
// The worksheet's own errors before it will count the log; '' when it will.
export function logProblem(v, def) {
  const g = v.any_deviation, entries = rowsOf(def, v, 'deviation_log').length;
  if (!filled(g)) return 'Answer “Did at least one deviation happen in my window?” first.';
  if (g === 'No' && entries) return 'You answered No, but the log has entries. Change the answer or clear the log.';
  if (g === 'Yes' && !entries) return 'You said a deviation happened. Log it first.';
  if (!logStats(v, def).valid) return 'Complete every required box in every entry first. The two times must be numbers greater than 0, and if you were involved, give the reason.';
  return '';
}
const log = (v, def) => {
  const ok = !logProblem(v, def), s = logStats(v, def);
  return {
    ...(ok ? { deviations_logged: String(s.n), deviations_by_loop: s.byS, closed_on_time_count: String(s.closed), closed_on_time_rate: s.rate,
      noticed_first_loop_owner_count: String(s.nfo), noticed_first_owner_count: String(s.nfm), owner_involved_count: String(s.inv), owner_outside_condition_count: String(s.out) } : nulls(LOG_OUT)),
    ...withColumns(v, 'deviation_log', i => { const x = ok && s.rows[i]; return { within_agreed_time: x ? x.within : null, closed: x ? x.closed : null }; }),
  };
};

/* ---------------- B5L4: the observation cycle ---------------- */
export const COUNTS = ['runs', 'deviations', 'closed_on_time', 'noticed_first_loop_owner', 'noticed_first_owner', 'owner_involved', 'owner_outside_condition'];
// The first thing wrong with a loop's counts, in the worksheet's words, or ''.
export function loopProblem(r, i) {
  const n = 'Loop ' + (i + 1) + ': ';
  for (const k of COUNTS) { const x = str(r[k]); if (x && !isInt(x)) return n + 'counts must be whole numbers, 0 or more.'; }
  if (!COUNTS.every(k => isInt(r[k]))) return '';
  const N = Object.fromEntries(COUNTS.map(k => [k, Number(r[k])]));
  if (N.deviations > N.runs) return n + 'more deviations than runs. A deviation can only happen in a run. Recount.';
  if (N.closed_on_time > N.deviations) return n + 'more closed on time than deviations. Recount.';
  if (N.noticed_first_loop_owner + N.noticed_first_owner > N.deviations) return n + 'the “noticed first” counts add up to more than the deviations. Recount.';
  if (N.owner_involved > N.deviations) return n + 'you were involved more times than there were deviations. Recount.';
  if (N.owner_outside_condition > N.owner_involved) return n + 'more outside the condition than times you were involved. Recount.';
  return '';
}
const CYCLE_OUT = ['deviations_total', 'closed_on_time_total', 'closed_on_time_rate', 'noticed_first_loop_owner_total', 'noticed_first_owner_total', 'owner_involved_total', 'owner_outside_total', 'loops_with_repeats', 'quiet_loops', 'compared_with_baseline'];
export function cycleStats(v) {
  const s = { complete: true, bad: false, rows: [], T: { dev: 0, cl: 0, nfo: 0, nfm: 0, inv: 0, out: 0 }, rep: [], quiet: [], norun: [] };
  (v.loops || []).forEach((r, i) => {
    if (!COUNTS.every(k => isInt(r?.[k]))) { s.complete = false; s.rows.push(null); return; }
    if (loopProblem(r, i)) { s.bad = true; s.rows.push(null); return; }
    const d = Number(r.deviations), ru = Number(r.runs), nm = 'Loop ' + (i + 1);
    s.T.dev += d; s.T.cl += Number(r.closed_on_time); s.T.nfo += Number(r.noticed_first_loop_owner); s.T.nfm += Number(r.noticed_first_owner);
    s.T.inv += Number(r.owner_involved); s.T.out += Number(r.owner_outside_condition);
    if (d >= 2) s.rep.push(nm);
    if (d === 0 && ru > 0) s.quiet.push(nm);
    if (d === 0 && ru === 0) s.norun.push(nm);
    s.rows.push({ q: d === 0 ? (ru > 0 ? 'Yes, quiet: check it' : 'Did not run') : 'No' });
  });
  s.rate = rate(s.T.cl, s.T.dev);
  s.repS = s.rep.length ? s.rep.join(' and ') : 'None';
  s.quietS = (s.quiet.length ? s.quiet.join(' and ') : 'None') + (s.norun.length ? '. Did not run: ' + s.norun.join(' and ') : '');
  const d1 = isInt(v.day1_override_count) ? Number(v.day1_override_count) : NaN, b3 = isInt(v.bonus3_override_count) ? Number(v.bonus3_override_count) : NaN;
  const dir = (a, b) => (a < b ? 'lower than' : a > b ? 'higher than' : 'the same as');
  s.cmp = isNaN(d1) || isNaN(b3) ? '' : 'Outside the escalation condition in this window: ' + s.T.out + '. Bonus 3 test: ' + b3 + ' (' + dir(s.T.out, b3) + ' the Bonus 3 test). Day 1: ' + d1 + ' (' + dir(s.T.out, d1) + ' Day 1).';
  s.d1 = d1; s.b3 = b3;
  return s;
}
const cycle = v => {
  const s = cycleStats(v), ok = s.complete && !s.bad && isInt(v.day1_override_count) && isInt(v.bonus3_override_count), T = s.T;
  return {
    ...(ok ? { deviations_total: String(T.dev), closed_on_time_total: String(T.cl), closed_on_time_rate: s.rate, noticed_first_loop_owner_total: String(T.nfo),
      noticed_first_owner_total: String(T.nfm), owner_involved_total: String(T.inv), owner_outside_total: String(T.out), loops_with_repeats: s.repS, quiet_loops: s.quietS,
      compared_with_baseline: s.cmp } : nulls(CYCLE_OUT)),
    ...withColumns(v, 'loops', i => ({ quiet: ok && s.rows[i] ? s.rows[i].q : null })),
  };
};

/* ---------------- B5L5: the Founder Dependence Profile ---------------- */
export const OPX = ['category', 'seat_with_authority', 'work_waited', 'manager_bypassed', 'decision_delayed'];
const PROFILE_OUT = ['touchpoints_total', 'count_strategic', 'count_governance', 'count_operational', 'operational_share', 'top_recurring_category', 'recurring_categories', 'work_waited_count', 'manager_bypassed_count', 'decision_delayed_count', 'highest_load_seat'];
const norm = t => str(t).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const touchComplete = (def, r) => def.fields.find(f => f.name === 'touchpoints').columns.every(c => c.aux_id_column || !c.required || str(r[c.name]))
  && (r.work_class !== 'Operational' || OPX.every(k => str(r[k])));
export const seatComplete = (def, r) => def.fields.find(f => f.name === 'seat_loads').columns.every(c => c.aux_id_column || !c.required || str(r[c.name]))
  && ['reviews_held', 'approvals_held', 'escalation_triggers'].every(k => isInt(r[k]));
export function profileStats(v, def) {
  const s = { ok: true, n: 0, cl: { Strategic: 0, Governance: 0, Operational: 0 }, cats: {}, order: [], w: 0, b: 0, d: 0, rowsT: {}, rowsS: {}, loads: [] };
  for (const { row: r, i } of rowsOf(def, v, 'touchpoints')) {
    if (!touchComplete(def, r)) { s.ok = false; s.rowsT[i] = null; continue; }
    s.n++; const k = r.work_class; s.cl[k]++; const o = { k };
    if (k === 'Operational') {
      const nk = norm(r.category);
      if (!s.cats[nk]) { s.cats[nk] = { label: str(r.category), n: 0 }; s.order.push(nk); }
      s.cats[nk].n++; o.nk = nk;
      if (r.work_waited === 'Yes') s.w++;
      if (r.manager_bypassed === 'Yes') s.b++;
      if (r.decision_delayed === 'Yes') s.d++;
    }
    s.rowsT[i] = o;
  }
  if (s.n === 0) s.ok = false;
  for (const o of Object.values(s.rowsT)) if (o) o.recurs = o.k !== 'Operational' ? 'Not operational' : s.cats[o.nk].n >= 2 ? 'Yes, ' + s.cats[o.nk].n + ' times' : 'Once so far';
  const mx = Math.max(0, ...s.order.map(k => s.cats[k].n));
  s.top = mx >= 2 ? s.order.filter(k => s.cats[k].n === mx).map(k => s.cats[k].label).join(' and ') + ' (' + mx + ')' : 'None recurs yet';
  const rec = s.order.filter(k => s.cats[k].n >= 2).sort((a, b) => s.cats[b].n - s.cats[a].n);
  s.rec = rec.length ? rec.map(k => s.cats[k].label + ' (' + s.cats[k].n + ')').join('; ') : 'None';
  s.share = s.n ? percent1(s.cl.Operational, s.n) + '%' : 'n/a';
  let mxl = -1, ns = 0;
  for (const { row: r, i } of rowsOf(def, v, 'seat_loads')) {
    if (!seatComplete(def, r)) { s.ok = false; s.rowsS[i] = null; continue; }
    const tl = Number(r.reviews_held) + Number(r.approvals_held) + Number(r.escalation_triggers);
    ns++; s.loads.push({ seat: str(r.seat), tl }); if (tl > mxl) mxl = tl; s.rowsS[i] = { tl };
  }
  if (ns < 2) s.ok = false;
  s.hi = mxl <= 0 ? 'None' : s.loads.filter(x => x.tl === mxl).map(x => x.seat).join(' and ') + ' (' + mxl + ')';
  for (const o of Object.values(s.rowsS)) if (o) o.txt = String(o.tl) + (mxl > 0 && o.tl === mxl ? ' (highest)' : '');
  return s;
}
const profile = (v, def) => {
  const s = profileStats(v, def);
  return {
    ...(s.ok ? { touchpoints_total: String(s.n), count_strategic: String(s.cl.Strategic), count_governance: String(s.cl.Governance), count_operational: String(s.cl.Operational),
      operational_share: s.share, top_recurring_category: s.top, recurring_categories: s.rec, work_waited_count: String(s.w), manager_bypassed_count: String(s.b),
      decision_delayed_count: String(s.d), highest_load_seat: s.hi } : nulls(PROFILE_OUT)),
    ...withColumns(v, 'touchpoints', i => ({ recurs: s.ok && s.rowsT[i] ? s.rowsT[i].recurs : null })),
    ...withColumns(v, 'seat_loads', i => ({ total_load: s.ok && s.rowsS[i] ? s.rowsS[i].txt : null })),
  };
};

/* ---------------- B6_D3V3: the date the sheet was locked ---------------- */
const locked_on = (v, def, { today = null } = {}) => ({ locked_on: v.locked === true ? today : null });

/* ---------------- B6L4: the Progress Log and the Strain Log ---------------- */
export const NUMBERS = ['Performance', 'Health', 'Learning', 'None of the three'];
export const STRAINS = ['Increasing workload', 'Slower decisions', 'Rework', 'Responsibility confusion', 'Owner stepping back in', 'Scope creep'];
const LOGS_OUT = ['progress_entries', 'progress_by_number', 'strain_entries', 'strain_by_category', 'strain_patterns'];
const complete = (def, table, r) => def.fields.find(f => f.name === table).columns.every(c => c.aux_id_column || !c.required || str(r[c.name]));
export function logsStats(v, def) {
  const s = { pn: 0, pby: Object.fromEntries(NUMBERS.map(k => [k, 0])), sn: 0, sby: Object.fromEntries(STRAINS.map(k => [k, 0])), valid: true, srows: {} };
  for (const { row: r } of rowsOf(def, v, 'progress_log')) { if (!complete(def, 'progress_log', r)) { s.valid = false; continue; } s.pn++; s.pby[r.linked_number]++; }
  const run = {};
  if (v.any_strain === 'Yes') for (const { row: r, i } of rowsOf(def, v, 'strain_log')) {
    if (!complete(def, 'strain_log', r)) { s.valid = false; s.srows[i] = null; continue; }
    const c = r.category; run[c] = (run[c] || 0) + 1; s.sn++; s.sby[c]++;
    s.srows[i] = { n: String(run[c]), p: run[c] >= 3 ? 'Pattern' : 'Once' };
  }
  s.pbyS = NUMBERS.map(k => k + ': ' + s.pby[k]).join('; ');
  s.sbyS = s.sn ? STRAINS.filter(k => s.sby[k] > 0).map(k => k + ': ' + s.sby[k]).join('; ') : 'None logged';
  const pat = STRAINS.filter(k => s.sby[k] >= 3);
  s.pat = pat.length ? pat.map(k => k + ' (' + s.sby[k] + ')').join('; ') : 'None';
  s.patList = pat;
  return s;
}
export function logsProblem(v, def) {
  const g = v.any_strain, pn = rowsOf(def, v, 'progress_log').length, sn = rowsOf(def, v, 'strain_log').length;
  if (!filled(g)) return 'Answer “Did at least one strain event appear in my window?” first.';
  if (!pn) return 'Write at least one Progress Log entry first.';
  if (g === 'No' && sn) return 'You answered No in section 4, but the Strain Log has entries. Change the answer or clear the log.';
  if (g === 'Yes' && !sn) return 'You said strain appeared. Log it first.';
  if (!logsStats(v, def).valid) return 'Complete every required box in every entry of both logs first.';
  return '';
}
const logs = (v, def) => {
  const ok = !logsProblem(v, def), s = logsStats(v, def);
  return {
    ...(ok ? { progress_entries: String(s.pn), progress_by_number: s.pbyS, strain_entries: String(s.sn), strain_by_category: s.sbyS, strain_patterns: s.pat } : nulls(LOGS_OUT)),
    ...withColumns(v, 'strain_log', i => { const x = ok && s.srows[i]; return { occurrence_count: x ? x.n : null, once_or_pattern: x ? x.p : null }; }),
  };
};

/* ---------------- B6L5: the result record ---------------- */
export const KINDS = ['Performance', 'Health', 'Learning'];
export const isNumber = x => /^-?\d+(\.\d+)?$/.test(str(x));
export const dirOf = (a, b) => (Number(b) > Number(a) ? 'Up' : Number(b) < Number(a) ? 'Down' : 'Same');
export function resultStats(v) {
  const s = { complete: true, bad: false, rows: [], ex: 0, nx: 0, te: 0, dirs: [] };
  (v.results || []).forEach((r, i) => {
    const a = str(r?.locked_start), b = str(r?.observed_value), rd = str(r?.read), e = str(r?.expected_direction);
    if (!a || !b || !rd || !e) { s.complete = false; s.rows.push(null); return; }
    if (!isNumber(a) || !isNumber(b)) { s.bad = true; s.rows.push(null); return; }
    const d = dirOf(a, b);
    if (rd === 'As I expected') s.ex++; else if (rd === 'Not as I expected') s.nx++; else s.te++;
    s.dirs.push(KINDS[i] + ': ' + d); s.rows.push({ d });
  });
  s.dirS = s.dirs.join('; ');
  return s;
}
const RESULT_OUT = ['reads_as_expected', 'reads_not_as_expected', 'reads_too_early', 'observed_directions'];
const result = v => {
  const s = resultStats(v), ok = s.complete && !s.bad && (v.results || []).length > 0;
  return {
    ...(ok ? { reads_as_expected: String(s.ex), reads_not_as_expected: String(s.nx), reads_too_early: String(s.te), observed_directions: s.dirS } : nulls(RESULT_OUT)),
    ...withColumns(v, 'results', i => ({ observed_direction: ok && s.rows[i] ? s.rows[i].d : null })),
  };
};

export const CALC46 = {
  'B4L1.paper_date': paper_date, 'B4_D3V1.revgap': revgap, 'B4L3.hidden': hidden, 'B4L3.audit': audit, 'B4L4.leaks': leaks,
  'B4L5.npr': npr, 'B4L5.gap': gap, 'B4L5.stack': stack, 'B4L5.freeze': freeze, 'B5L1.loops': loops, 'B5L3.log': log, 'B5L4.cycle': cycle,
  'B5L5.profile': profile, 'B6_D3V3.locked_on': locked_on, 'B6L4.logs': logs, 'B6L5.result': result,
};
