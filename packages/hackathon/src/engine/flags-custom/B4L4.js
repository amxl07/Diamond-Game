// B4L4 Reports Versus Reality (derived spec). Ported from the worksheet's custom_logic_source; messages word for word.
// The calculation is calcs-bonus4-6.js leaks. The worksheet shows its first blocking problem in each table; the app
// lists each.
import { dataRows } from '../fields.js';
import { leakStats, lookedAcross } from '../calcs-bonus4-6.js';
import { str, isInt, hinter } from './_b46.js';
import { COPY } from '../../config/copy.js';

// parked: his flag words (F12) on M7-C fix_parked_note, solution words (B4L3's list): nothing is fixed this mission. The
// message is B4L4's own instruction (COPY.parkedFix). Not in the worksheet's code.
export const flags = {
  parked: t => (/\b(improve|fix|fixed|new system|training|discipline|culture)\b/i.test(t) ? COPY.parkedFix : ''),
  cause: t => /\b(because|due to|as a result of|the reason is|caused by)\b/i.test(t) ? 'That is a cause. Describe what happened, not why you think it happened. “The client asked for three rounds of revisions” is a fact. “…because our proposal was unclear” is speculation.' : '',
};

export function hints(v, def) {
  const out = [], at = hinter(out), L = lookedAcross(v), s = leakStats(v, def);
  for (const { row: r, i } of dataRows(def, v, 'distortions')) {
    if (str(r.count_in_set) && !isNaN(L) && Number(r.count_in_set) > L) at('distortions', i, 'count_in_set', 'more_than_looked', 'That is more than the ' + L + ' instances you looked across.');
    if (r.facts_not_causes === 'No') at('distortions', i, 'facts_not_causes', 'facts', 'Rewrite the entry so it says what happened, then answer Yes.');
  }
  for (const { row: r, i } of dataRows(def, v, 'leaks')) {
    const c = str(r.leak_count), n = str(r.instances_affected), mc = [];
    if (n && !isNaN(L) && Number(n) > L) at('leaks', i, 'instances_affected', 'more_than_looked', 'That is more than the ' + L + ' instances you looked across.');
    if (c && n && Number(c) < Number(n)) mc.push('The count cannot be lower than the number of instances.');
    const ds = str(r.leak_dates).split(/[,;]/).map(x => x.trim()).filter(Boolean);
    if (c && ds.length > 1 && ds.length !== Number(c)) mc.push('You listed ' + ds.length + ' dates but gave a count of ' + c + '. Every count should tie to dates you can point to.');
    at('leaks', i, 'leak_count', 'count', mc.join(' '));
    const fr = s.rows[i]?.pat ? String(s.rows[i].fr) : '', t = str(r.threat_rank);
    if (t && fr && t !== fr && !str(r.rank_reason)) at('leaks', i, 'threat_rank', 'rank_reason', 'Your threat rank differs from the frequency rank. Say why, in the box below.');
  }
  return out;
}

export function extra(v, def) {
  const missing = [], need = (field, message, row) => missing.push({ field, ...(row != null ? { row } : {}), message }), L = lookedAcross(v);
  for (const { row: r, i } of dataRows(def, v, 'distortions')) {
    const c = str(r.count_in_set);
    if (c && (!isInt(c) || Number(c) < 1)) need('distortions', 'Distortion ' + (i + 1) + ': the count must be a whole number, 1 or more.', i);
    else if (c && !isNaN(L) && Number(c) > L) need('distortions', 'Distortion ' + (i + 1) + ': it cannot appear in more instances than the ' + L + ' you looked across.', i);
    else if (r.facts_not_causes === 'No') need('distortions', 'Distortion ' + (i + 1) + ': rewrite it as what happened, not why, then answer Yes.', i);
  }
  const s = leakStats(v, def);
  if (s.bad) need('leaks', s.bad);
  else if (s.complete && !isNaN(L)) {
    const pr = [];
    for (const { row: r, i } of dataRows(def, v, 'leaks')) {
      const x = s.rows[i];
      if (!x) continue;
      if (x.pat) {
        if (x.score == null) need('leaks', 'Leak ' + (i + 1) + ' is a pattern. Answer all five Impact Trace questions.', i);
        pr.push({ i, t: str(r.threat_rank), why: str(r.rank_reason), fr: String(x.fr) });
      } else if (str(r.threat_rank)) need('leaks', 'Leak ' + (i + 1) + ' is an incident. Incidents are listed but not ranked: clear its threat rank.', i);
    }
    if (s.allAnswered) {
      const P = pr.length, seen = {};
      for (const p of pr) {
        if (!isInt(p.t) || Number(p.t) < 1 || Number(p.t) > P) need('leaks', 'Leak ' + (p.i + 1) + ': rank each pattern from 1 to ' + P + ' by threat to stability.', p.i);
        else if (seen[p.t]) need('leaks', 'Two patterns share the threat rank ' + p.t + '. Rank them 1 to ' + P + ' with no ties.', p.i);
        else seen[p.t] = 1;
      }
      for (const p of pr) if (p.t !== p.fr && !p.why && isInt(p.t)) need('leaks', 'Leak ' + (p.i + 1) + ': your threat rank differs from the frequency rank. Say why.', p.i);
    }
  }
  return { missing, notes: [] };
}
