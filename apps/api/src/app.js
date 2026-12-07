// The HTTP layer. It does three things only: work out who is calling (the session token), pass the call to
// the backend's one door, and turn the answer into an HTTP response. All rules live in @diamond/core and, for the
// Hackathon, @diamond/hackathon.
//   withBackend(req, fn): runs fn(backend) and returns its answer. On Vercel it wraps fn in a database transaction.
//   withHk(req, fn): the same for the Hackathon's backend (same sign-in, same store, its own one door).
import express from 'express';

const STATUS = { auth: 401, role: 403, assign: 403, wall: 403, nofn: 404, rate: 429, input: 400, rule: 409, bug: 500 };

export function createApp({ withBackend, withHk, auth, jobSecret, staticDir, devLogin }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' })); // a 3 MB file is about 4 MB as base64; Vercel's own limit is 4.5 MB
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' });
    next();
  });
  const answer = (req, res, fn, run = withBackend) => run(req, fn).then(
    out => res.status(out.ok ? 200 : STATUS[out.code] || 400).json(out),
    e => { console.error('[api]', req.path, e); res.status(500).json({ ok: false, code: 'bug', error: 'The server could not complete that request.' }); });

  // Development sign-in (never mounted on Vercel).
  if (devLogin) app.use('/api/dev', auth.devRouter(withBackend, withHk));

  // The one route. Public functions (caInfo, caUpload, signIn, setPassword) answer with no user; everything else needs one.
  app.post('/api/call/:fn', (req, res) => answer(req, res, async b => b.call(req.params.fn, await auth.resolve(req), req.body || {})));
  if (withHk) app.post('/api/hk/call/:fn', (req, res) => answer(req, res, async b => b.call(req.params.fn, await auth.resolve(req), req.body || {}), withHk));

  // Password sign-in: the core checks the password, and this layer turns the user id it returns into a session.
  const session = (fn, run) => (req, res) => answer(req, res, async b => {
    const out = await b.call(fn, null, req.body || {});
    return out.ok ? { ok: true, data: { token: auth.issue(out.data.userId, req.body?.remember === true) } } : out;
  }, run);
  app.post('/api/auth/login', session('signIn'));
  app.post('/api/auth/set-password', session('setPassword'));
  // A Hackathon link (/hackathon#/set-password/...): the same credentials, the Hackathon's own audit row (HK-36).
  if (withHk) app.post('/api/hk/auth/set-password', session('setPassword', withHk));

  // Daily job: close habit weeks, refresh gate readiness, raise reminders. Vercel Schedules calls it with
  // GET and "Authorization: Bearer <CRON_SECRET>".
  app.get('/api/jobs/daily', (req, res) => {
    if (!jobSecret || req.get('authorization') !== 'Bearer ' + jobSecret) return res.status(403).json({ ok: false, error: 'Forbidden' });
    answer(req, res, b => b.call('dailyJob', '__job__', {}));
  });
  if (withHk) app.get('/api/hk/jobs/daily', (req, res) => {
    if (!jobSecret || req.get('authorization') !== 'Bearer ' + jobSecret) return res.status(403).json({ ok: false, error: 'Forbidden' });
    answer(req, res, b => b.call('dailyJob', '__job__', {}), withHk);
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  if (staticDir) {
    app.use(express.static(staticDir, { index: 'index.html', maxAge: '1h', setHeaders: r => r.set('Cache-Control', 'public, max-age=3600') }));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile('index.html', { root: staticDir }));
  }
  return app;
}
