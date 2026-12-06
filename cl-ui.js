/* Tab screens: Home, Practice, Syllabus, Notes, Progress, Profile. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const t = (k) => CL.t(k), esc = (s) => CL.esc(s);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  function guNotice() {
    if (CL.bankHas(CL.bankMedium())) return '';
    return '<div class="card notice"><div>' + esc(t('guEmpty')) + '</div><button class="btn sm" data-act="useEn">' + esc(t('switchEn')) + '</button></div>';
  }

  /* ── HOME ── */
  CL.renderHome = function () {
    const p = CL.state.progress, prof = CL.state.profile || {}, lv = CL.levelOf(p.xp);
    const set = CL.bankHas(CL.bankMedium()) ? CL.todaySet() : null, loading = CL.bankHas(CL.bankMedium()) && !set, today = p.days[CL.today()] || 0;
    const dots = CL.weekDots(), letters = CL.lang() === 'gu' ? ['સો', 'મં', 'બુ', 'ગુ', 'શુ', 'શ', 'ર'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const std12 = prof.std === '12';
    const nt = CL.state.notice;
    $('tab-home').innerHTML = (nt ? '<div class="card notice-msg"><span>📢 ' + esc(nt.text) + '</span><button class="x" data-act="closeNotice" aria-label="Close">✕</button></div>' : '') + guNotice() +
      (set ? '<button class="card hero" data-act="today10"><div class="hero-k">' + esc(t('sectionA')) + '</div><div class="hero-t">🎯 ' + esc(t('today10')) + '</div>' +
        '<div class="hero-s">' + esc(t('today10Sub')) + '</div><div class="hero-bar"><i style="width:' + pct(set.done, set.ids.length) + '%"></i></div>' +
        '<div class="hero-cta">' + esc(set.done ? t('resume') : t('start')) + ' →</div></button>' :
        loading ? '<div class="card hero"><div class="hero-t">🎯 ' + esc(t('today10')) + '</div><div class="hero-s">…</div></div>' : '') +
      '<div class="card streak"><div class="streak-top"><div><div class="big">🔥 ' + p.streak + '</div><div class="muted">' + esc(t('streak')) + ' · ' + esc(t('best')) + ' ' + p.bestStreak + '</div></div>' +
        '<div class="lvl"><div class="big">' + esc(t('level')) + ' ' + lv.level + '</div><div class="muted">' + p.xp + ' XP</div></div></div>' +
        '<div class="dots">' + dots.map((d, i) => '<span class="dot' + (d ? ' on' : '') + '">' + letters[i] + '</span>').join('') + '</div>' +
        '<div class="goal"><span>' + esc(t('goal')) + '</span><b>' + Math.min(today, CL.DAILY_GOAL) + ' / ' + CL.DAILY_GOAL + '</b></div><div class="bar"><i style="width:' + pct(Math.min(today, CL.DAILY_GOAL), CL.DAILY_GOAL) + '%"></i></div></div>' +
      '<div class="stats3"><div><b>' + p.qs + '</b><span>' + esc(t('attempted')) + '</span></div><div><b>' + pct(p.correct, p.qs) + '%</b><span>' + esc(t('accuracy')) + '</span></div><div><b>' + p.xp + '</b><span>XP</span></div></div>' +
      '<div class="card exam"><div class="exam-i">📅</div><div><div class="exam-t">' + esc(std12 ? t('boardExam') : t('annualExam')) + '</div><div class="muted">' + esc(std12 ? t('boardDate') : t('annualSub')) + '</div></div></div>' +
      '<div class="sec-h">' + esc(t('quickTools')) + '</div><div class="tools">' +
        tool('📕', t('mistakes'), t('mistakesSub') + ' (' + (p.mistakes || []).length + ')', 'mistakes') +
        tool('🔥', t('mostAsked'), t('mostAskedSub'), 'soon') +
        (std12 ? tool('📝', t('mocks'), t('mocksSub'), 'soon') : '') +
        tool('💬', t('doubt'), t('underDev'), 'underDev') +
        tool('🏆', t('leaderboard'), t('std') + ' ' + (prof.std || ''), 'leaderboard') + '</div>' +
      '<div class="sec-h">' + esc(t('subjects')) + '</div><div class="subj-grid">' + CL.SUBJECTS.map((s) => {
        const st = p.subj[s.id] || { qs: 0, correct: 0 };
        return '<button class="card subj" data-act="openSubject" data-arg="' + s.id + '"><div class="subj-i">' + s.icon + '</div><div class="subj-n">' + esc(CL.subjName(s.id)) + '</div>' +
          '<div class="muted">' + CL.pool({ s: s.id }).length + ' ' + esc(t('questions')) + '</div><div class="bar"><i style="width:' + pct(st.correct, st.qs) + '%"></i></div></button>';
      }).join('') + '</div>';
  };
  const tool = (i, h, s, act) => '<button class="card tool" data-act="' + act + '"><span class="tool-i">' + i + '</span><span><b>' + esc(h) + '</b><small>' + esc(s) + '</small></span></button>';

  /* ── PRACTICE ── */
  CL.renderPractice = function () {
    const p = CL.state.progress;
    $('tab-practice').innerHTML = guNotice() + '<div class="page-h">' + esc(t('practice')) + '</div><div class="muted mb">' + esc(t('sectionA')) + ' · MCQ</div>' +
      '<div class="tools">' + tool('🎯', t('today10'), t('today10Sub'), 'today10') + tool('📕', t('mistakes'), t('mistakesSub') + ' (' + (p.mistakes || []).length + ')', 'mistakes') +
      tool('🔥', t('mostAsked'), t('mostAskedSub'), 'soon') + '</div>' +
      '<div class="sec-h">' + esc(t('subjects')) + '</div>' + CL.SUBJECTS.map((s) => {
        const st = p.subj[s.id] || { qs: 0, correct: 0 };
        return '<button class="card row" data-act="openSubject" data-arg="' + s.id + '"><span class="subj-i">' + s.icon + '</span><span class="row-m"><b>' + esc(CL.subjName(s.id)) + '</b>' +
          '<small>' + CL.pool({ s: s.id }).length + ' ' + esc(t('questions')) + ' · ' + esc(t('accuracy')) + ' ' + pct(st.correct, st.qs) + '%</small></span><span class="chev">›</span></button>';
      }).join('');
  };

  /* Subject sheet: level + number of questions. Chapters come with the GSEB syllabus. */
  CL.actions.openSubject = function (el) {
    const s = el.getAttribute('data-arg');
    CL.state.sheet = { s, d: '', n: 10 };
    drawSheet(); CL.showOverlay('sheet');
  };
  function drawSheet() {
    const sh = CL.state.sheet, avail = CL.pool({ s: sh.s, d: sh.d || undefined }).length;
    const lv = [['', t('allLevels')]].concat(CL.DIFF.map((d) => [d, t(d)]));
    $('sheet-body').innerHTML = '<div class="sheet-t">' + esc(CL.subjName(sh.s)) + '</div><div class="muted mb">' + avail + ' ' + esc(t('questions')) + '</div>' +
      '<div class="lbl">' + esc(t('chooseLevel')) + '</div><div class="pills">' + lv.map(([d, name]) => '<button class="pill' + (sh.d === d ? ' sel' : '') + '" data-act="sheetLevel" data-arg="' + d + '">' + esc(name) + ' <small>' + CL.pool({ s: sh.s, d: d || undefined }).length + '</small></button>').join('') + '</div>' +
      '<div class="lbl">' + esc(t('howMany')) + '</div><div class="pills">' + [10, 20, 30].map((n) => '<button class="pill' + (sh.n === n ? ' sel' : '') + '" data-act="sheetCount" data-arg="' + n + '">' + n + '</button>').join('') + '</div>' +
      '<button class="btn wide" data-act="sheetStart"' + (avail ? '' : ' disabled') + '>' + esc(avail ? t('startPractice') + ' · ' + Math.min(sh.n, avail) : t('noQuestions')) + '</button>';
  }
  CL.actions.sheetLevel = (el) => { CL.state.sheet.d = el.getAttribute('data-arg'); drawSheet(); };
  CL.actions.sheetCount = (el) => { CL.state.sheet.n = +el.getAttribute('data-arg'); drawSheet(); };
  CL.actions.sheetStart = function () {
    const sh = CL.state.sheet, seen = new Set(CL.state.progress.seen || []);
    const pool = CL.shuffle(CL.pool({ s: sh.s, d: sh.d || undefined }));
    const list = pool.filter((q) => !seen.has(q.id)).concat(pool.filter((q) => seen.has(q.id))).slice(0, sh.n);   // new questions first
    CL.hideOverlay('sheet');
    CL.startQuiz(list, 'subject', CL.subjName(sh.s) + (sh.d ? ' · ' + t(sh.d) : ''));
  };
  CL.actions.closeSheet = () => CL.hideOverlay('sheet');
  CL.actions.today10 = function () {
    const set = CL.todaySet();
    if (!set) return CL.toast(CL.bankHas(CL.bankMedium()) ? '…' : t('guEmpty'));
    const list = set.ids.map(CL.byId).filter(Boolean);
    CL.startQuiz(list.slice(set.done < list.length ? set.done : 0), 'today', t('today10'));
  };
  CL.actions.mistakes = function () {
    const ids = (CL.state.progress.mistakes || []).slice(-20);
    CL.startQuiz(CL.shuffle(CL.pool({ ids })), 'mistakes', t('mistakes'));
  };
  CL.actions.soon = () => CL.toast(t('comingSoon'));
  CL.actions.underDev = () => CL.toast(t('doubt') + ': ' + t('underDev'));
  CL.actions.useEn = function () { CL.state.profile.medium = 'en'; CL.save(); CL.call('POST', '/account/setup', CL.state.profile).catch(() => {}); CL.ensureBank().then(CL.render); };

  /* ── SYLLABUS / NOTES (content arrives later) ── */
  CL.renderSyllabus = function () {
    $('tab-syllabus').innerHTML = '<div class="page-h">' + esc(t('syllabus')) + '</div><div class="card empty"><div class="empty-i">📚</div><div>' + esc(t('syllabusSoon')) + '</div></div>' +
      CL.SUBJECTS.map((s) => '<div class="card row"><span class="subj-i">' + s.icon + '</span><span class="row-m"><b>' + esc(CL.subjName(s.id)) + '</b><small>' + esc(t('comingSoon')) + '</small></span></div>').join('');
  };
  CL.renderNotes = function () {
    $('tab-notes').innerHTML = '<div class="page-h">' + esc(t('notes')) + '</div><div class="muted mb">' + esc(t('sectionB')) + '</div><div class="card empty"><div class="empty-i">📝</div><div>' + esc(t('notesSoon')) + '</div></div>';
  };

  /* ── PROGRESS ── */
  CL.renderProgress = function () {
    const p = CL.state.progress;
    const bar = (label, st) => '<div class="mrow"><div class="mrow-h"><span>' + esc(label) + '</span><b>' + pct(st.correct, st.qs) + '% <small>(' + st.correct + '/' + st.qs + ')</small></b></div><div class="bar"><i style="width:' + pct(st.correct, st.qs) + '%"></i></div></div>';
    const rec = (p.recent || []).slice().reverse();
    $('tab-progress').innerHTML = '<div class="page-h">' + esc(t('progress')) + '</div>' +
      '<div class="card ring-card"><div class="ring" style="--p:' + pct(p.correct, p.qs) + '"><span>' + pct(p.correct, p.qs) + '%</span></div><div><div class="big">' + esc(t('overall')) + '</div>' +
        '<div class="muted">' + p.correct + ' / ' + p.qs + ' ' + esc(t('correct').toLowerCase()) + ' · ' + p.sessions + ' sessions</div><div class="muted">🔥 ' + p.streak + ' · ' + esc(t('best')) + ' ' + p.bestStreak + ' · ' + p.xp + ' XP</div></div></div>' +
      '<div class="sec-h">' + esc(t('bySubject')) + '</div><div class="card">' + CL.SUBJECTS.map((s) => bar(CL.subjName(s.id), p.subj[s.id] || { qs: 0, correct: 0 })).join('') + '</div>' +
      '<div class="sec-h">' + esc(t('byLevel')) + '</div><div class="card">' + CL.DIFF.map((d) => bar(t(d), p.diff[d] || { qs: 0, correct: 0 })).join('') + '</div>' +
      '<div class="sec-h">' + esc(t('recent')) + '</div>' + (rec.length ? '<div class="card">' + rec.map((r) => '<div class="mrow-h rec"><span>' + esc(r.label) + '<small> · ' + new Date(r.at).toLocaleDateString() + '</small></span><b>' + r.right + '/' + r.n + '</b></div>').join('') + '</div>' : '<div class="card muted">' + esc(t('nothingYet')) + '</div>');
  };

  /* ── PROFILE ── */
  CL.renderProfile = function () {
    const prof = CL.state.profile || {}, p = CL.state.progress, ui = CL.state.ui;
    const sw = (on) => '<span class="sw' + (on ? ' on' : '') + '"><i></i></span>';
    $('tab-profile').innerHTML = '<div class="card prof"><div class="avatar">' + esc((prof.name || 'S').charAt(0).toUpperCase()) + '</div><div><div class="big">' + esc(prof.name || '') + '</div>' +
        '<div class="muted">' + esc(t('std')) + ' ' + esc(prof.std || '') + ' · ' + esc(prof.medium === 'gu' ? t('gujarati') : t('english')) + ' ' + esc(t('medium_').toLowerCase()) + '</div></div></div>' +
      '<div class="stats3"><div><b>' + p.xp + '</b><span>XP</span></div><div><b>' + p.streak + '</b><span>' + esc(t('streak')) + '</span></div><div><b>' + p.qs + '</b><span>' + esc(t('attempted')) + '</span></div></div>' +
      '<div class="sec-h">' + esc(t('settings')) + '</div><div class="card list">' +
        '<button class="li" data-act="editSetup"><span>🎓 ' + esc(t('editSetup')) + '</span><span class="chev">›</span></button>' +
        '<button class="li" data-act="toggleLang"><span>🌐 ' + esc(t('language')) + '</span><b>' + (ui.lang === 'gu' ? 'ગુજરાતી' : 'English') + '</b></button>' +
        '<button class="li" data-act="toggleDark"><span>🌙 ' + esc(t('dark')) + '</span>' + sw(ui.dark) + '</button>' +
        '<button class="li" data-act="leaderboard"><span>🏆 ' + esc(t('leaderboard')) + '</span><span class="chev">›</span></button>' +
        (CL.state.admin ? '<a class="li" href="/admin.html"><span>🛠 Admin</span><span class="chev">›</span></a>' : '') +
        '<button class="li danger" data-act="signOut"><span>↩ ' + esc(t('signOut')) + '</span></button></div>' +
      '<div class="muted center small">CommerceLab ' + esc(CL.version) + '</div>';
  };
  CL.actions.editSetup = function () { CL.state.pendingProfile = Object.assign({}, CL.state.profile); CL.showOnboarding(CL.user()); };
  CL.actions.toggleLang = function () { CL.state.ui.lang = CL.state.ui.lang === 'gu' ? 'en' : 'gu'; CL.save(); CL.applyText(); CL.render(); };
  CL.actions.toggleDark = function () { CL.state.ui.dark = !CL.state.ui.dark; CL.save(); CL.applyTheme(); CL.render(); };

  /* Leaderboard (same Std), XP only. */
  CL.actions.leaderboard = async function () {
    $('sheet-body').innerHTML = '<div class="sheet-t">🏆 ' + esc(t('leaderboard')) + ' · ' + esc(t('std')) + ' ' + esc(CL.state.profile.std) + '</div><div class="muted">…</div>';
    CL.showOverlay('sheet');
    let rows = [];
    try { rows = await CL.loadLeaderboard(); } catch (e) {}
    $('sheet-body').innerHTML = '<div class="sheet-t">🏆 ' + esc(t('leaderboard')) + ' · ' + esc(t('std')) + ' ' + esc(CL.state.profile.std) + '</div>' +
      (rows.length ? rows.map((r, i) => '<div class="lb' + (r.uid === CL.state.uid ? ' me' : '') + '"><span class="lb-n">' + (i + 1) + '</span><span class="lb-name">' + esc(r.name) + '</span><b>' + r.xp + ' XP</b></div>').join('') : '<div class="muted">' + esc(navigator.onLine ? t('nothingYet') : t('offline')) + '</div>');
  };
})();
