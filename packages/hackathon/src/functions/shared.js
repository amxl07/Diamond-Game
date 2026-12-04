// Functions every Hackathon role calls.
export function register(def, { allowDevLogin }) {
  // Who is signed in: the caller's Hackathon role (null if they are not in the Hackathon) and, for an owner, their
  // owner id and cohort. diamondRole tells the web app whether to ask Diamond too (one account across programmes).
  def('me', 'any', async ctx => {
    const o = ctx.person?.ownerId ? await ctx.store.get('hk_owners', ctx.person.ownerId) : null;
    return { id: ctx.user.id, name: ctx.user.name, role: ctx.role, ownerId: o?.id ?? null, cohortId: o?.cohortId ?? null, business: o?.business ?? null, diamondRole: ctx.user.role || null };
  });

  // Development and demo only: the Hackathon people, for the test-account picker. Never registered in production.
  if (allowDevLogin) def('accounts', 'public', async ctx => {
    const out = [];
    for (const p of await ctx.store.find('hk_people', {})) {
      const u = await ctx.store.get('users', p.userId);
      const o = p.ownerId ? await ctx.store.get('hk_owners', p.ownerId) : null;
      if (u && u.active !== false) out.push({ id: u.id, name: u.name, email: u.email, hkRole: p.role, label: o?.business || '' });
    }
    return out;
  });
}
