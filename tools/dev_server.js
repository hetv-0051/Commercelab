/* Local server: the app's files + the API at /v1.
   node tools/dev_server.js --mock   → in-memory database and test sign-in (no Firebase needed; used by the tests)
   PORT (default 8080). With --mock, database REST calls (accounts/…, leaderboard/…) are answered from memory too. */
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const express = require(path.join(__dirname, '..', 'backend', 'node_modules', 'express'));
const { createApp } = require('../backend/app');
const ROOT = process.env.CL_ROOT ? path.resolve(process.env.CL_ROOT) : path.join(__dirname, '..');   // CL_ROOT=dist serves the built site
const mock = process.argv.includes('--mock');
const port = Number(process.env.PORT) || 8080;

const app = express();
if (mock) {
  const { fakeDb } = require('../backend/test/fakes');
  const db = fakeDb(JSON.parse(process.env.MOCK_SEED || '{}'));
  const claims = {};
  const parse = (t) => { const [m, uid, email, v] = String(t).split('|'); if (m !== 'mock') throw new Error('bad'); return { uid, email, email_verified: v === '1' }; };
  const auth = {
    verifyIdToken: async (t) => Object.assign(parse(t), claims[parse(t).uid] || {}),
    getUser: async (uid) => ({ uid, customClaims: claims[uid] || {} }),
    setCustomUserClaims: async (uid, c) => { claims[uid] = c; }, updateUser: async () => {}, revokeRefreshTokens: async () => {}
  };
  app.use('/v1', createApp({ db, auth, config: require('../backend/owner.config.json') }));
  app.get('/vendor/firebase/firebase-app-compat.js', (req, res) => res.sendFile(path.join(__dirname, 'mock', 'firebase-mock.js')));
  app.get('/vendor/firebase/firebase-auth-compat.js', (req, res) => res.type('js').send('/* mock */'));
  // Database REST stand-in (only the paths the app writes itself).
  app.use('/__db', express.json({ limit: '200kb', type: () => true }), async (req, res) => {
    let who; try { who = parse(req.query.auth); } catch (e) { return res.status(401).json({ error: 'Permission denied' }); }
    const p = req.path.replace(/^\//, '').replace(/\.json$/, '');
    const own = new RegExp('^(accounts/' + who.uid + '/progress|leaderboard/(11|12)/' + who.uid + ')$').test(p);
    if (req.method === 'PUT') { if (!own) return res.status(401).json({ error: 'Permission denied' }); await db.ref(p).set(JSON.parse(JSON.stringify(req.body).replace(/\{"\.sv":"timestamp"\}/g, String(Date.now())))); return res.json(req.body); }
    if (!/^(leaderboard\/(11|12)|notices)$/.test(p)) return res.status(401).json({ error: 'Permission denied' });
    res.json((await db.ref(p).get()).val());
  });
  // Point the app's database calls at the stand-in above.
  app.get('/cl-config.js', (req, res) => res.type('js').send(fs.readFileSync(path.join(ROOT, 'cl-config.js'), 'utf8') + "\nCL.firebase.databaseURL = location.origin + '/__db';\n"));
  app.get('/__claims/:uid', (req, res) => res.json(claims[req.params.uid] || {}));
  app.get('/__dump', (req, res) => res.json(db.dump()));
}
app.use(express.static(ROOT, { index: 'index.html', dotfiles: 'ignore' }));
http.createServer(app).listen(port, () => console.log('CommerceLab dev server http://localhost:' + port + (mock ? ' (mock)' : '')));
