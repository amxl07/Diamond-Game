// Who may read or write what (V1, V2, V8, V11). Everything is closed unless a rule here opens it:
//   owner  reads and writes only their own records (V1);
//   coach  reads only the owners assigned to them, private fields included (V8), and writes none of their records;
//   admin  reads statuses; opening content writes a view-log row and leaves out private fields (D5-4, V2, HK-12).
// The backend writes refusals to the audit log. The Hackathon's audit and view logs are its own tables, hk_audit and
// hk_view_log, so Diamond's admin log never shows a Hackathon row (HK-36). ctx = { store, now(), user, person, role }.
import { refuse } from '@diamond/core/lib/util.js';

const DENY = 'Not found, or this owner is not assigned to you.';
export const nowIso = ctx => new Date(ctx.now()).toISOString();

export async function audit(ctx, action, detail, ownerId, extra) {
  await ctx.store.insert('hk_audit', { userId: ctx.user?.id ?? null, role: ctx.role || 'public', action, detail: detail || '', ownerId: ownerId || null, ...extra, at: nowIso(ctx) });
}
export async function viewLog(ctx, ownerId, what, ref) {
  await ctx.store.insert('hk_view_log', { userId: ctx.user.id, role: ctx.role, ownerId, what, ref: ref || null, at: nowIso(ctx) });
}

// reach(ctx, ownerId, { content, what, ref }) -> the hk_owners row, or a refusal. `content` marks a read of an
// owner's work rather than their status; for an admin that read is logged.
export async function reach(ctx, ownerId, { content = false, what = 'Opened records', ref = null } = {}) {
  const owner = ownerId ? await ctx.store.get('hk_owners', ownerId) : null;
  if (!owner || owner.erasedAt) refuse('assign', DENY); // HK-42: an erased owner's rows keep only their structure
  if (ctx.role === 'owner') { if (ctx.person.ownerId !== owner.id) refuse('assign', DENY); return owner; }
  if (ctx.role === 'coach') { if (owner.coachId !== ctx.user.id) refuse('assign', DENY); return owner; }
  if (ctx.role === 'admin') { if (content) await viewLog(ctx, owner.id, what, ref); return owner; }
  refuse('assign', DENY);
}

// The owner a call is about: an owner's own, unless they name someone else (refused); staff must name one.
export async function ownerFor(ctx, args, opts) {
  const id = ctx.role === 'owner' ? (args.ownerId ?? ctx.person.ownerId) : args.ownerId;
  return reach(ctx, id, opts);
}

// Only the owner writes their own records. Coaches and admins never do (the role check refuses them first).
// The lock makes one owner's calls run one after another: a write reads a record, changes it and writes it back, and
// the record screen saves each field on its own, so two saves can arrive together.
export async function own(ctx, args) {
  if (ctx.role !== 'owner') refuse('role', 'Only the owner writes their own records.');
  const owner = await reach(ctx, args.ownerId ?? ctx.person.ownerId);
  await ctx.store.lock('hk_owner:' + owner.id);
  return owner;
}

// Private fields are for the owner and the coach (V2, V8). Everyone else gets the record without them.
export const seesPrivate = ctx => ctx.role === 'owner' || ctx.role === 'coach';
