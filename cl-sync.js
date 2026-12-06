/* Progress in the database: accounts/{uid}/progress, written by the student's own app (database.rules.json checks
   the shape), plus the leaderboard entry. Uses the Realtime Database REST API with the Firebase ID token. */
'use strict';
(function () {
  const url = (path, tok) => CL.firebase.databaseURL + '/' + path + '.json?auth=' + encodeURIComponent(tok);
  const n = (v) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);

  /* Merge the database copy into this phone's copy: counters take the larger value, lists are joined. */
  CL.syncIn = function (remote) {
    if (!remote) return;
    const p = CL.state.progress;
    for (const k of ['xp', 'bestStreak', 'qs', 'correct', 'sessions']) p[k] = Math.max(n(p[k]), n(remote[k]));
    if ((remote.lastDay || '') > (p.lastDay || '')) { p.lastDay = remote.lastDay; p.streak = n(remote.streak); }
    for (const group of ['subj', 'diff']) {
      const r = remote[group] || {}; p[group] = p[group] || {};
      for (const k of Object.keys(r)) {
        const a = p[group][k] || { qs: 0, correct: 0 };
        p[group][k] = { qs: Math.max(n(a.qs), n(r[k].qs)), correct: Math.max(n(a.correct), n(r[k].correct)) };
      }
    }
    for (const g of ['days', 'dayXp']) { const r = remote[g] || {}; p[g] = p[g] || {}; for (const d of Object.keys(r)) p[g][d] = Math.max(n(p[g][d]), n(r[d])); }
    p.mistakes = Array.from(new Set([].concat(p.mistakes || [], remote.mistakes || []))).slice(-300);
    p.recent = (p.recent && p.recent.length >= (remote.recent || []).length) ? p.recent : (remote.recent || []);
  };

  let timer = null;
  CL.syncOut = function (now) {
    clearTimeout(timer);
    timer = setTimeout(push, now ? 0 : 1500);
  };
  async function push() {
    const u = CL.user && CL.user();
    if (!u || !navigator.onLine) return;
    try {
      const tok = await u.getIdToken();
      const p = CL.state.progress;
      // Keep the stored copy small: last 30 days, 300 mistakes, 300 seen ids, 20 recent sessions.
      const last30 = (o) => { const r = {}; Object.keys(o || {}).sort().slice(-30).forEach((d) => { r[d] = o[d]; }); return r; };
      const days = last30(p.days), dayXp = last30(p.dayXp);
      const body = { xp: n(p.xp), streak: n(p.streak), bestStreak: n(p.bestStreak), lastDay: p.lastDay || '', qs: n(p.qs), correct: n(p.correct),
        sessions: n(p.sessions), subj: p.subj, diff: p.diff, days, dayXp, mistakes: (p.mistakes || []).slice(-300), recent: (p.recent || []).slice(-20),
        updatedAt: { '.sv': 'timestamp' } };
      await fetch(url('accounts/' + u.uid + '/progress', tok), { method: 'PUT', body: JSON.stringify(body) });
      const prof = CL.state.profile;
      if (prof) await fetch(url('leaderboard/' + prof.std + '/' + u.uid, tok), { method: 'PUT', body: JSON.stringify({ name: prof.name.split(' ')[0].slice(0, 20), xp: n(p.xp), at: { '.sv': 'timestamp' } }) });
    } catch (e) { /* offline or rejected: next answer tries again */ }
  }
  window.addEventListener('online', () => CL.syncOut(true));

  /* Latest admin notice for this student's Std (shown on Home until closed). */
  CL.loadNotice = async function () {
    const u = CL.user && CL.user(), prof = CL.state.profile;
    if (!u || !prof || !navigator.onLine) return;
    try {
      const tok = await u.getIdToken();
      const r = await fetch(CL.firebase.databaseURL + '/notices.json?orderBy=%22at%22&limitToLast=5&auth=' + encodeURIComponent(tok));
      const all = Object.entries((await r.json()) || {}).map(([id, v]) => Object.assign({ id }, v))
        .filter((n) => n.std === 'all' || n.std === prof.std).sort((a, b) => b.at - a.at);
      const seen = CL.LS.get('cl_notice_seen', '');
      CL.state.notice = all[0] && all[0].id !== seen ? all[0] : null;
      if (CL.state.notice && CL.tab === 'home') CL.render();
    } catch (e) {}
  };
  CL.actions.closeNotice = function () { if (CL.state.notice) CL.LS.set('cl_notice_seen', CL.state.notice.id); CL.state.notice = null; CL.render(); };

  CL.loadLeaderboard = async function () {
    const u = CL.user && CL.user(), prof = CL.state.profile;
    if (!u || !prof) return [];
    const tok = await u.getIdToken();
    const r = await fetch(CL.firebase.databaseURL + '/leaderboard/' + prof.std + '.json?orderBy=%22xp%22&limitToLast=50&auth=' + encodeURIComponent(tok));
    const all = (await r.json()) || {};
    return Object.entries(all).map(([uid, v]) => ({ uid, name: v.name, xp: v.xp })).sort((a, b) => b.xp - a.xp);
  };
})();
