// The HTTP layer. It does three things only: work out who is calling (auth adapter), pass the call to the
// backend's one door, and turn the answer into an HTTP response. All rules live in @diamond/core.
import express from 'express';

const STATUS = { auth: 401, role: 403, assign: 403, wall: 403, nofn: 404, rate: 429, input: 400, rule: 409, bug: 500 };

export function createApp({ backendFor, auth, jobSecret, staticDir, devAuth }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' })); // a 10 MB file is about 13.4 MB as base64
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' });
    next();
  });

  // Development sign-in (never mounted in production).
  if (devAuth) app.use('/api/dev', devAuth.router(backendFor));

  // The one route. Public functions (caInfo, caUpload) answer with no user; everything else needs one.
  app.post('/api/call/:fn', async (req, res) => {
    try {
      const backend = await backendFor(req);
      const userId = await auth.resolve(req, backend);
      const out = await backend.call(req.params.fn, userId, req.body || {});
      res.status(out.ok ? 200 : STATUS[out.code] || 400).json(out);
    } catch (e) {
      console.error('[api]', req.params.fn, e);
      res.status(500).json({ ok: false, code: 'bug', error: 'The server could not complete that request.' });
    }
  });

  // Scheduled job: close habit weeks, refresh gate readiness, raise reminders. Called by Catalyst Cron.
  app.post('/api/jobs/daily', async (req, res) => {
    if (!jobSecret || req.get('x-job-secret') !== jobSecret) return res.status(403).json({ ok: false, error: 'Forbidden' });
    const backend = await backendFor(req);
    res.json(await backend.call('dailyJob', '__job__', {}));
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  if (staticDir) {
    app.use(express.static(staticDir, { index: 'index.html', maxAge: '1h', setHeaders: r => r.set('Cache-Control', 'public, max-age=3600') }));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile('index.html', { root: staticDir }));
  }
  return app;
}
