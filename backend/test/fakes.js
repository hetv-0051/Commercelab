'use strict';
/* In-memory stand-ins for Firebase Admin database() and auth(), enough for the API tests. */
function fakeDb(initial) {
  const root = { v: JSON.parse(JSON.stringify(initial || {})) };
  let n = 0;
  const parts = (p) => String(p || '').split('/').filter(Boolean);
  const read = (p) => parts(p).reduce((o, k) => (o == null ? undefined : o[k]), root.v);
  function write(p, val) {
    const ks = parts(p);
    if (!ks.length) { root.v = val; return; }
    let o = root.v || (root.v = {});
    for (const k of ks.slice(0, -1)) o = o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {});
    const last = ks[ks.length - 1];
    if (val === null || val === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(val));
  }
  const snap = (v) => ({ val: () => (v === undefined ? null : JSON.parse(JSON.stringify(v))), exists: () => v !== undefined && v !== null });
  function ref(p) {
    const path = parts(p).join('/');
    const r = {
      key: parts(p).slice(-1)[0] || null,
      get: async () => snap(read(path)),
      set: async (v) => write(path, v),
      update: async (obj) => { for (const [k, v] of Object.entries(obj)) write(path ? path + '/' + k : k, v); },
      push: (v) => { const c = ref(path + '/k' + String(++n).padStart(4, '0')); if (v !== undefined) c.set(v); return c; },
      orderByChild: (child) => ({ equalTo: (want) => ({ get: async () => {
        const all = read(path) || {}, out = {};
        for (const [k, x] of Object.entries(all)) if (x && x[child] === want) out[k] = x;
        return snap(Object.keys(out).length ? out : null);
      } }) })
    };
    return r;
  }
  return { ref, dump: () => root.v };
}
function fakeAuth(users) {
  // users: token -> { uid, email, email_verified, admin }
  const claims = {}, disabled = {}, revoked = {};
  return {
    claims, disabled, revoked,
    verifyIdToken: async (t) => { const u = users[t]; if (!u) throw new Error('bad token'); return Object.assign({}, u, claims[u.uid] || {}); },
    getUser: async (uid) => ({ uid, customClaims: claims[uid] || {} }),
    setCustomUserClaims: async (uid, c) => { claims[uid] = c; },
    updateUser: async (uid, d) => { disabled[uid] = !!d.disabled; },
    revokeRefreshTokens: async (uid) => { revoked[uid] = true; }
  };
}
module.exports = { fakeDb, fakeAuth };
