// Where the app stopped someone (HK-54), so the pilot can see where people get stuck. Every refused call whose code is
// rule or input becomes facts, never words:
//
//   hk_refusals: { userId, role, ownerId, fn, code, rules, recordId, missionId, instance, stage, fields, gaps, key, day,
//                  count, at, lastAt }
//
// Never the message: a few messages repeat what was typed ("“…” is not in your Pain Scan Entries"). Kept instead: the
// rule IDs the message starts with; the record, mission, instance and stage the call named, only when the app knows
// them; the record's own field and table labels found in the message (labels come from the app, so a match names a
// field, never a value); and for a refused submission each gap's rule, record and field. The same refusal for the same
// person on the same IST day counts up instead of adding a row, so trying five times shows as five. Access refusals
// (auth, role, assign) stay in hk_audit. Like the audit log this is not the owner's data (no export, no erasure: it
// holds none of their words) and it loses who after retention.logDays (redactLogs in privacy.js); the privacy notice's
// "a short record that something happened" covers it.
import { istDate } from '@diamond/core/lib/util.js';
import { RECORDS, MISSIONS, SCORECARD_STAGES } from '../config/programme.js';

export const RECORDED = ['rule', 'input'];
const RULE = /^(?:HK-\d+|SC-S\d+|DEC-\d+|DEF-\d+|M5-Q\d+|D\d-\d|[A-Z]\d{1,2})$/;
const MISSION_IDS = new Set(MISSIONS.map(m => m.id));
const MIN_LABEL = 4; // shorter labels would match ordinary words

// The rule IDs a message starts with: "P14 L18 Mission 5 is not ready…" gives P14 and L18.
export function leadingRules(message) {
  const out = [];
  for (const word of String(message || '').split(/\s+/)) { if (!RULE.test(word)) break; out.push(word); }
  return out;
}

const fieldOf = (recordId, name) => {
  const def = RECORDS[recordId];
  return def && typeof name === 'string' && (def.fields.some(f => f.name === name) || name in (def.tables || {})) ? name : null;
};

// The facts of one refusal. args is what the caller sent; only values the app recognises are kept.
export function facts(code, message, details, args = {}) {
  const recordId = typeof args.recordId === 'string' && RECORDS[args.recordId] ? args.recordId : null;
  const def = recordId ? RECORDS[recordId] : null, msg = String(message || '');
  const fields = def ? [...new Set([
    ...def.fields.filter(f => f.label && f.label.length >= MIN_LABEL && msg.includes(f.label)).map(f => f.name),
    ...Object.entries(def.tables || {}).filter(([, t]) => t.label && t.label.length >= MIN_LABEL && msg.includes(t.label)).map(([k]) => k),
  ])].sort() : [];
  const gaps = Array.isArray(details?.gaps) ? details.gaps.map(g => {
    const rec = typeof g.recordId === 'string' && RECORDS[g.recordId] ? g.recordId : null;
    return { rule: RULE.test(g.rule) ? g.rule : null, recordId: rec, instance: Number.isInteger(g.instance) ? g.instance : null, field: rec ? fieldOf(rec, g.field) : null };
  }) : [];
  return {
    code, rules: leadingRules(msg), recordId,
    missionId: typeof args.missionId === 'string' && MISSION_IDS.has(args.missionId) ? args.missionId : def?.mission ?? null,
    instance: Number.isInteger(args.instance) ? args.instance : null,
    stage: typeof args.stage === 'string' && args.stage in SCORECARD_STAGES ? args.stage : null,
    fields, gaps,
  };
}

// Called by the backend after a refusal; it must never mask the refusal itself.
export async function record(ctx, fn, refusal, args = {}) {
  if (!RECORDED.includes(refusal.code) || ctx.role === 'job') return null;
  const f = facts(refusal.code, refusal.message, refusal.details, args || {});
  const ownerId = ctx.person?.ownerId
    || (typeof args?.ownerId === 'string' && (await ctx.store.get('hk_owners', args.ownerId)) ? args.ownerId : null);
  const userId = ctx.user?.id ?? null, at = new Date(ctx.now()).toISOString(), day = istDate(ctx.now());
  const key = [day, fn, f.code, f.rules.join(' '), f.recordId, f.missionId, f.instance, f.stage, f.fields.join(' ')].map(x => x ?? '').join('|');
  const same = await ctx.store.one('hk_refusals', { key, userId });
  if (same) return ctx.store.update('hk_refusals', same.id, { count: same.count + 1, lastAt: at });
  return ctx.store.insert('hk_refusals', { userId, role: ctx.role || 'public', ownerId, fn, ...f, key, day, count: 1, at, lastAt: at });
}
