/* XP, levels, streak and daily goal. All on the phone, synced by cl-sync.js.
   Rules:
   - XP for a correct answer: easy 5, medium 10, hard 15, extreme 20 (CL.XP). No negative marking.
   - XP for a question is given once a day: answering the same question again the same day (e.g. "Again") still
     counts for accuracy, but gives no more XP. This keeps XP and the leaderboard fair.
   - Streak: days in a row (India date) with at least one answer. It is shown as 0 once a whole day is missed. */
'use strict';
(function () {
  const GOAL_XP = 100;                                     // daily XP goal
  const KEEP_DAYS = 90, KEEP_MISTAKES = 300, KEEP_SEEN = 1500;
  const need = (lvl) => 50 * lvl * (lvl - 1);              // total XP for a level: L2 100, L3 300, L4 600 …
  CL.DAILY_XP = GOAL_XP;
  CL.KEEP = { days: KEEP_DAYS, mistakes: KEEP_MISTAKES, seen: KEEP_SEEN };
  CL.levelOf = function (xp) {
    xp = Math.max(0, Math.floor(+xp || 0));
    // need(l) <= xp  ⇔  l <= (1 + sqrt(1 + 8·xp/50)) / 2
    let l = Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2));
    while (need(l + 1) <= xp) l++;
    while (l > 1 && need(l) > xp) l--;
    return { level: l, from: need(l), to: need(l + 1) };
  };

  /* Is option k (index in q.o) the right answer? An option with exactly the same text as the answer also counts. */
  CL.isRight = function (q, k) {
    if (!q || !Array.isArray(q.o) || !Number.isInteger(k) || k < 0 || k >= q.o.length) return false;
    return k === q.a || String(q.o[k]).trim() === String(q.o[q.a]).trim();
  };

  /* Streak to show today: the saved streak if the student practised today or yesterday, otherwise 0. */
  CL.streakNow = function () {
    const p = CL.state.progress, day = CL.today();
    return p.lastDay === day || p.lastDay === CL.dayAdd(day, -1) ? p.streak : 0;
  };

  const lastN = (o, n) => { const r = {}; Object.keys(o || {}).sort().slice(-n).forEach((d) => { r[d] = o[d]; }); return r; };
  CL.lastDays = lastN;

  /* Record one answer. Returns the XP earned. */
  CL.recordAnswer = function (q, ok) {
    const p = CL.state.progress, day = CL.today();
    if (p.lastDay !== day) {
      p.streak = p.lastDay === CL.dayAdd(day, -1) ? p.streak + 1 : 1;
      p.lastDay = day;
    }
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    p.qs++; if (ok) p.correct++;
    p.days[day] = (p.days[day] || 0) + 1;
    const s = p.subj[q.s] || (p.subj[q.s] = { qs: 0, correct: 0 }); s.qs++; if (ok) s.correct++;
    const d = p.diff[q.d] || (p.diff[q.d] = { qs: 0, correct: 0 }); d.qs++; if (ok) d.correct++;
    if (q.ch) {                                     // chapter accuracy: kept on this phone only (for weak chapters in Progress)
      const k = 'cl_chs_' + (CL.state.uid || ''), m = CL.LS.get(k, {}), key = q.s + '|' + q.ch;
      const c = m[key] || (m[key] = { qs: 0, correct: 0 }); c.qs++; if (ok) c.correct++;
      CL.LS.set(k, m);
    }
    p.seen = (p.seen || []).filter((id) => id !== q.id).concat(q.id).slice(-KEEP_SEEN);
    p.mistakes = (p.mistakes || []).filter((id) => id !== q.id);
    if (!ok) {
      p.mistakes = p.mistakes.concat(q.id).slice(-KEEP_MISTAKES);
      const w = CL.LS.get('cl_wrongday', {}), k = day + '|' + q.s;   // today's wrong answers per subject (phone only)
      for (const key of Object.keys(w)) if (key.slice(0, 10) !== day) delete w[key];
      w[k] = (w[k] || 0) + 1; CL.LS.set('cl_wrongday', w);
    }
    // XP once per question per day
    let xp = 0;
    if (ok) {
      const paid = CL.LS.get('cl_xpday', null);
      const ids = paid && paid.day === day ? paid.ids : [];
      if (!ids.includes(q.id)) { xp = CL.XP[q.d] || 5; CL.LS.set('cl_xpday', { day, ids: ids.concat(q.id) }); }
    }
    p.xp += xp;
    p.dayXp[day] = (p.dayXp[day] || 0) + xp;
    p.days = lastN(p.days, KEEP_DAYS); p.dayXp = lastN(p.dayXp, KEEP_DAYS);
    p.updatedAt = Date.now();
    CL.save();
    return xp;
  };
  /* Monday-first week for the streak dots: true where the student practised. */
  CL.weekDots = function () {
    const day = CL.today(), dow = (new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7, out = [];
    for (let i = 0; i < 7; i++) out.push(!!CL.state.progress.days[CL.dayAdd(day, i - dow)]);
    return out;
  };
})();
