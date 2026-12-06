/* Sign-in with Firebase Auth (Google or email + password), then the CommerceLab server.
   No approval step: after sign-in a new student sets up Std + medium once and starts. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  let fbAuth = null;

  CL.authReady = function () {
    if (fbAuth) return fbAuth;
    firebase.initializeApp(CL.firebase);
    fbAuth = firebase.auth();
    return fbAuth;
  };
  CL.user = () => (fbAuth ? fbAuth.currentUser : null);
  CL.token = async (force) => { const u = CL.user(); return u ? u.getIdToken(!!force) : null; };

  /* Call the CommerceLab API. */
  CL.call = async function (method, path, body) {
    const tok = await CL.token();
    const r = await fetch(CL.api + path, {
      method, headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error(data.error || 'Request failed'); err.status = r.status; err.code = data.code; throw err; }
    return data;
  };

  const MSG = {
    'auth/invalid-credential': 'Wrong email or password', 'auth/wrong-password': 'Wrong email or password', 'auth/user-not-found': 'No account with this email',
    'auth/email-already-in-use': 'This email already has an account. Sign in instead.', 'auth/weak-password': 'Use at least 6 characters for the password',
    'auth/invalid-email': 'Check the email address', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.',
    'auth/network-request-failed': 'No internet connection', 'auth/popup-closed-by-user': 'Sign-in was closed'
  };
  const authError = (e) => { const m = MSG[e && e.code]; CL.toast(m || 'Sign-in failed. Try again.', 'error'); };

  /* Auth screen pages: welcome | signin | signup | forgot */
  CL.authPage = function (page) {
    document.querySelectorAll('[data-auth-page]').forEach((el) => { el.hidden = el.getAttribute('data-auth-page') !== page; });
  };

  CL.actions.google = async function () {
    const a = CL.authReady();
    const p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { await a.signInWithPopup(p); } catch (e) {
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return a.signInWithRedirect(p);
      if (e && e.code !== 'auth/cancelled-popup-request') authError(e);
    }
  };
  CL.actions.authPage = (el) => CL.authPage(el.getAttribute('data-arg'));
  CL.actions.signIn = async function () {
    const email = $('si-email').value.trim(), pass = $('si-pass').value;
    if (!email || !pass) return CL.toast('Enter email and password', 'error');
    CL.busy(true);
    try { await CL.authReady().signInWithEmailAndPassword(email, pass); } catch (e) { authError(e); } finally { CL.busy(false); }
  };
  CL.actions.signUp = async function () {
    const name = $('su-name').value.trim(), email = $('su-email').value.trim(), pass = $('su-pass').value;
    if (name.length < 2) return CL.toast('Enter your name', 'error');
    if (!email || pass.length < 6) return CL.toast('Enter email and a password of 6+ characters', 'error');
    CL.busy(true);
    try {
      const r = await CL.authReady().createUserWithEmailAndPassword(email, pass);
      try { await r.user.updateProfile({ displayName: name }); } catch (e) {}
      try { await r.user.sendEmailVerification(); } catch (e) {}
      CL.state.signupName = name;
    } catch (e) { authError(e); } finally { CL.busy(false); }
  };
  CL.actions.forgot = async function () {
    const email = $('fp-email').value.trim();
    if (!email) return CL.toast('Enter your email', 'error');
    try { await CL.authReady().sendPasswordResetEmail(email); CL.toast(CL.t('resetSent'), 'success'); CL.authPage('signin'); } catch (e) { authError(e); }
  };
  CL.actions.signOut = async function () {
    try { await CL.syncFlush(); } catch (e) {}                 // save anything not yet saved
    try { await CL.authReady().signOut(); } catch (e) {}
    CL.resetUser();
    location.reload();
  };

  /* After Firebase says who is signed in: server account, old v35 progress, then onboarding or the app. */
  async function onUser(u) {
    if (!u) { CL.showScreen('auth-screen'); CL.authPage('welcome'); return; }
    // Another student signed in on this phone: start clean (the previous student's data stays in the database).
    const last = CL.LS.get('cl_uid', null);
    if (last && last !== u.uid) CL.resetUser();
    CL.LS.set('cl_uid', u.uid);
    CL.state.uid = u.uid;
    // A returning student opens the app at once from the saved copy; the server answer refreshes it.
    if (CL.state.profile) CL.enterApp();
    let me = null;
    try { me = await CL.call('GET', '/account/me'); } catch (e) {
      if (e.code === 'blocked') { CL.toast(CL.t('blocked'), 'error'); return CL.actions.signOut(); }
      if (!CL.state.profile) CL.toast(navigator.onLine ? 'Could not reach CommerceLab. Try again.' : CL.t('offline'), 'error');
      return;
    }
    CL.state.admin = !!me.admin;
    if (!me.legacy && u.emailVerified) {
      try { const m = await CL.call('POST', '/account/claim-legacy'); if (m.moved && !m.already) { CL.toast(CL.t('moved'), 'success'); me = await CL.call('GET', '/account/me'); } } catch (e) {}
    }
    if (me.profile) {
      CL.state.profile = { name: me.profile.name, std: me.profile.std, medium: me.profile.medium, city: me.profile.city || '' };
      CL.syncIn(me.progress);
      CL.save();
      CL.syncOut();                                      // send anything this phone had that the database did not
      CL.enterApp();
    } else {
      CL.showOnboarding(u);
    }
  }

  CL.startAuth = function () {
    const a = CL.authReady();
    a.getRedirectResult().catch(authError);
    a.onAuthStateChanged(onUser);
  };

  /* Onboarding: Std, medium, name — once. */
  CL.showOnboarding = function (u) {
    const pre = CL.state.pendingProfile || {};
    CL.state.setup = { std: pre.std || '', medium: pre.medium || CL.state.ui.lang || 'en' };
    $('ob-name').value = pre.name || CL.state.signupName || (u && u.displayName) || '';
    $('ob-city').value = pre.city || '';
    CL.renderOnboarding();
    CL.showScreen('onboarding');
  };
  CL.renderOnboarding = function () {
    const s = CL.state.setup;
    document.querySelectorAll('[data-act="obStd"]').forEach((b) => b.classList.toggle('sel', b.getAttribute('data-arg') === s.std));
    document.querySelectorAll('[data-act="obMedium"]').forEach((b) => b.classList.toggle('sel', b.getAttribute('data-arg') === s.medium));
  };
  CL.actions.obStd = (el) => { CL.state.setup.std = el.getAttribute('data-arg'); CL.renderOnboarding(); };
  CL.actions.obMedium = (el) => {
    CL.state.setup.medium = el.getAttribute('data-arg');
    CL.state.ui.lang = CL.state.setup.medium; CL.save(); CL.applyText(); CL.renderOnboarding();
  };
  CL.actions.obSave = async function () {
    const s = CL.state.setup, name = $('ob-name').value.trim();
    if (name.length < 2) return CL.toast('Enter your name', 'error');
    if (!s.std) return CL.toast(CL.t('pickStd'), 'error');
    CL.busy(true);
    try {
      const r = await CL.call('POST', '/account/setup', { name, std: s.std, medium: s.medium, city: $('ob-city').value.trim() });
      CL.state.profile = { name: r.profile.name, std: r.profile.std, medium: r.profile.medium, city: r.profile.city };
      CL.state.ui.lang = r.profile.medium; delete CL.state.pendingProfile;
      CL.save(); CL.syncOut(true); CL.enterApp();
    } catch (e) { CL.toast(e.message || 'Could not save. Try again.', 'error'); } finally { CL.busy(false); }
  };
})();
