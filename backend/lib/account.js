'use strict';
/* Student accounts. No approval step: a signed-in student sets up the profile and starts at once.
   Data: accounts/{uid}/profile (written here), accounts/{uid}/progress (written by the app, checked by the rules),
   accounts/{uid}/blocked and /role (server only). Old v35 records stay under users/{oldId} until claimed. */
const { HttpError, SUBJECTS, STD, MEDIUM, cleanText, num } = require('./util');

function createAccount({ db, now }) {
  async function setup(user, body) {
    const b = body || {};
    const name = cleanText(b.name, 60);
    const std = String(b.std || '');
    const medium = String(b.medium || '');
    if (name.length < 2) throw new HttpError(400, 'Enter your name', 'name');
    if (!STD.includes(std)) throw new HttpError(400, 'Choose Std 11 or Std 12', 'std');
    if (!MEDIUM.includes(medium)) throw new HttpError(400, 'Choose English or Gujarati medium', 'medium');
    const ref = db.ref('accounts/' + user.uid + '/profile');
    const old = (await ref.get()).val();
    const profile = {
      name, std, medium,
      city: cleanText(b.city, 40), school: cleanText(b.school, 80),
      email: user.email || '', createdAt: (old && old.createdAt) || now(), updatedAt: now()
    };
    await ref.set(profile);
    return { profile };
  }

  async function me(user) {
    const snap = (await db.ref('accounts/' + user.uid).get()).val() || {};
    return { profile: snap.profile || null, progress: snap.progress || null, blocked: !!snap.blocked, admin: !!user.admin, legacy: snap.legacy || null };
  }

  /* Bring a v35 account over: only with a verified email that matches the old record's email.
     Copies name, Std and stats (OCM -> bs, SPCC dropped), marks the old record as moved and deletes any password
     the old app stored there. */
  async function claimLegacy(user) {
    if (!user.email || !user.email_verified) throw new HttpError(403, 'Verify your email first', 'verify_email');
    const mine = (await db.ref('accounts/' + user.uid + '/legacy').get()).val();
    if (mine) return { moved: true, already: true };
    const email = user.email.toLowerCase();
    const hits = (await db.ref('users').orderByChild('email').equalTo(email).get()).val() || {};
    // v35 saved emails as typed; also try the address as the student typed it in Firebase sign-in.
    if (!Object.keys(hits).length && user.email !== email) Object.assign(hits, (await db.ref('users').orderByChild('email').equalTo(user.email).get()).val() || {});
    const entries = Object.entries(hits).filter(([, u]) => u && !u.migratedTo);
    if (!entries.length) return { moved: false };
    // Several old records with one email: take the one with the most XP.
    entries.sort((a, b) => (Number(b[1].xp) || 0) - (Number(a[1].xp) || 0));
    const [oldId, u] = entries[0];
    const subj = {};
    const ss = u.subjectStats || {};
    for (const [from, to] of [['ac', 'ac'], ['st', 'st'], ['ec', 'ec'], ['oc', 'bs']]) {
      if (ss[from]) subj[to] = { qs: num(ss[from].qs, 1e6), correct: num(ss[from].correct, 1e6) };
    }
    // Combine with anything already practised in the new app (never overwrite it): totals take the larger value.
    const cur = (await db.ref('accounts/' + user.uid + '/progress').get()).val() || {};
    const big = (a, b2, max) => Math.max(num(a, max), num(b2, max));
    const progress = Object.assign({}, cur, {
      xp: big(cur.xp, u.xp, 1e7), bestStreak: big(cur.bestStreak, u.bestStreak, 1e4), streak: num(cur.streak, 1e4),
      qs: big(cur.qs, u.qs, 1e6), correct: big(cur.correct, u.totalCorrect, 1e6), sessions: big(cur.sessions, u.totalSessions, 1e6),
      subj: Object.assign({}, cur.subj || {}), updatedAt: now()
    });
    for (const [k, v] of Object.entries(subj)) {
      const c = progress.subj[k] || {};
      const qs = big(c.qs, v.qs, 1e6);
      progress.subj[k] = { qs, correct: Math.min(big(c.correct, v.correct, 1e6), qs) };
    }
    progress.correct = Math.min(progress.correct, progress.qs);
    const updates = {};
    updates['accounts/' + user.uid + '/progress'] = progress;
    updates['accounts/' + user.uid + '/legacy'] = { from: oldId, at: now() };
    const prof = (await db.ref('accounts/' + user.uid + '/profile').get()).val();
    if (!prof) {
      updates['accounts/' + user.uid + '/profile'] = {
        name: cleanText(u.name, 60) || 'Student', std: STD.includes(String(u.std)) ? String(u.std) : '12', medium: 'en',
        city: cleanText(u.city, 40), school: cleanText(u.school, 80), email: user.email, createdAt: num(u.registeredAt, 1e13) || now(), updatedAt: now()
      };
    }
    updates['users/' + oldId + '/migratedTo'] = user.uid;
    updates['users/' + oldId + '/password'] = null;
    await db.ref().update(updates);
    return { moved: true, progress };
  }

  return { setup, me, claimLegacy };
}
module.exports = { createAccount, SUBJECTS };
