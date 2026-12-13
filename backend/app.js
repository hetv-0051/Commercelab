'use strict';
/** CommerceLab API (Express). server.js / netlify-handler.js pass the real Firebase Admin services; tests pass fakes.
 *  Every route except /health needs a Firebase ID token: Authorization: Bearer <token>. */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { HttpError } = require('./lib/util');
const { createAccount } = require('./lib/account');
const { createAdmin } = require('./lib/admin');

/** Never write tokens or emails to logs. */
function scrubLog(v) {
  return String(v)
    .replace(/eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g, '[token]')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/\+?\d[\d\s-]{8,}\d/g, '[number]');
}

/** A short, key-free description of a Firebase set-up error. */
function setupMsg(e) { return String((e && (e.code ? e.code + ': ' : '') + (e.message || e)) || 'error').replace(/-----BEGIN[\s\S]*?-----END[^-]*-----/g, '[key]').slice(0, 240); }

function createApp(deps) {
  const { db, auth, config = {}, now = () => Date.now(), log = console, env = {} } = deps;
  const account = createAccount({ db, now });
  const admin = createAdmin({ db, auth, config, now });

  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  const origins = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors({ origin: (o, cb) => cb(null, !o || origins.includes(o)), methods: ['GET', 'POST'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.use(express.json({ limit: '16kb' }));
  // Netlify gives the caller's address in x-nf-client-connection-ip; elsewhere req.ip (trust proxy) is used.
  const clientIp = (req) => String(req.headers['x-nf-client-connection-ip'] || req.ip || req.socket?.remoteAddress || 'unknown');
  app.use(rateLimit({ windowMs: 60e3, limit: 120, standardHeaders: true, legacyHeaders: false,
    keyGenerator: (req) => rateLimit.ipKeyGenerator ? rateLimit.ipKeyGenerator(clientIp(req)) : clientIp(req), validate: { ip: false } }));

  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).then((r) => res.json(r)).catch(next);

  async function signedIn(req, res, next) {
    try {
      const m = /^Bearer (.+)$/.exec(req.get('Authorization') || '');
      if (!m) throw new HttpError(401, 'Sign in first');
      let t;
      try { t = await auth.verifyIdToken(m[1], true); } catch (e) {
        // app/... errors mean the server's Firebase key is wrong, not the student's sign-in.
        if (e && /^app\//.test(String(e.code || ''))) { log.error('firebase key problem', e.code); throw new HttpError(500, 'Server key problem: ' + setupMsg(e), 'setup'); }
        throw new HttpError(401, 'Sign in again');
      }
      req.user = { uid: t.uid, email: t.email || '', email_verified: !!t.email_verified, admin: t.admin === true };
      const blocked = (await db.ref('accounts/' + t.uid + '/blocked').get()).val();
      if (blocked && !req.user.admin) throw new HttpError(403, 'This account is blocked', 'blocked');
      next();
    } catch (e) { next(e); }
  }
  const adminOnly = (req, res, next) => (req.user && req.user.admin ? next() : next(new HttpError(403, 'Admins only')));

  app.get('/health', (req, res) => res.json({ ok: true, app: 'commercelab', time: now() }));
  // Checks the Firebase key and database for real; open /v1/health/firebase in a browser after a deploy.
  app.get('/health/firebase', wrap(async () => {
    const out = { ok: true, auth: 'ok', database: 'ok' };
    const limit = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timed out')), 8000))]);
    try { await limit(auth.listUsers(1)); } catch (e) { out.ok = false; out.auth = setupMsg(e); }
    try { await limit(db.ref('health_check').get()); } catch (e) { out.ok = false; out.database = setupMsg(e); }
    return out;
  }));

  app.get('/account/me', signedIn, wrap((req) => account.me(req.user)));
  app.post('/account/setup', signedIn, wrap((req) => account.setup(req.user, req.body)));
  app.post('/account/claim-legacy', signedIn, wrap((req) => account.claimLegacy(req.user)));

  app.post('/admin/claim-owner', signedIn, wrap((req) => admin.claimOwner(req.user)));
  app.get('/admin/summary', signedIn, adminOnly, wrap(() => admin.summary()));
  app.get('/admin/users', signedIn, adminOnly, wrap((req) => admin.users(req.query.q)));
  app.post('/admin/users/block', signedIn, adminOnly, wrap((req) => admin.setBlocked(req.user, req.body)));
  app.post('/admin/users/admin', signedIn, adminOnly, wrap((req) => admin.setAdmin(req.user, req.body)));
  app.post('/admin/notice', signedIn, adminOnly, wrap((req) => admin.notice(req.user, req.body)));
  app.get('/admin/log', signedIn, adminOnly, wrap(() => admin.logList()));

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code });
    if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Too large' });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Bad request' });
    log.error('api error', scrubLog(err && err.stack || err));
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
module.exports = { createApp, scrubLog };
