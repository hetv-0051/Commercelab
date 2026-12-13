'use strict';
/* Owner / admin tools. Admin = custom claim admin:true on the Firebase user, set by claimOwner (owner emails only)
   or by another admin. Every admin write is logged under adminLog. */
const { HttpError, cleanText, today } = require('./util');

function createAdmin({ db, auth, config, now }) {
  const owners = () => (config.ownerEmails || []).concat(String(process.env.OWNER_EMAILS || '').split(','))
    .map((e) => e.trim().toLowerCase()).filter(Boolean);
  const log = (admin, action, detail) => db.ref('adminLog').push({ by: admin.uid, action, detail: detail || '', at: now() });

  async function claimOwner(user) {
    if (!user.email || !user.email_verified) throw new HttpError(403, 'Verify your email first', 'verify_email');
    if (!owners().includes(user.email.toLowerCase())) throw new HttpError(403, 'This account is not an owner', 'not_owner');
    const u = await auth.getUser(user.uid);
    await auth.setCustomUserClaims(user.uid, Object.assign({}, u.customClaims || {}, { admin: true }));
    await db.ref('accounts/' + user.uid + '/role').set('admin');
    await log(user, 'claim-owner');
    return { admin: true, note: 'Sign out and in again (or refresh) to use admin tools' };
  }

  async function summary() {
    const all = (await db.ref('accounts').get()).val() || {};
    const out = { students: 0, std11: 0, std12: 0, en: 0, gu: 0, blocked: 0, activeToday: 0, newToday: 0 };
    const d = today(now());
    for (const a of Object.values(all)) {
      if (!a.profile) continue;                       // not set up yet (e.g. an admin-only record)
      const p = a.profile;
      out.students++;
      if (p.std === '11') out.std11++; else if (p.std === '12') out.std12++;
      if (p.medium === 'gu') out.gu++; else if (p.medium === 'en') out.en++;
      if (a.blocked) out.blocked++;
      if (a.progress && a.progress.lastDay === d) out.activeToday++;
      if (p.createdAt && today(p.createdAt) === d) out.newToday++;
    }
    return out;
  }

  async function users(q) {
    const term = cleanText(q, 60).toLowerCase();
    const all = (await db.ref('accounts').get()).val() || {};
    const rows = Object.entries(all).map(([uid, a]) => {
      const p = a.profile || {}, g = a.progress || {};
      return { uid, name: p.name || '', email: p.email || '', std: p.std || '', medium: p.medium || '', city: p.city || '',
        xp: g.xp || 0, qs: g.qs || 0, lastDay: g.lastDay || '', blocked: !!a.blocked, admin: a.role === 'admin', createdAt: p.createdAt || 0 };
    }).filter((r) => !term || r.name.toLowerCase().includes(term) || r.email.toLowerCase().includes(term) || r.uid === term);
    rows.sort((a, b) => b.createdAt - a.createdAt);
    return { total: rows.length, users: rows.slice(0, 100) };
  }

  async function setBlocked(admin, body) {
    const uid = cleanText(body && body.uid, 128), blocked = !!(body && body.blocked);
    if (!uid) throw new HttpError(400, 'uid missing');
    if (uid === admin.uid) throw new HttpError(400, 'You cannot block yourself');
    await auth.updateUser(uid, { disabled: blocked });
    if (blocked) await auth.revokeRefreshTokens(uid);
    await db.ref('accounts/' + uid + '/blocked').set(blocked ? true : null);
    await log(admin, blocked ? 'block' : 'unblock', uid);
    return { uid, blocked };
  }

  async function setAdmin(admin, body) {
    const uid = cleanText(body && body.uid, 128), on = !!(body && body.admin);
    if (!uid) throw new HttpError(400, 'uid missing');
    if (uid === admin.uid && !on) throw new HttpError(400, 'You cannot remove your own admin role');
    const u = await auth.getUser(uid);
    const claims = Object.assign({}, u.customClaims || {});
    if (on) claims.admin = true; else delete claims.admin;
    await auth.setCustomUserClaims(uid, claims);
    await db.ref('accounts/' + uid + '/role').set(on ? 'admin' : null);
    await log(admin, on ? 'make-admin' : 'remove-admin', uid);
    return { uid, admin: on };
  }

  async function notice(admin, body) {
    const text = cleanText(body && body.text, 300);
    if (text.length < 3) throw new HttpError(400, 'Write the notice');
    const std = ['11', '12'].includes(String(body.std)) ? String(body.std) : 'all';
    const ref = db.ref('notices').push();
    await ref.set({ text, std, at: now(), by: admin.uid });
    await log(admin, 'notice', text.slice(0, 60));
    return { id: ref.key };
  }

  async function logList() {
    const all = (await db.ref('adminLog').get()).val() || {};
    return { log: Object.values(all).sort((a, b) => b.at - a.at).slice(0, 100) };
  }

  return { claimOwner, summary, users, setBlocked, setAdmin, notice, logList };
}
module.exports = { createAdmin };
