// Development sign-in: pick a test account, receive a signed token (HMAC-SHA256). Local use only.
// Production uses Catalyst Authentication instead (catalyst-auth.js); this router is never mounted there.
import express from 'express';
import crypto from 'node:crypto';

export function devAuth({ secret }) {
  if (!secret || secret.length < 16) throw new Error('DEV_SESSION_SECRET must be at least 16 characters.');
  const sign = payload => crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const issue = userId => { const p = `${userId}.${Date.now() + 12 * 3600000}`; return `${p}.${sign(p)}`; };
  const verify = token => {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const p = parts[0] + '.' + parts[1];
    const expected = sign(p);
    if (expected.length !== parts[2].length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return null;
    if (Number(parts[1]) < Date.now()) return null;
    return parts[0];
  };
  return {
    resolve: async req => verify((req.get('authorization') || '').replace(/^Bearer\s+/i, '')),
    router(backendFor) {
      const r = express.Router();
      r.get('/accounts', async (req, res) => res.json(await (await backendFor(req)).call('accounts', null, {})));
      r.post('/login', async (req, res) => {
        const backend = await backendFor(req);
        const list = await backend.call('accounts', null, {});
        const u = list.ok && list.data.find(x => x.id === req.body.userId);
        if (!u) return res.status(400).json({ ok: false, error: 'No such account.' });
        res.json({ ok: true, data: { token: issue(u.id), user: u } });
      });
      return r;
    }
  };
}
