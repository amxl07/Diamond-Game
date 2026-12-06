// Passwords and sign-in links, shared by Diamond and the Hackathon (one account per person across programmes).
// PBKDF2-SHA256 through Web Crypto, so the core still runs in Node and in the browser. The credentials table (one row
// per user, id = user id) is never returned by any function and is not exported.
export const ITERATIONS = 600000, LINK_DAYS = 7, LOCK_MS = 15 * 60000;
const enc = s => new TextEncoder().encode(s);
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
export const sha256 = async s => b64(await crypto.subtle.digest('SHA-256', enc(s)));
export const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(salt), iterations }, key, 256));
}

// A one-time sign-in link for a user, sent by hand. It works for 7 days (or `hours`, for the Hackathon's emailed
// link), a new link stops the old one, and the old password keeps working until a new one is set. The caller checks
// who may make it and writes the audit row.
export async function makeLink(ctx, user, { hours } = {}) {
  const token = randomToken(), patch = { linkHash: await sha256(token), linkUntil: ctx.now() + (hours ? hours * 3600000 : LINK_DAYS * 86400000) };
  if (await ctx.store.get('credentials', user.id)) await ctx.store.update('credentials', user.id, patch);
  else await ctx.store.insert('credentials', Object.assign({ id: user.id }, patch));
  return hours ? { path: '#/set-password/' + token, hours } : { path: '#/set-password/' + token, days: LINK_DAYS };
}
