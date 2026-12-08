// The pilot's measures for the admin (Phase 6b): how a cohort moves, from states, dates and counts only. No owner
// content and no private fields; owners appear by business, as on the admin's other pages (D5-4).
import { istDate, addDays, diffDays, refuse } from '@diamond/core/lib/util.js';
import { IN_SCOPE, RECORDS } from '../config/programme.js';
import { RULES } from '../config/generated/rules.js';
import { FN_LABELS } from '../config/copy.js';
import * as M from './missions.js';

const RULE_TEXT = new Map(RULES.map(r => [r.id, r.rule]));
const fieldLabel = (recordId, name) => {
  const def = RECORDS[recordId];
  return def?.fields.find(f => f.name === name)?.label || def?.tables?.[name]?.label || name;
};

// HK-54: where the app stopped people, from hk_refusals. Grouped by what they tried, the rules and the record, with
// the tries (each refusal, repeats included) and how many people; and, from refused submissions, what was missing.
async function stopsOf(ctx, ids, cohortId) {
  const rows = (await ctx.store.find('hk_refusals', {})).filter(r => !r.redactedAt && (cohortId ? ids.has(r.ownerId) : true));
  const stops = new Map(), missing = new Map();
  for (const r of rows) {
    const k = [r.fn, r.rules.join(' '), r.recordId, r.missionId, r.stage, r.fields.join(' ')].join('|');
    const s = stops.get(k) || stops.set(k, { fn: r.fn, what: FN_LABELS[r.fn] || r.fn, code: r.code, rules: r.rules.map(id => ({ id, text: RULE_TEXT.get(id) ?? null })),
      recordId: r.recordId, title: r.recordId ? RECORDS[r.recordId]?.title ?? r.recordId : null, missionId: r.missionId, stage: r.stage,
      fields: r.fields.map(f => fieldLabel(r.recordId, f)), tries: 0, users: new Set(), lastAt: r.lastAt }).get(k);
    s.tries += r.count; s.users.add(r.userId ?? r.id); if (r.lastAt > s.lastAt) s.lastAt = r.lastAt;
    // A gap counts once per refusal, even when several rows of one table were short.
    for (const g of new Map(r.gaps.filter(g => g.recordId).map(g => [[g.recordId, g.field, g.rule].join('|'), g])).values()) {
      const gk = [g.recordId, g.field, g.rule].join('|');
      const m = missing.get(gk) || missing.set(gk, { recordId: g.recordId, title: RECORDS[g.recordId]?.title ?? g.recordId, field: g.field ? fieldLabel(g.recordId, g.field) : null,
        rule: g.rule, tries: 0, users: new Set() }).get(gk);
      m.tries += r.count; m.users.add(r.userId ?? r.id);
    }
  }
  const out = list => [...list.values()].map(({ users, ...x }) => ({ ...x, people: users.size })).sort((a, b) => b.tries - a.tries || b.people - a.people);
  return { stops: out(stops).slice(0, 40), missing: out(missing).slice(0, 40) };
}

const median = xs => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const pct = (n, of) => (of ? Math.round((100 * n) / of) : null);
const total = (card, k) => (card?.rows?.length && card.rows.every(r => r[k] != null) ? card.rows.reduce((n, r) => n + r[k], 0) : null);

// ponytail: reads whole tables and filters in memory; fine for a pilot cohort, aggregate in SQL past a few cohorts.
export async function measures(ctx, { cohortId } = {}) {
  if (cohortId && !(await ctx.store.get('hk_cohorts', cohortId))) refuse('input', 'Choose a cohort.');
  const owners = (await ctx.store.find('hk_owners', cohortId ? { cohortId } : {})).filter(o => !o.erasedAt);
  const ids = new Set(owners.map(o => o.id));
  const rows = async t => (await ctx.store.find(t, {})).filter(r => ids.has(r.ownerId));
  const [missions, subs, crs, standby, cards, checkins] = await Promise.all(['hk_missions', 'hk_submissions', 'hk_coach_records', 'hk_standby', 'hk_scorecards', 'hk_checkins'].map(rows));

  // Missions confirmed per owner, and the median days from a submission to its coach record.
  const confirmed = owners.map(o => ({ ownerId: o.id, business: o.business, confirmed: missions.filter(m => m.ownerId === o.id && m.state === 'Confirmed').length }))
    .sort((a, b) => b.confirmed - a.confirmed || a.business.localeCompare(b.business));
  const decided = crs.filter(r => r.status);
  const subOf = new Map(subs.map(s => [s.id, s]));
  const waits = decided.flatMap(r => { const s = subOf.get(r.submissionId); return s ? [diffDays(istDate(Date.parse(s.submittedAt)), istDate(Date.parse(r.decidedAt)))] : []; });

  // Per mission: how often a review asked for a resubmission, and per check how often it was marked (K9, cohort-wide).
  const reviews = IN_SCOPE.map(missionId => {
    const def = M.coachDef(missionId), done = decided.filter(r => r.missionId === missionId);
    const resub = done.filter(r => r.status === 'Needs resubmission').length;
    return { missionId, no: M.missionOf(missionId).no, name: M.missionOf(missionId).name, reviews: done.length, needsResubmission: resub, rate: pct(resub, done.length),
      checks: def.checks.map(c => { const fix = done.filter(r => r.checks[c.name] === 'fix').length, flag = done.filter(r => r.checks[c.name] === 'flag').length;
        return { name: c.name, label: c.label, fix, flag, rate: pct(fix + flag, done.length) }; }) };
  });

  // Flags open on each record when it was submitted.
  const flags = {};
  for (const s of subs) for (const ref of s.recordRefs) {
    const v = await ctx.store.get('hk_versions', ref.versionId), f = (flags[ref.recordId] ||= { recordId: ref.recordId, title: RECORDS[ref.recordId]?.title ?? ref.recordId, submitted: 0, flags: 0 });
    f.submitted++; f.flags += v?.flagsOpen?.length || 0;
  }

  // Score movement from the baseline to Checkpoint 1: the owner's baseline against the agreed Checkpoint 1 (or the
  // owner's own while the coach has not agreed it).
  const card = (o, stage) => cards.find(c => c.ownerId === o.id && c.stage === stage && c.status !== 'Draft');
  const movement = owners.map(o => {
    const base = total(card(o, 'baseline'), 'self_score'), cp1 = card(o, 'checkpoint_1');
    const now = total(cp1, 'agreed_score') ?? total(cp1, 'self_score');
    return base == null || now == null ? null : { ownerId: o.id, business: o.business, baseline: base, checkpoint1: now, agreed: cp1.status === 'Agreed', change: now - base };
  }).filter(Boolean);

  // The weekly check-ins (HK-1), week by week: owner-only fires and overrides, in total and per check-in.
  const weeks = {};
  for (const c of checkins) { const w = (weeks[c.weekStart] ||= { weekStart: c.weekStart, checkins: 0, fires: 0, overrides: 0 }); w.checkins++; w.fires += c.firesThisWeek; w.overrides += c.overridesThisWeek; }
  const trend = Object.values(weeks).sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    .map(w => ({ ...w, firesEach: Math.round((10 * w.fires) / w.checkins) / 10, overridesEach: Math.round((10 * w.overrides) / w.checkins) / 10 }));

  // Emails in the last 7 days, for every cohort: the cap is the whole programme's (HK-5).
  const since = addDays(istDate(ctx.now()), -6), week = (await ctx.store.find('hk_outbox', {})).filter(r => istDate(Date.parse(r.createdAt)) >= since);
  const count = s => week.filter(r => r.status === s).length;

  return {
    cohortId: cohortId ?? null, owners: owners.length, confirmed,
    review: { decided: decided.length, medianDays: median(waits), waiting: missions.filter(m => ['Submitted', 'Resubmitted'].includes(m.state)).length },
    reviews,
    standby: { used: standby.length, byMission: IN_SCOPE.map(id => ({ missionId: id, count: standby.filter(s => s.missionId === id).length })).filter(x => x.count) },
    extraAttempts: { granted: missions.filter(m => m.extraAttempt).length, byMission: IN_SCOPE.map(id => ({ missionId: id, count: missions.filter(m => m.missionId === id && m.extraAttempt).length })).filter(x => x.count) },
    flags: Object.values(flags).map(f => ({ ...f, perRecord: Math.round((10 * f.flags) / f.submitted) / 10 })).sort((a, b) => b.perRecord - a.perRecord || a.recordId.localeCompare(b.recordId)),
    movement, movementMedian: median(movement.map(m => m.change)),
    checkins: trend,
    emails: { since, sent: count('sent'), failed: count('failed'), held: count('held'), queued: count('queued') },
    ...(await stopsOf(ctx, ids, cohortId)),
  };
}
