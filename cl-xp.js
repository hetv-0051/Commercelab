/* XP, levels, streak and daily goal. All on the phone, synced by cl-sync.js. */
'use strict';
(function () {
  const GOAL_XP = 100;                                     // daily XP goal
  const need = (lvl) => 50 * lvl * (lvl - 1);              // total XP for a level: L2 100, L3 300, L4 600 …
  CL.DAILY_XP = GOAL_XP;
  CL.levelOf = function (xp) { let l = 1; while (need(l + 1) <= xp) l++; return { level: l, from: need(l), to: need(l + 1) }; };
  const yesterday = () => CL.today(Date.now() - 864e5);

  /* Record one answer. Returns the XP earned. */
  CL.recordAnswer = function (q, ok) {
    const p = CL.state.progress, day = CL.today();
    if (p.lastDay !== day) { p.streak = p.lastDay === yesterday() ? p.streak + 1 : 1; p.lastDay = day; p.bestStreak = Math.max(p.bestStreak, p.streak); }
    p.qs++; if (ok) p.correct++;
    p.days[day] = (p.days[day] || 0) + 1;
    const s = p.subj[q.s] || (p.subj[q.s] = { qs: 0, correct: 0 }); s.qs++; if (ok) s.correct++;
    const d = p.diff[q.d] || (p.diff[q.d] = { qs: 0, correct: 0 }); d.qs++; if (ok) d.correct++;
    p.seen = (p.seen || []).filter((id) => id !== q.id).concat(q.id).slice(-1500);
    p.mistakes = (p.mistakes || []).filter((id) => id !== q.id);
    if (!ok) {
      p.mistakes.push(q.id);
      const w = CL.LS.get('cl_wrongday', {}), k = day + '|' + q.s;   // today's wrong answers per subject (phone only)
      for (const key of Object.keys(w)) if (key.slice(0, 10) !== day) delete w[key];
      w[k] = (w[k] || 0) + 1; CL.LS.set('cl_wrongday', w);
    }
    const xp = ok ? (CL.XP[q.d] || 5) : 0;
    p.xp += xp;
    p.dayXp = p.dayXp || {}; p.dayXp[day] = (p.dayXp[day] || 0) + xp;
    CL.save();
    return xp;
  };
  /* Monday-first week for the streak dots: true where the student practised. */
  CL.weekDots = function () {
    const out = [], now = new Date(Date.now() + 5.5 * 3600e3), dow = (now.getUTCDay() + 6) % 7;
    for (let i = 0; i < 7; i++) out.push(!!CL.state.progress.days[CL.today(Date.now() + (i - dow) * 864e5)]);
    return out;
  };
})();
