/* Local storage and app state. Keys start with "cl_". Progress is also kept in the database (cl-sync.js).
   The first time, progress saved by the old v35 app on this phone (key "commercelab_v2") is brought over. */
'use strict';
CL.LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
CL.today = function (t) { return new Date((t || Date.now()) + 5.5 * 3600e3).toISOString().slice(0, 10); };   // India date
CL.emptyProgress = function () {
  return { xp: 0, streak: 0, bestStreak: 0, lastDay: '', qs: 0, correct: 0, sessions: 0, subj: {}, diff: {}, days: {}, dayXp: {}, mistakes: [], seen: [], recent: [], updatedAt: 0 };
};
CL.state = {
  profile: CL.LS.get('cl_profile', null),              // {name, std, medium, city}
  progress: Object.assign(CL.emptyProgress(), CL.LS.get('cl_progress', {})),
  ui: Object.assign({ lang: 'en', dark: true, theme: 'graphite' }, CL.LS.get('cl_ui', {}))
};
CL.save = function () {
  CL.LS.set('cl_profile', CL.state.profile);
  CL.LS.set('cl_progress', CL.state.progress);
  CL.LS.set('cl_ui', CL.state.ui);
};
/* Bring over progress the v35 app saved on this phone. Runs once; v35's key is left in place (not deleted). */
CL.importV35Local = function () {
  if (CL.LS.get('cl_v35_imported', false)) return false;
  const old = CL.LS.get('commercelab_v2', null);
  CL.LS.set('cl_v35_imported', true);
  if (!old || typeof old !== 'object') return false;
  const p = CL.state.progress, n = (v) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);
  p.xp = Math.max(p.xp, n(old.xp)); p.streak = Math.max(p.streak, n(old.streak)); p.bestStreak = Math.max(p.bestStreak, n(old.bestStreak));
  p.qs = Math.max(p.qs, n(old.qs)); p.correct = Math.max(p.correct, n(old.totalCorrect)); p.sessions = Math.max(p.sessions, n(old.totalSessions));
  const ss = old.subjectStats || {};
  for (const [from, to] of [['ac', 'ac'], ['st', 'st'], ['ec', 'ec'], ['oc', 'bs']]) {
    if (!ss[from]) continue;
    const cur = p.subj[to] || { qs: 0, correct: 0 };
    p.subj[to] = { qs: Math.max(cur.qs, n(ss[from].qs)), correct: Math.max(cur.correct, n(ss[from].correct)) };
  }
  if (!CL.state.profile && old.name) {
    CL.state.pendingProfile = { name: String(old.name).slice(0, 60), std: old.class === '11' ? '11' : '12', medium: old.medium === 'gu' ? 'gu' : 'en', city: String(old.city || '').slice(0, 40) };
  }
  CL.save();
  return true;
};
