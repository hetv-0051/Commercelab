/* Tab pages: Home, Practice, Syllabus, Notes, Progress, Profile. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const t = (k, v) => CL.t(k, v), esc = (s) => CL.esc(s);
  const ic = (n, cls) => '<svg class="' + (cls || 'i') + '" aria-hidden="true"><use href="/img/icons.svg#' + n + '"/></svg>';
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const fmt = (n) => Number(n).toLocaleString('en-IN');
  const medName = (m) => (m === 'gu' ? t('gujarati') : t('english'));
  const row = (icon, title, sub, act, arg, right) => '<button class="card row" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '><span class="row-i">' + ic(icon) + '</span>' +
    '<span class="row-m"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span>' + (right || ic('chev', 'i chev')) + '</button>';

  function guNotice() {
    if (CL.bankHas(CL.bankMedium())) return '';
    return '<div class="card notice"><div>' + esc(t('guEmpty')) + '</div><button class="btn sm" data-act="useEn">' + esc(t('switchEn')) + '</button></div>';
  }
  function levelCard() {
    const p = CL.state.progress, lv = CL.levelOf(p.xp), todayXp = (p.dayXp || {})[CL.today()] || 0;
    return '<div class="card"><div class="lvl-card"><div class="lvl-badge">' + lv.level + '</div><div class="lvl-m"><b>' + esc(t('level')) + ' ' + lv.level + '</b>' +
      '<small>' + fmt(p.xp) + ' XP · ' + esc(t('xpToLevel', { n: fmt(lv.to - p.xp), l: lv.level + 1 })) + '</small></div>' +
      '<div class="lvl-r"><b class="num">' + Math.min(todayXp, CL.DAILY_XP) + '</b><small>/' + CL.DAILY_XP + '<br>' + esc(t('today')) + '</small></div></div>' +
      '<div class="bar" style="margin-top:12px"><i style="width:' + pct(Math.min(todayXp, CL.DAILY_XP), CL.DAILY_XP) + '%"></i></div>' +
      '<div class="lvl-foot"><span>' + esc(t('dailyGoalXp')) + ' ' + pct(Math.min(todayXp, CL.DAILY_XP), CL.DAILY_XP) + '%</span><span>' + esc(t('xpNote')) + '</span></div></div>';
  }

  /* ── HOME ── */
  CL.renderHome = function () {
    const p = CL.state.progress, prof = CL.state.profile || {};
    const has = CL.bankHas(CL.bankMedium()), set = has ? CL.todaySet() : null, todayQs = p.days[CL.today()] || 0;
    const dots = CL.weekDots(), letters = CL.lang() === 'gu' ? ['સો', 'મં', 'બુ', 'ગુ', 'શુ', 'શ', 'ર'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    const todayIdx = (new Date(Date.now() + 5.5 * 3600e3).getUTCDay() + 6) % 7;
    const date = new Date().toLocaleDateString(CL.lang() === 'gu' ? 'gu-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
    const std12 = prof.std === '12', nt = CL.state.notice;
    const counts = CL.SUBJECTS.map((s) => esc(CL.subjName(s.id)) + ' ' + fmt(CL.pool({ s: s.id }).length)).join(' · ');
    const pyq = CL.pool().filter((q) => q.pyq).length;
    let hero = '';
    if (set) {
      const done = Math.min(set.done || 0, set.ids.length), all = done >= set.ids.length;
      hero = '<button class="card hero" data-act="today10"><div class="hero-ring" style="--p:' + pct(done, set.ids.length) + '"><span class="num">' + done + '/' + set.ids.length + '</span></div>' +
        '<div class="hero-m"><div class="hero-k">' + esc(t('today10')) + ' · ' + esc(date) + '</div><div class="hero-t">' + esc(all ? t('today10Done') : done ? t('today10Cont') : t('today10Start')) + '</div>' +
        '<div class="hero-s">' + esc(t('today10Note')) + '</div></div>' + ic('chev') + '</button>';
    }
    $('tab-home').innerHTML =
      (nt ? '<div class="card notice-msg">' + ic('megaphone') + '<span>' + esc(nt.text) + '</span><button class="x" data-act="closeNotice" aria-label="Close">' + ic('close') + '</button></div>' : '') +
      guNotice() + hero +
      '<div class="card"><div class="board"><span class="board-i">' + ic('cap') + '</span><span><b>' + esc(t('yourBoard', { std: prof.std })) + '</b><small>' + esc(t('yourBoardSub', { medium: medName(prof.medium) })) + '</small></span></div>' +
        (has ? '<div class="counts">' + fmt(CL.pool().length) + ' ' + esc(t('practiceQs')) + ' · ' + counts + (pyq ? ' · ' + fmt(pyq) + ' ' + esc(t('fromPapers')) : '') + '</div>' : '') + '</div>' +
      levelCard() +
      '<div class="card streak-card' + (CL.streakNow() ? ' hot' : '') + '"><span class="sk-bg" aria-hidden="true"><svg class="sk-w w1" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 30Q50 5 100 30T200 30T300 30T400 30V60H0Z"/></svg><svg class="sk-w w2" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 30Q50 5 100 30T200 30T300 30T400 30V60H0Z"/></svg><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><div class="streak-k">' + ic('flame') + esc(t('dailyStreak')) + '</div><div class="streak-n num">' + CL.streakNow() + '<small>' + esc(t('days')) + '</small></div>' +
        '<div class="muted">' + esc(t('bestDays', { n: p.bestStreak })) + '</div>' +
        '<div class="dots">' + dots.map((d, i) => '<span class="dot' + (d ? ' on' : '') + (i === todayIdx ? ' today' : '') + '"><i>' + (d ? ic('check') : '') + '</i>' + letters[i] + '</span>').join('') + '</div>' +
        '<div class="goal"><span>' + esc(t('goal')) + '</span><b class="num">' + esc(t('goalQs', { a: Math.min(todayQs, CL.DAILY_GOAL), b: CL.DAILY_GOAL })) + '</b></div><div class="bar"><i style="width:' + pct(Math.min(todayQs, CL.DAILY_GOAL), CL.DAILY_GOAL) + '%"></i></div></div>' +
      '<div class="card stat-row"><div><b>' + fmt(p.qs) + '</b><span>' + esc(t('attempted')) + '</span></div><div><b>' + pct(p.correct, p.qs) + '%</b><span>' + esc(t('accuracy')) + '</span></div><div><b>' + CL.streakNow() + '</b><span>' + esc(t('streakShort')) + '</span></div></div>' +
      '<div class="card row"><span class="row-i">' + ic('calendar') + '</span><span class="row-m"><b>' + esc(std12 ? t('boardExam') : t('annualExam')) + '</b><small>' + esc(std12 ? t('boardDate') : t('annualSub2')) + '</small></span></div>' +
      '<div class="sec-h">' + esc(t('subjects')) + '</div>' + CL.SUBJECTS.map((s) => {
        const st = p.subj[s.id] || { qs: 0, correct: 0 };
        const k = CL.pool({ s: s.id }).length;
        return row(s.id, CL.subjName(s.id), k ? fmt(k) + ' ' + t('questions') + (st.qs ? ' · ' + t('accuracy') + ' ' + pct(st.correct, st.qs) + '%' : '') : t('comingSoon'), 'openSubject', s.id);
      }).join('') +
      '<div class="sec-h">' + esc(t('quickTools')) + '</div>' +
      row('mistake', t('mistakes'), t('mistakesSub') + ' · ' + (p.mistakes || []).length, 'mistakes') +
      row('chat', t('doubt'), t('underDev'), 'underDev', '', '<span class="tag">' + esc(t('soonShort')) + '</span>');
  };

  /* ── PRACTICE ── */
  CL.practiceSubj = CL.LS.get('cl_psubj', 'ac');
  CL.renderPractice = function () {
    if (CL.state.tb) return CL.renderTbChapters(CL.state.tb);
    const p = CL.state.progress, s = CL.practiceSubj;
    $('tab-practice').innerHTML = guNotice() + '<div class="page-h">' + esc(t('practice')) + '</div><div class="page-sub">' + esc(t('practiceSub')) + '</div>' +
      row('target', t('today10'), t('today10Note'), 'today10') +
      row('mistake', t('mistakes'), (p.mistakes || []).length ? t('mistakesSub') + ' · ' + p.mistakes.length : t('noMistakes'), 'mistakes') +
      row('test', t('takeTest'), t('takeTestSub'), 'testSheet') + CL.tbSection() +
      '<div class="sec-h">' + esc(t('subjects')) + '</div><div class="seg">' + CL.SUBJECTS.map((x) => '<button class="' + (x.id === s ? 'on' : '') + '" data-act="pSubj" data-arg="' + x.id + '">' + esc(x.id === 'bs' ? 'OCM (BS)' : CL.subjName(x.id).split(' ')[0]) + '</button>').join('') + '</div>' +
      pChapters(s) +
      (CL.pool({ s }).length ? '<div class="sec-h">' + esc(t('byLevelH')) + ' · ' + esc(CL.subjName(s)) + '</div>' + CL.DIFF.map((d) => {
        const pool = CL.pool({ s, d }), n = pool.length, py = pool.filter((q) => q.pyq).length;
        return '<div class="card ch-card"><div class="ch-m"><b><span class="lv-dot lv-' + d + '"></span>' + esc(t(d)) + '</b><small>' + (n ? fmt(n) + ' ' + esc(t('questions')) : esc(t('mixedLv'))) + (py ? ' · <em>' + py + ' ' + esc(t('fromPapers')) + '</em>' : '') + '</small></div>' +
          '<div class="ch-btns"><button class="btn sm ghost" data-act="practiseLevel" data-arg="' + d + '">' + esc(t('practise')) + '</button><button class="btn sm" data-act="testLevel" data-arg="' + d + '">' + esc(t('test')) + '</button></div></div>';
      }).join('') : '');
  };
  /* Chapters of the chosen subject with their question counts; tap one to practise it. */
  function pChapters(s) {
    const n = CL.notesFor(s), all = CL.pool({ s });
    if (!all.length) return '<div class="card soon">' + ic('syllabus') + '<div>' + esc(t('subjNone', { s: CL.subjName(s) })) + '</div></div>';
    if (!n || !n.chapters.length) return '';
    return '<div class="sec-h">' + esc(t('chapters')) + ' · ' + esc(CL.subjName(s)) + '</div><div class="card list">' + n.chapters.map((c) => {
      const k = all.filter((q) => q.ch === c.n).length;
      return '<button class="row" data-act="chGo" data-arg="' + s + '|' + c.n + '"' + (k ? '' : ' disabled') + '><span class="ch-no num">' + c.n + '</span><span class="row-m"><b>' + esc(c.t) + '</b><small>' + (k ? fmt(k) + ' ' + esc(t('questions')) : esc(t('comingSoon'))) + '</small></span>' + ic('chev', 'i chev') + '</button>';
    }).join('') + '</div>';
  }
  CL.actions.chGo = (el) => {
    const [s, ch] = el.getAttribute('data-arg').split('|'), pool = CL.pool({ s }).filter((q) => q.ch === +ch);
    if (!pool.length) return CL.toast(t('noQuestions'));
    CL.startQuiz(newFirst(pool).slice(0, 15), 'subject', CL.subjName(s) + ' · ' + t('chN', { n: ch }));
  };
  CL.actions.pSubj = (el) => { CL.practiceSubj = el.getAttribute('data-arg'); CL.LS.set('cl_psubj', CL.practiceSubj); CL.render(); };
  CL.actions.openSubject = (el) => { CL.practiceSubj = el.getAttribute('data-arg'); CL.LS.set('cl_psubj', CL.practiceSubj); CL.tab = 'practice'; CL.LS.set('cl_tab', 'practice'); CL.render(); window.scrollTo(0, 0); };
  const newFirst = (pool) => { const seen = new Set(CL.state.progress.seen || []), a = CL.shuffle(pool); return a.filter((q) => !seen.has(q.id)).concat(a.filter((q) => seen.has(q.id))); };
  const lvPool = (s, d) => { const a = CL.pool({ s, d }); return a.length ? a : CL.pool({ s }); };
  CL.actions.practiseLevel = (el) => { const d = el.getAttribute('data-arg'), s = CL.practiceSubj; CL.startQuiz(newFirst(lvPool(s, d)).slice(0, 10), 'subject', CL.subjName(s) + ' · ' + t(d)); };
  CL.actions.testLevel = (el) => { const d = el.getAttribute('data-arg'), s = CL.practiceSubj; CL.startQuiz(newFirst(lvPool(s, d)).slice(0, 15), 'test', CL.subjName(s) + ' · ' + t(d), { test: true, secs: 15 * 60 }); };
  CL.actions.testSheet = function () {
    const s = CL.practiceSubj;
    $('sheet-body').innerHTML = '<div class="sheet-t">' + ic('test') + esc(t('takeTest')) + '</div><p class="muted">' + esc(t('takeTestSub')) + '</p>' +
      row(s, t('sectional') + ' · ' + CL.subjName(s), t('sectionalSub', { n: 25, m: 25 }), 'startTest', 'subject') +
      row('practice', t('mixed'), t('mixedSub', { n: 20, m: 20 }), 'startTest', 'mixed') +
      '<button class="btn wide ghost" data-act="closeSheet">' + esc(t('back')) + '</button>';
    CL.showOverlay('sheet');
  };
  CL.actions.startTest = function (el) {
    CL.hideOverlay('sheet');
    if (el.getAttribute('data-arg') === 'mixed') {
      const per = CL.SUBJECTS.map((s) => newFirst(CL.pool({ s: s.id })).slice(0, 5));
      return CL.startQuiz(CL.shuffle([].concat(...per)), 'test', t('mixed'), { test: true, secs: 20 * 60 });
    }
    const s = CL.practiceSubj;
    CL.startQuiz(newFirst(CL.pool({ s })).slice(0, 25), 'test', t('sectional') + ' · ' + CL.subjName(s), { test: true, secs: 25 * 60 });
  };
  CL.actions.closeSheet = () => CL.hideOverlay('sheet');
  CL.actions.today10 = function () {
    const set = CL.todaySet();
    if (!set) return CL.toast(CL.bankHas(CL.bankMedium()) ? '…' : t('guEmpty'));
    CL.startQuiz(CL.todayLeft(), 'today', t('today10'));
  };
  CL.actions.mistakes = function () {
    const ids = (CL.state.progress.mistakes || []).slice(-20);
    if (!ids.length) return CL.toast(t('noMistakes'));
    CL.startQuiz(CL.shuffle(CL.pool({ ids })), 'mistakes', t('mistakes'));
  };
  CL.actions.underDev = () => CL.toast(t('doubt') + ': ' + t('underDev'));
  CL.actions.useEn = function () { CL.state.profile.medium = 'en'; CL.save(); CL.call('POST', '/account/setup', CL.state.profile).catch(() => {}); CL.ensureBank().then(CL.render); };

  /* ── SYLLABUS ── */
  CL.renderSyllabus = function () {
    const prof = CL.state.profile || {};
    $('tab-syllabus').innerHTML = '<div class="sec-h" style="margin-top:4px">' + esc(t('syllabusH', { std: prof.std })) + '</div>' +
      CL.SUBJECTS.map((s) => { const ch = CL.syllabusChapters(s.id); return '<details class="card syl-subj"><summary class="subj-card"><span class="row-i">' + ic(s.id) + '</span><span class="row-m"><b>' + esc(CL.subjName(s.id)) + '</b><small>' + esc(ch ? t('tbSub', { n: CL.pool({ s: s.id }).filter((q) => q.src === 'textbook').length, c: CL.notesFor(s.id).chapters.length }) : t('chWeight')) + '</small></span><span class="pill-n">' + fmt(CL.pool({ s: s.id }).length) + ' Q</span>' + ic('chev', 'i chev') + '</summary><div class="syl">' + ch + '</div></details>'; }).join('') +
      (CL.SUBJECTS.every((s) => CL.notesFor(s.id)) ? '' : '<div class="card soon">' + ic('syllabus') + '<div>' + esc(t('syllabusSoon')) + '</div></div>');
  };

  /* Notes: see cl-notes.js */

  /* ── PROGRESS ── */
  const pctOf = (st) => (st && st.qs ? Math.round(st.correct / st.qs * 100) : 0);
  /* Insights: short sentences from the student's own numbers. */
  function insights() {
    const p = CL.state.progress, out = [];
    if (p.qs < 10) return '<div class="sec-h">' + esc(t('insights')) + '</div><div class="card muted">' + esc(t('insNeed')) + '</div>';
    const done = CL.SUBJECTS.filter((s) => (p.subj[s.id] || {}).qs >= 5).sort((a, b) => pctOf(p.subj[b.id]) - pctOf(p.subj[a.id]));
    if (done.length) out.push(['ok', t('insBest', { s: CL.subjName(done[0].id), p: pctOf(p.subj[done[0].id]) })]);
    if (done.length > 1) out.push(['warn', t('insWeak', { s: CL.subjName(done[done.length - 1].id), p: pctOf(p.subj[done[done.length - 1].id]) })]);
    const untouched = CL.SUBJECTS.filter((s) => !(p.subj[s.id] || {}).qs);
    if (untouched.length) out.push(['info', t('insNone', { s: untouched.map((s) => CL.subjName(s.id)).join(', ') })]);
    const r = (p.recent || []).filter((x) => x.n), acc = (l) => l.reduce((a, x) => a + x.right, 0) / Math.max(1, l.reduce((a, x) => a + x.n, 0)) * 100;
    if (r.length >= 6) { const a = Math.round(acc(r.slice(-3))), b = Math.round(acc(r.slice(-6, -3))); out.push(a >= b ? ['ok', t('insUp', { a, b })] : ['warn', t('insDown', { a, b })]); }
    const week = Object.entries(p.days || {}).filter(([d]) => d > CL.dayAdd(CL.today(), -7)).reduce((a, [, v]) => a + v, 0);
    out.push(['info', t('insWeek', { n: week })]);
    return '<div class="sec-h">' + esc(t('insights')) + '</div><div class="card ins">' + out.map(([k, x]) => '<div class="ins-r ' + k + '"><i></i><span>' + esc(x) + '</span></div>').join('') + '</div>';
  }
  /* Last 30 days: one square per day, darker = more questions. */
  function activity() {
    const p = CL.state.progress, today = CL.today(), cells = [];
    let active = 0;
    for (let i = 29; i >= 0; i--) {
      const d = CL.dayAdd(today, -i), v = (p.days || {})[d] || 0; if (v) active++;
      cells.push('<i class="l' + (v === 0 ? 0 : v < 10 ? 1 : v < 20 ? 2 : v < 40 ? 3 : 4) + (i === 0 ? ' today' : '') + '" title="' + d + ': ' + v + '"></i>');
    }
    return '<div class="sec-h">' + esc(t('activity')) + '</div><div class="card"><div class="heat">' + cells.join('') + '</div>' +
      '<div class="heat-f"><span>' + esc(t('activeDays', { n: active })) + '</span><span>' + esc(t('bestStreakN', { n: p.bestStreak || 0 })) + '</span></div></div>';
  }
  /* Accuracy of the last practice sessions as a small line chart. */
  function trend() {
    const r = (CL.state.progress.recent || []).filter((x) => x.n).slice(-12);
    if (r.length < 3) return '<div class="sec-h">' + esc(t('trend')) + '</div><div class="card muted">' + esc(t('trendNeed')) + '</div>';
    const W = 300, H = 110, L = 26, B = 16, T = 8, R = 8, cw = W - L - R, chh = H - B - T;
    const pts = r.map((x, i) => [L + i / (r.length - 1) * cw, T + (1 - x.right / x.n) * chh]);
    const line = pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
    const grid = [0, 50, 100].map((v) => { const y = T + (1 - v / 100) * chh; return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 4) + '" y="' + (y + 3) + '">' + v + '</text>'; }).join('');
    const last = Math.round(r[r.length - 1].right / r[r.length - 1].n * 100);
    return '<div class="sec-h">' + esc(t('trend')) + '</div><div class="card"><svg class="trend" viewBox="0 0 ' + W + ' ' + H + '">' + grid +
      '<polygon class="ar" points="' + L + ',' + (T + chh) + ' ' + line + ' ' + (W - R) + ',' + (T + chh) + '"/><polyline points="' + line + '"/>' +
      pts.map((q) => '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3"/>').join('') + '</svg>' +
      '<div class="heat-f"><span>' + esc(t('lastN', { n: r.length })) + '</span><span>' + esc(t('lastAcc', { p: last })) + '</span></div></div>';
  }
  /* Weak chapters: below 60% after at least 5 answers in that chapter. Tap to practise that chapter. */
  function weakCh() {
    const m = CL.LS.get('cl_chs_' + (CL.state.uid || ''), {}), rows = [];
    for (const [k, st] of Object.entries(m)) {
      const [s, ch] = k.split('|'), n = CL.notesFor(s); if (!n || st.qs < 5 || pctOf(st) >= 60) continue;
      const c = n.chapters.find((x) => x.n === +ch); if (!c) continue;
      rows.push({ s, ch: +ch, title: c.t, p: pctOf(st), st });
    }
    rows.sort((a, b) => a.p - b.p);
    const body = rows.length ? rows.slice(0, 6).map((x) => '<button class="row wk" data-act="weakGo" data-arg="' + x.s + '|' + x.ch + '"><span class="ch-no num">' + x.ch + '</span><span class="row-m"><b>' + esc(x.title) + '</b><small>' + esc(CL.subjName(x.s)) + ' · ' + x.st.correct + '/' + x.st.qs + '</small></span><b class="num no">' + x.p + '%</b>' + ic('chev', 'i chev') + '</button>').join('')
      : '<div class="muted">' + esc(t('weakNone')) + '</div>';
    return '<div class="sec-h">' + esc(t('weakCh')) + '</div><div class="card list">' + body + '</div>';
  }
  CL.actions.weakGo = (el) => {
    const [s, ch] = el.getAttribute('data-arg').split('|'), n = CL.notesFor(s), c = n && n.chapters.find((x) => x.n === +ch);
    const pool = CL.pool({ s }).filter((q) => q.ch === +ch);
    if (!pool.length) return CL.toast(t('noQuestions'));
    CL.startQuiz(CL.shuffle(pool).slice(0, 15), 'weak', CL.subjName(s) + ' · ' + t('chN', { n: ch }) + (c ? '' : ''));
  };
  /* Exam strategy for GSEB Commerce board papers. */
  function strategy() {
    return '<div class="sec-h">' + esc(t('strategy')) + '</div><div class="card list strat">' + [1, 2, 3, 4, 5].map((i) => '<div class="row"><span class="ch-no num">' + i + '</span><span class="row-m"><b>' + esc(t('st' + i + 't')) + '</b><small>' + esc(t('st' + i + 's')) + '</small></span></div>').join('') + '</div>';
  }
  CL.renderProgress = function () {
    const p = CL.state.progress;
    const bar = (label, st) => '<div class="mrow"><div class="mrow-h"><span>' + esc(label) + '</span><b class="num">' + pct(st.correct, st.qs) + '% <small>(' + st.correct + '/' + st.qs + ')</small></b></div><div class="bar"><i style="width:' + pct(st.correct, st.qs) + '%"></i></div></div>';
    const rec = (p.recent || []).slice().reverse();
    $('tab-progress').innerHTML = '<div class="page-h">' + esc(t('growth')) + '</div><div class="page-sub">' + esc(t('growthSub')) + '</div>' + levelCard() +
      '<div class="sec-h">' + esc(t('overallPerf')) + '</div><div class="card"><div class="streak-k" style="justify-content:center">' + esc(t('overallAcc')) + '</div>' +
        '<div class="big-pct num">' + pct(p.correct, p.qs) + '%</div><div class="muted center">' + fmt(p.sessions) + ' ' + esc(t('sessions')) + '</div>' +
        '<div class="stat-row" style="--n:4;margin-top:8px"><div><b>' + fmt(p.qs) + '</b><span>' + esc(t('attempted')) + '</span></div><div><b class="ok">' + fmt(p.correct) + '</b><span>' + esc(t('correct')) + '</span></div>' +
        '<div><b class="no">' + fmt(p.qs - p.correct) + '</b><span>' + esc(t('wrong')) + '</span></div><div><b>' + CL.streakNow() + '</b><span>' + esc(t('streakShort')) + '</span></div></div></div>' +
      insights() + activity() + trend() +
      '<div class="sec-h">' + esc(t('subjMastery')) + '</div><div class="card">' + CL.SUBJECTS.map((s) => bar(CL.subjName(s.id), p.subj[s.id] || { qs: 0, correct: 0 })).join('') + '</div>' +
      weakCh() +
      '<div class="sec-h">' + esc(t('levelBreak')) + '</div><div class="card">' + CL.DIFF.map((d) => bar(t(d), p.diff[d] || { qs: 0, correct: 0 })).join('') + '</div>' +
      '<div class="sec-h">' + esc(t('recent')) + '</div><div class="card">' + (rec.length ? rec.map((r) => '<div class="rec"><span>' + esc(r.label) + '<small> · ' + new Date(r.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }) + '</small></span><b class="num">' + r.right + '/' + r.n + '</b></div>').join('') : '<div class="muted">' + esc(t('nothingYet')) + '</div>') + '</div>';
  };

  const _rp = CL.renderProgress;
  CL.renderProgress = function () { _rp(); $('tab-progress').insertAdjacentHTML('beforeend', strategy()); };

  /* ── PROFILE ── */
  CL.renderProfile = function () {
    const prof = CL.state.profile || {}, p = CL.state.progress, ui = CL.state.ui, u = CL.user && CL.user();
    const sw = (on) => '<span class="sw' + (on ? ' on' : '') + '"><i></i></span>';
    const li = (icon, label, act, right, cls) => '<button class="row' + (cls ? ' ' + cls : '') + '" data-act="' + act + '">' + ic(icon) + '<span class="row-m"><b>' + esc(label) + '</b></span>' + (right || ic('chev', 'i chev')) + '</button>';
    $('tab-profile').innerHTML = '<div class="card prof"><div class="avatar">' + esc((prof.name || 'S').charAt(0).toUpperCase()) + '</div><div><b>' + esc(prof.name || '') + '</b><small>' + esc(u && u.email || '') + '</small>' +
        '<div class="hdr-sub">' + esc(t('std')) + ' ' + esc(prof.std) + ' · ' + esc(medName(prof.medium)) + '</div></div></div>' +
      '<div class="card stat-row"><div><b>' + fmt(p.xp) + '</b><span>XP</span></div><div><b>' + CL.streakNow() + '</b><span>' + esc(t('streakShort')) + '</span></div><div><b>' + fmt(p.qs) + '</b><span>' + esc(t('attempted')) + '</span></div></div>' +
      '<div class="sec-h">' + esc(t('studySetup')) + '</div><div class="card"><div class="setup"><div><small>' + esc(t('board')) + '</small><b>GSEB</b></div><div><small>' + esc(t('std')) + '</small><b>' + esc(prof.std) + ' · ' + (CL.lang() === 'gu' ? 'કોમર્સ' : 'Commerce') + '</b></div>' +
        '<div><small>' + esc(t('medium_')) + '</small><b>' + esc(medName(prof.medium)) + '</b></div><div><small>' + esc(t('city').replace(/ \(.*\)/, '')) + '</small><b>' + esc(prof.city || '—') + '</b></div></div>' +
        '<button class="btn wide ghost" data-act="editSetup">' + esc(t('editSetup')) + '</button></div>' +
      '<div class="sec-h">' + esc(t('settings')) + '</div><div class="card list">' +
        li('globe', t('language'), 'toggleLang', '<span class="val">' + (ui.lang === 'gu' ? 'ગુજરાતી' : 'English') + '</span>') +
        li('moon', t('dark'), 'toggleDark', sw(ui.dark)) + '</div>' +
      '<div class="sec-h">' + esc(t('more')) + '</div><div class="card list">' + li('trophy', t('leaderboard') + ' · ' + t('std') + ' ' + prof.std, 'leaderboard') +
        (CL.state.admin ? '<a class="row" href="/admin.html">' + ic('shield') + '<span class="row-m"><b>Admin</b></span>' + ic('chev', 'i chev') + '</a>' : '') + '</div>' +
      '<div class="sec-h">' + esc(t('account')) + '</div><div class="card list">' + li('logout', t('signOut'), 'signOut', ' ', 'danger') + '</div>' +
      '<div class="prof-foot"><span class="wordmark sm"><span class="wm-a">Commerce</span><span class="wm-b">Lab</span></span><small>' + esc(CL.version) + '</small></div>';
  };
  CL.actions.editSetup = function () { CL.state.pendingProfile = Object.assign({}, CL.state.profile); CL.showOnboarding(CL.user()); };
  CL.actions.toggleLang = function () { CL.state.ui.lang = CL.state.ui.lang === 'gu' ? 'en' : 'gu'; CL.save(); CL.applyText(); CL.render(); };
  CL.actions.toggleDark = function () { CL.state.ui.dark = !CL.state.ui.dark; CL.save(); CL.applyTheme(); CL.render(); };

  /* Leaderboard (same Std), XP only. */
  CL.actions.leaderboard = async function () {
    const head = '<div class="sheet-t">' + ic('trophy') + esc(t('leaderboard')) + ' · ' + esc(t('std')) + ' ' + esc(CL.state.profile.std) + '</div>';
    $('sheet-body').innerHTML = head + '<div class="muted">…</div>';
    CL.showOverlay('sheet');
    let rows = [];
    try { rows = await CL.loadLeaderboard(); } catch (e) {}
    $('sheet-body').innerHTML = head + (rows.length ? rows.map((r, i) => '<div class="lb' + (r.uid === CL.state.uid ? ' me' : '') + '"><span class="lb-n">' + (i + 1) + '</span><span class="lb-name">' + esc(r.name) + '</span><b class="num">' + fmt(r.xp) + ' XP</b></div>').join('') : '<div class="muted">' + esc(navigator.onLine ? t('nothingYet') : t('offline')) + '</div>');
  };
})();
