'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { createApp, scrubLog } = require('../app');
const { fakeDb, fakeAuth } = require('./fakes');

const NOW = Date.UTC(2026, 11, 6, 6, 0, 0);
const TOKENS = {
  riya: { uid: 'u_riya', email: 'riya@example.com', email_verified: true },
  ravi: { uid: 'u_ravi', email: 'ravi@example.com', email_verified: false },
  owner: { uid: 'u_owner', email: 'hetvaghela2117@gmail.com', email_verified: true },
  ownerUnverified: { uid: 'u_owner2', email: 'hetvaghela2117@gmail.com', email_verified: false }
};
const open = [];
test.afterEach(() => { while (open.length) open.pop()(); });
function start(seed) {
  const db = fakeDb(seed), auth = fakeAuth(TOKENS);
  const app = createApp({ db, auth, config: require('../owner.config.json'), now: () => NOW, log: { error() {} } });
  const server = http.createServer(app).listen(0);
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (method, path, token, body) => {
    const r = await fetch(base + path, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() };
  };
  const close = () => { server.closeAllConnections(); server.close(); };
  open.push(close);
  return { db, auth, call, close: () => {} };
}

test('health needs no sign-in; other routes do', async () => {
  const t = start();
  assert.equal((await t.call('GET', '/health')).body.ok, true);
  assert.equal((await t.call('GET', '/account/me')).status, 401);
  assert.equal((await t.call('GET', '/account/me', 'nonsense')).status, 401);
  t.close();
});

test('setup: no approval step, validates input, strips markup', async () => {
  const t = start();
  let r = await t.call('POST', '/account/setup', 'riya', { name: 'R', std: '12', medium: 'en' });
  assert.equal(r.status, 400);
  r = await t.call('POST', '/account/setup', 'riya', { name: 'Riya <b>Patel</b>', std: '13', medium: 'en' });
  assert.equal(r.status, 400);
  r = await t.call('POST', '/account/setup', 'riya', { name: 'Riya <b>Patel</b>', std: '12', medium: 'gu', city: 'Surat' });
  assert.equal(r.status, 200);
  assert.equal(r.body.profile.name, 'Riya b Patel /b');
  const me = await t.call('GET', '/account/me', 'riya');
  assert.equal(me.body.profile.medium, 'gu');
  assert.equal(me.body.profile.std, '12');
  assert.equal(me.body.blocked, false);
  assert.ok(!('status' in me.body.profile), 'no pending/approved status');
  t.close();
});

test('legacy v35 account moves over with a verified matching email only', async () => {
  const seed = { users: {
    old1: { email: 'riya@example.com', name: 'Riya', std: '11', xp: 420, streak: 3, bestStreak: 9, qs: 120, totalCorrect: 90, totalSessions: 12,
      subjectStats: { ac: { qs: 50, correct: 40 }, oc: { qs: 30, correct: 20 }, sp: { qs: 40, correct: 30 } }, password: 'secret123', status: 'approved' },
    old2: { email: 'ravi@example.com', name: 'Ravi', xp: 10 }
  } };
  const t = start(seed);
  assert.equal((await t.call('POST', '/account/claim-legacy', 'ravi')).status, 403, 'unverified email cannot claim');
  const r = await t.call('POST', '/account/claim-legacy', 'riya');
  assert.equal(r.body.moved, true);
  const d = t.db.dump();
  const a = d.accounts.u_riya;
  assert.equal(a.progress.xp, 420);
  assert.deepEqual(a.progress.subj, { ac: { qs: 50, correct: 40 }, bs: { qs: 30, correct: 20 } }, 'OCM -> bs, SPCC dropped');
  assert.equal(a.profile.std, '11');
  assert.equal(d.users.old1.migratedTo, 'u_riya');
  assert.equal(d.users.old1.password, undefined, 'old plain password deleted');
  assert.equal((await t.call('POST', '/account/claim-legacy', 'riya')).body.already, true);
  t.close();
});

test('legacy move keeps practice already done in the new app (larger totals win, nothing wiped)', async () => {
  const seed = {
    users: { old1: { email: 'riya@example.com', name: 'Riya', std: '12', xp: 420, bestStreak: 9, qs: 120, totalCorrect: 90, totalSessions: 12,
      subjectStats: { ac: { qs: 50, correct: 40 }, oc: { qs: 5, correct: 5 } } } },
    accounts: { u_riya: { profile: { name: 'Riya Patel', std: '12', medium: 'en' },
      progress: { xp: 900, streak: 2, bestStreak: 2, lastDay: '2026-12-01', qs: 60, correct: 50, sessions: 4,
        subj: { bs: { qs: 20, correct: 18 }, st: { qs: 40, correct: 32 } }, mistakes: [7, 9], days: { '2026-12-01': 60 } } } }
  };
  const t = start(seed);
  assert.equal((await t.call('POST', '/account/claim-legacy', 'riya')).body.moved, true);
  const p = t.db.dump().accounts.u_riya.progress;
  assert.equal(p.xp, 900, 'new-app XP kept (larger)');
  assert.equal(p.qs, 120); assert.equal(p.correct, 90); assert.equal(p.sessions, 12); assert.equal(p.bestStreak, 9);
  assert.equal(p.streak, 2); assert.equal(p.lastDay, '2026-12-01');
  assert.deepEqual(p.subj, { ac: { qs: 50, correct: 40 }, bs: { qs: 20, correct: 18 }, st: { qs: 40, correct: 32 } });
  assert.deepEqual(p.mistakes, [7, 9], 'mistake book kept');
  assert.equal(t.db.dump().accounts.u_riya.profile.name, 'Riya Patel', 'profile not replaced');
  t.close();
});

test('owner claim: only the owner email, only when verified', async () => {
  const t = start();
  assert.equal((await t.call('POST', '/admin/claim-owner', 'riya')).status, 403);
  assert.equal((await t.call('POST', '/admin/claim-owner', 'ownerUnverified')).status, 403);
  assert.equal((await t.call('GET', '/admin/summary', 'riya')).status, 403);
  const r = await t.call('POST', '/admin/claim-owner', 'owner');
  assert.equal(r.body.admin, true);
  assert.equal(t.auth.claims.u_owner.admin, true);
  assert.equal((await t.call('GET', '/admin/summary', 'owner')).status, 200);
  t.close();
});

test('admin: summary, search, block (blocked student is locked out), notice, log', async () => {
  const t = start();
  await t.call('POST', '/account/setup', 'riya', { name: 'Riya Patel', std: '12', medium: 'en' });
  await t.call('POST', '/admin/claim-owner', 'owner');
  const s = (await t.call('GET', '/admin/summary', 'owner')).body;
  assert.equal(s.students, 1); assert.equal(s.std12, 1); assert.equal(s.newToday, 1);
  const u = (await t.call('GET', '/admin/users?q=riya', 'owner')).body;
  assert.equal(u.users[0].uid, 'u_riya');
  assert.equal((await t.call('POST', '/admin/users/block', 'owner', { uid: 'u_owner', blocked: true })).status, 400);
  await t.call('POST', '/admin/users/block', 'owner', { uid: 'u_riya', blocked: true });
  assert.equal(t.auth.disabled.u_riya, true); assert.equal(t.auth.revoked.u_riya, true);
  assert.equal((await t.call('GET', '/account/me', 'riya')).status, 403);
  await t.call('POST', '/admin/users/block', 'owner', { uid: 'u_riya', blocked: false });
  assert.equal((await t.call('GET', '/account/me', 'riya')).status, 200);
  assert.equal((await t.call('POST', '/admin/notice', 'owner', { text: 'Board exam timetable is out', std: '12' })).status, 200);
  const log = (await t.call('GET', '/admin/log', 'owner')).body.log.map((x) => x.action);
  assert.deepEqual(log.sort(), ['block', 'claim-owner', 'notice', 'unblock']);
  t.close();
});

test('bad input and logs', async () => {
  const t = start();
  assert.equal((await t.call('GET', '/nope', 'riya')).status, 404);
  assert.equal(scrubLog('a riya@example.com eyJhbGciOiJ.eyJzdWIiOiIx.sig 9876543210'), 'a [email] [token] [number]');
  t.close();
});
