/* Test stand-in for firebase-app-compat + firebase-auth-compat (used only by tools/dev_server.js --mock).
   Tokens look like "mock|uid|email|verified" and the mock API accepts them. */
(function () {
  const K = '__mock_user', users = JSON.parse(localStorage.getItem('__mock_users') || '{}');
  let cur = null, ls = [];
  const mk = (d) => ({ uid: d.uid, email: d.email, displayName: d.displayName || null, emailVerified: !!d.verified,
    async getIdToken() { return ['mock', this.uid, this.email, this.emailVerified ? 1 : 0].join('|'); },
    async getIdTokenResult() { return { claims: await (await fetch('/__claims/' + this.uid)).json() }; },
    async updateProfile(p) { this.displayName = p.displayName; save(this); }, async sendEmailVerification() {} });
  const save = (u) => localStorage.setItem(K, JSON.stringify({ uid: u.uid, email: u.email, displayName: u.displayName, verified: u.emailVerified }));
  try { const s = JSON.parse(localStorage.getItem(K)); if (s) cur = mk(s); } catch (e) {}
  const emit = () => ls.forEach((f) => f(cur));
  const uidOf = (e) => 'u_' + e.replace(/\W/g, '');
  const auth = {
    get currentUser() { return cur; },
    onAuthStateChanged(f) { ls.push(f); setTimeout(() => f(cur), 5); },
    async getRedirectResult() { return null; },
    async signInWithPopup() { const em = window.__mockGoogle || 'student@gmail.com'; cur = mk({ uid: 'g_' + em.replace(/\W/g, ''), email: em, displayName: 'Google Student', verified: true }); save(cur); emit(); },
    async signInWithRedirect() { return this.signInWithPopup(); },
    async createUserWithEmailAndPassword(e, p) {
      if (users[e]) throw { code: 'auth/email-already-in-use' }; if (p.length < 6) throw { code: 'auth/weak-password' };
      users[e] = p; localStorage.setItem('__mock_users', JSON.stringify(users));
      cur = mk({ uid: uidOf(e), email: e }); save(cur); setTimeout(emit, 5); return { user: cur };
    },
    async signInWithEmailAndPassword(e, p) { if (users[e] !== p) throw { code: 'auth/invalid-credential' }; cur = mk({ uid: uidOf(e), email: e, verified: true }); save(cur); emit(); },
    async sendPasswordResetEmail() {},
    async signOut() { cur = null; localStorage.removeItem(K); emit(); }
  };
  const authFn = () => auth;
  authFn.GoogleAuthProvider = function () { this.setCustomParameters = () => {}; };
  window.firebase = { initializeApp() {}, auth: authFn };
})();
