/* Progress in the database: accounts/{uid}/progress, written by the student's own app (database.rules.json checks
   the shape), plus the leaderboard entry. Uses the Realtime Database REST API with the Firebase ID token. */
'use strict';
(function () {
  const url = (path, tok) => CL.firebase.databaseURL + '/' + path + '.json?auth=' + encodeURIComponent(tok);
  const n = (v) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);

  /* Merge the database copy into this phone's copy.
     - Totals (XP, questions, correct, sessions, per subject / level / day) can only grow, so the larger value wins.
     - Streak: the copy with the later practice day wins; on the same day, the longer streak.
     - Mistake book and recent sessions: from whichever copy changed last (so a mistake fixed on one phone stays fixed).
     - Seen questions: joined. */
  CL.syncIn = function (raw) {
    if (!raw) return false;
    const remote = CL.cleanProgress(raw), p = CL.state.progress;
    for (const k of ['xp', 'bestStreak', 'qs', 'correct', 'sessions']) p[k] = Math.max(n(p[k]), remote[k]);
    if (remote.lastDay > (p.lastDay || '')) { p.lastDay = remote.lastDay; p.streak = remote.streak; }
    else if (remote.lastDay === p.lastDay) p.streak = Math.max(n(p.streak), remote.streak);
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    for (const group of ['subj', 'diff']) {
      const r = remote[group]; p[group] = p[group] || {};
      for (const k of Object.keys(r)) {
        const a = p[group][k] || { qs: 0, correct: 0 };
        p[group][k] = { qs: Math.max(n(a.qs), r[k].qs), correct: Math.max(n(a.correct), r[k].correct) };
      }
    }
    for (const g of ['days', 'dayXp']) { const r = remote[g]; p[g] = p[g] || {}; for (const d of Object.keys(r)) p[g][d] = Math.max(n(p[g][d]), r[d]); p[g] = CL.lastDays(p[g], CL.KEEP.days); }
    if (remote.updatedAt > n(p.updatedAt)) { p.mistakes = remote.mistakes; p.recent = remote.recent; }
    p.seen = Array.from(new Set([].concat(remote.seen, p.seen || []))).slice(-CL.KEEP.seen);
    p.correct = Math.min(p.correct, p.qs);
    p.updatedAt = Math.max(n(p.updatedAt), remote.updatedAt);
    CL.save();
    return true;
  };

  /* The copy written to accounts/{uid}/progress (database.rules.json checks every field). */
  CL.progressBody = function () {
    const p = CL.state.progress;
    const pair = (o) => { const r = {}; for (const [k, v] of Object.entries(o || {})) { const qs = n(v.qs); r[k] = { qs, correct: Math.min(n(v.correct), qs) }; } return r; };
    return { xp: n(p.xp), streak: n(p.streak), bestStreak: n(p.bestStreak), lastDay: p.lastDay || '', qs: n(p.qs), correct: Math.min(n(p.correct), n(p.qs)),
      sessions: n(p.sessions), subj: pair(p.subj), diff: pair(p.diff), days: CL.lastDays(p.days, 30), dayXp: CL.lastDays(p.dayXp, 30),
      mistakes: (p.mistakes || []).slice(-CL.KEEP.mistakes), seen: (p.seen || []).slice(-CL.KEEP.seen),
      recent: (p.recent || []).slice(-20).map((r) => ({ at: n(r.at), kind: String(r.kind || '').slice(0, 20), label: String(r.label || '').slice(0, 40), n: n(r.n), right: n(r.right), xp: n(r.xp) })),
      updatedAt: n(p.updatedAt) || Date.now() };
  };

  /* Save to the database. Changes wait 1.5 s (several answers go in one save); unsaved changes are marked "dirty"
     on the phone and sent again when the app opens, comes back online, or is closed. */
  let timer = null, busy = null;
  CL.syncOut = function (now) {
    CL.LS.set('cl_dirty', true);
    clearTimeout(timer);
    timer = setTimeout(push, now ? 0 : 1500);
  };
  CL.syncFlush = function () { clearTimeout(timer); return CL.LS.get('cl_dirty', false) ? push() : Promise.resolve(true); };
  async function push() {
    if (busy) { await busy; }
    busy = (async () => {
      const u = CL.user && CL.user();
      if (!u || !navigator.onLine) return false;
      try {
        const tok = await u.getIdToken();
        const body = CL.progressBody();
        body.updatedAt = { '.sv': 'timestamp' };   // stamped by the database (a phone's clock may be wrong)
        const r = await fetch(url('accounts/' + u.uid + '/progress', tok), { method: 'PUT', body: JSON.stringify(body), keepalive: true });
        if (!r.ok) throw new Error('progress ' + r.status);
        const prof = CL.state.profile;
        if (prof) {
          const name = String(prof.name || '').trim().split(/\s+/)[0].slice(0, 20) || 'Student';
          const lb = await fetch(url('leaderboard/' + prof.std + '/' + u.uid, tok), { method: 'PUT', body: JSON.stringify({ name, xp: body.xp, at: { '.sv': 'timestamp' } }), keepalive: true });
          if (!lb.ok) throw new Error('leaderboard ' + lb.status);
        }
        CL.LS.set('cl_dirty', false);
        CL.state.syncError = null;
        return true;
      } catch (e) { CL.state.syncError = String(e.message || e); return false; }   // stays dirty: sent again later
    })();
    const ok = await busy; busy = null; return ok;
  }
  CL.syncPush = push;
  window.addEventListener('online', () => CL.syncFlush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') CL.syncFlush(); });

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
