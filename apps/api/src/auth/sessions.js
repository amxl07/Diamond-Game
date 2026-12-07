// Sessions: a signed token (HMAC-SHA256) that the web app sends as a Bearer header. It is valid 12 hours, or 30 days
// when the person ticks "Keep me signed in on this device" (members open the site on their own phones many times a day).
// ponytail: tokens are not stored, so one cannot be ended early (a password change leaves it working); switching the
// account off (active: false) still stops it at once. Add a per-user token version if early sign-out is needed.
// No cookies, so no cross-site request forgery. Passwords are checked by the core (signIn, setPassword);
// this file only issues and verifies tokens. devRouter() adds the test-account picker for local development
// and is never mounted on Vercel.
import express from 'express';
import crypto from 'node:crypto';

export function sessions({ secret }) {
  if (!secret || secret.length < 16) throw new Error('SESSION_SECRET must be at least 16 characters.');
  const sign = payload => crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const issue = (userId, remember = false) => { const p = `${userId}.${Date.now() + (remember ? 30 * 86400000 : 12 * 3600000)}`; return `${p}.${sign(p)}`; };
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
    issue,
    resolve: async req => verify((req.get('authorization') || '').replace(/^Bearer\s+/i, '')),
    devRouter(withBackend, withHk) {
      const r = express.Router();
      // Every account, with its Hackathon role beside its Diamond role (one account across programmes).
      r.get('/accounts', async (req, res) => {
        const d = await withBackend(req, b => b.call('accounts', null, {}));
        if (!d.ok || !withHk) return res.json(d);
        const h = await withHk(req, b => b.call('accounts', null, {}));
        const hk = new Map((h.ok ? h.data : []).map(x => [x.id, x]));
        res.json({ ok: true, data: d.data.map(u => (hk.has(u.id) ? { ...u, hkRole: hk.get(u.id).hkRole, hkLabel: hk.get(u.id).label } : u)) });
      });
      r.post('/login', async (req, res) => {
        const list = await withBackend(req, b => b.call('accounts', null, {}));
        const u = list.ok && list.data.find(x => x.id === req.body.userId);
        if (!u) return res.status(400).json({ ok: false, error: 'No such account.' });
        res.json({ ok: true, data: { token: issue(u.id), user: u } });
      });
      return r;
    }
  };
}
