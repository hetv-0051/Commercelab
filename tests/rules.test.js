/* database.rules.json tested on Firebase's own Realtime Database emulator (needs Java).
   Run: npm run test:rules   (starts the emulator, runs this file, stops it).
   Checks that what the app really saves is accepted, and that tampered or other students' writes are refused. */
'use strict';
const test = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { load, ROOT } = require('./sandbox');

const HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
const NS = 'demo-commercelab-default-rtdb';
if (!HOST) { test('rules (emulator not running: use npm run test:rules)', { skip: true }, () => {}); return; }

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, claims) => {
  const t = Math.floor(Date.now() / 1000);
  return b64({ alg: 'none', typ: 'JWT' }) + '.' + b64(Object.assign({ sub: uid, user_id: uid, aud: 'demo-commercelab', iss: 'https://securetoken.google.com/demo-commercelab',
    iat: t, exp: t + 3600, auth_time: t, email: uid + '@example.com', email_verified: true, firebase: { sign_in_provider: 'password' } }, claims || {})) + '.';
};
async function req(method, p, who, body, query) {
  const q = new URLSearchParams(Object.assign({ ns: NS }, query || {}));
  const headers = {};
  if (who === 'owner') headers.Authorization = 'Bearer owner';            // emulator admin
  else if (who) q.set('auth', typeof who === 'string' ? token(who) : token(who.uid, who.claims));
  const r = await fetch('http://' + HOST + '/' + p + '.json?' + q, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, ok: r.ok, body: await r.json().catch(() => null) };
}
const okW = async (...a) => { const r = await req('PUT', ...a); assert.ok(r.ok, a[0] + ' should be accepted: ' + r.status + ' ' + JSON.stringify(r.body)); return r; };
const noW = async (...a) => { const r = await req('PUT', ...a); assert.ok(!r.ok, a[0] + ' should be refused'); return r; };

/** What the app really saves after weeks of use, made by the engine itself. */
function realBody() {
  const s = load({ now: '2026-10-20T05:00:00Z' }), { CL, ctx } = s;
  CL.state.profile = { name: 'Riya Patel', std: '12', medium: 'en' };
  const bank = CL.pool();
  let k = 0;
  for (let day = 0; day < 45; day++) {
    for (let i = 0; i < 40; i++) { const x = bank[k++ % bank.length]; CL.recordAnswer(x, (k % 4) !== 0); }
    CL.state.progress.sessions++;
    CL.state.progress.recent.push({ at: Date.now(), kind: 'today', label: "Today's 10 · " + day, n: 10, right: 7, xp: 60 });
    s.addDays(1);
  }
  const b = CL.progressBody();
  b.updatedAt = { '.sv': 'timestamp' };
  void ctx;
  return s.plain(b);
}

test.before(async () => {
  const rules = fs.readFileSync(path.join(ROOT, 'database.rules.json'), 'utf8');
  const r = await fetch('http://' + HOST + '/.settings/rules.json?ns=' + NS, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules });
  assert.ok(r.ok, 'rules loaded: ' + (await r.text()));
  await okW('', 'owner', {
    accounts: { u1: { profile: { name: 'Riya', std: '12', medium: 'en' } }, u2: { profile: { name: 'Ravi', std: '11', medium: 'gu' } },
      ub: { profile: { name: 'Blocked', std: '12', medium: 'en' }, blocked: true } },
    notices: { n1: { text: 'Hello', std: 'all', at: 1 } }, users: { old1: { email: 'a@example.com' } }
  });
});

test("the app's real save (45 days of practice) is accepted, and the student can read it back", async () => {
  const body = realBody();
  assert.equal(body.seen.length, 1500); assert.equal(body.mistakes.length, 300); assert.equal(Object.keys(body.days).length, 30);
  await okW('accounts/u1/progress', 'u1', body);
  const back = await req('GET', 'accounts/u1/progress', 'u1');
  assert.equal(back.body.xp, body.xp); assert.equal(back.body.seen.length, 1500);
  assert.ok(back.body.updatedAt > 0 && back.body.updatedAt <= Date.now() + 1000, 'database time');
});
test('a brand-new student (empty progress) can save', async () => {
  const s = load({ bank: false });
  const b = s.plain(s.CL.progressBody()); b.updatedAt = { '.sv': 'timestamp' };
  await okW('accounts/u2/progress', 'u2', b);
});
test('leaderboard: own entry in own Std only', async () => {
  await okW('leaderboard/12/u1', 'u1', { name: 'Riya', xp: 120, at: { '.sv': 'timestamp' } });
  await noW('leaderboard/11/u1', 'u1', { name: 'Riya', xp: 120 });
  await noW('leaderboard/12/u2', 'u1', { name: 'Riya', xp: 120 });
  await noW('leaderboard/12/u1', 'u1', { name: 'x'.repeat(21), xp: 1 });
  await noW('leaderboard/12/u1', 'u1', { name: 'Riya', xp: 1, extra: 1 });
  const r = await req('GET', 'leaderboard/12', 'u2', undefined, { orderBy: '"xp"', limitToLast: '50' });
  assert.ok(r.ok, 'top 50 by XP readable (index on xp)');
});
test("refused: another student's progress, a blocked student, profile / role / blocked flags", async () => {
  const s = load({ bank: false }); const b = s.plain(s.CL.progressBody()); b.updatedAt = { '.sv': 'timestamp' };
  await noW('accounts/u1/progress', 'u2', b);
  await noW('accounts/ub/progress', 'ub', b);
  await noW('accounts/u1/progress', null, b);
  await noW('accounts/u1/profile', 'u1', { name: 'X', std: '11', medium: 'en' });
  await noW('accounts/u1/role', 'u1', 'admin');
  await noW('accounts/u1/blocked', 'u1', false);
  await noW('leaderboard/12/ub', 'ub', { name: 'B', xp: 1 });
});
test('refused: tampered progress (bad types, impossible numbers, unknown fields, future time)', async () => {
  const s = load({ bank: false }); const good = s.plain(s.CL.progressBody()); good.updatedAt = { '.sv': 'timestamp' };
  const bad = [
    { xp: '9999' }, { xp: -1 }, { xp: 20000000 }, { qs: 5, correct: 6 }, { extra: 1 }, { updatedAt: Date.now() + 864e5 },
    { lastDay: '2026-12-06-x' }, { subj: { ac: { qs: 1, correct: 2 } } }, { subj: { sp: { qs: 1, correct: 1 } } }, { diff: { insane: { qs: 1, correct: 0 } } },
    { days: { tomorrow: 1 } }, { mistakes: ['7'] }, { seen: [0] }, { recent: [{ at: 1, n: 2, right: 3 }] }, { recent: [{ at: 1, n: 2, right: 1, hack: true }] }
  ];
  for (const change of bad) await noW('accounts/u1/progress', 'u1', Object.assign({}, good, change));
  const missing = Object.assign({}, good); delete missing.xp;
  await noW('accounts/u1/progress', 'u1', missing);
});
test('reading: own account yes, others no, admin yes; notices for signed-in students; old v35 records closed', async () => {
  assert.equal((await req('GET', 'accounts/u2', 'u1')).ok, false);
  assert.equal((await req('GET', 'accounts/u2', { uid: 'adm', claims: { admin: true } })).ok, true);
  assert.equal((await req('GET', 'notices', 'u1', undefined, { orderBy: '"at"', limitToLast: '5' })).ok, true);
  assert.equal((await req('GET', 'notices', null)).ok, false);
  assert.equal((await req('GET', 'users', 'u1')).ok, false);
  assert.equal((await req('GET', 'leaderboard', 'u1')).ok, false, 'only one Std at a time');
});
