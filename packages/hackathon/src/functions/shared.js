// Functions every Hackathon role calls.
export function register(def) {
  // Who is signed in: the caller's Hackathon role and, for an owner, their owner id and cohort.
  def('me', ['owner', 'coach', 'admin'], async ctx => {
    const o = ctx.person.ownerId ? await ctx.store.get('hk_owners', ctx.person.ownerId) : null;
    return { id: ctx.user.id, name: ctx.user.name, role: ctx.role, ownerId: o?.id ?? null, cohortId: o?.cohortId ?? null };
  });
}
