/* Question screen (Section A). Two modes:
   practice — answer shows at once, with the explanation one tap away; time counts up.
   test     — timed; answers can be changed; nothing is shown until Submit (or time runs out).
   No negative marking. Options are shown in a shuffled order. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => CL.esc(s), t = (k, v) => CL.t(k, v);
  const ic = (n) => '<svg class="i" aria-hidden="true"><use href="/img/icons.svg#' + n + '"/></svg>';
  let Q = null, tick = null;

  CL.startQuiz = function (list, kind, label, opt) {
    if (!list.length) return CL.toast(t('noQuestions'), 'error');
    const o = opt || {};
    Q = { list, i: 0, kind, label, mode: o.test ? 'test' : 'practice', secs: o.secs || 0, start: Date.now(), xp: 0,
      picks: [], done: [], showSol: false, wrongBySubj: {}, order: list.map((q) => CL.shuffle(q.o.map((_, k) => k))) };
    CL.showOverlay('quiz-screen');
    clearInterval(tick); tick = setInterval(clock, 1000); clock();
    draw();
  };
  function clock() {
    if (!Q) return clearInterval(tick);
    const el = $('qz-timer'), used = Math.floor((Date.now() - Q.start) / 1000);
    if (Q.mode === 'test') {
      const left = Math.max(0, Q.secs - used);
      el.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      el.classList.toggle('low', left <= 60);
      if (!left) { CL.toast(t('timeUp')); finish(); }
    } else { el.textContent = used < 60 ? used + 's' : Math.floor(used / 60) + 'm ' + (used % 60) + 's'; el.classList.remove('low'); }
  }
  function draw() {
    const q = Q.list[Q.i], test = Q.mode === 'test', pick = Q.picks[Q.i], shown = !test && Q.done[Q.i];
    $('qz-label').textContent = Q.label;
    $('qz-count').textContent = t('q') + ' ' + (Q.i + 1) + ' ' + t('of') + ' ' + Q.list.length;
    $('qz-bar').style.width = Math.round(((Q.i + (shown || (test && pick != null) ? 1 : 0)) / Q.list.length) * 100) + '%';
    $('qz-meta').innerHTML = '<span class="chip">' + ic(q.s) + esc(CL.subjName(q.s)) + '</span><span class="chip lv-' + q.d + '">' + esc(t(q.d)) + '</span>' +
      (q.pyq ? '<span class="chip hot">' + esc(t('fromPapers')) + '</span>' : '') +
      (q.src === 'textbook' ? '<span class="chip hot">' + esc(t('textbookMcqs')) + ' · ' + esc(t('chN', { n: q.ch })) + '</span>' : '');
    $('qz-q').textContent = q.q;
    $('qz-opts').innerHTML = Q.order[Q.i].map((k, pos) => {
      let cls = 'opt';
      if (shown) cls += CL.isRight(q, k) ? ' right' : k === pick ? ' wrong' : ' dim';
      else if (test && k === pick) cls += ' sel';
      return '<button class="' + cls + '" data-act="pick" data-arg="' + k + '"' + (shown ? ' disabled' : '') + '><span class="opt-key">' + (shown && CL.isRight(q, k) ? ic('check') : 'ABCD'[pos]) + '</span><span>' + esc(q.o[k]) + '</span></button>';
    }).join('');
    const fb = $('qz-fb');
    fb.hidden = !shown;
    if (shown) {
      const ok = CL.isRight(q, pick);
      fb.className = 'qz-fb ' + (ok ? 'ok' : 'no');
      fb.innerHTML = '<span>' + (ok ? ic('check') + ' ' + esc(t('correct')) + '!' + (Q.done[Q.i].xp ? ' +' + Q.done[Q.i].xp + ' XP' : '') : ic('close') + ' ' + esc(t('wrong'))) + '</span>' +
        (q.sol ? '<button data-act="toggleSol">' + esc(Q.showSol ? t('hideSolution') : t('viewSolution')) + '</button>' : '');
    }
    $('qz-exp').hidden = !(shown && Q.showSol && q.sol);
    if (shown && q.sol) $('qz-exp').innerHTML = '<b>' + esc(t('answer')) + ':</b> ' + esc(q.o[q.a]) + '<br>' + esc(q.sol);
    const last = Q.i === Q.list.length - 1;
    $('qz-prev').hidden = !test || Q.i === 0;
    $('qz-next').hidden = test ? false : !shown;
    $('qz-next').textContent = test ? (last ? t('submit') : t('next')) : (last ? t('finish') : t('next'));
  }
  CL.actions.pick = function (el) {
    if (!Q) return;
    const k = +el.getAttribute('data-arg');
    if (Q.mode === 'test') { Q.picks[Q.i] = k; draw(); return; }
    if (Q.done[Q.i]) return;
    const q = Q.list[Q.i], ok = CL.isRight(q, k);
    Q.picks[Q.i] = k;
    const xp = CL.recordAnswer(q, ok);
    CL.todayMark(q.id);
    Q.xp += xp; Q.done[Q.i] = { ok, xp }; Q.showSol = !ok;     // a wrong answer opens the solution
    if (navigator.vibrate) try { navigator.vibrate(ok ? 15 : [30, 40, 30]); } catch (e) {}
    draw();
    CL.syncOut();
    if (!ok) pattern(q);
  };
  CL.actions.toggleSol = () => { Q.showSol = !Q.showSol; draw(); };
  CL.actions.next = function () {
    if (Q.i < Q.list.length - 1) { Q.i++; Q.showSol = false; draw(); $('quiz-screen').scrollTop = 0; } else finish();
  };
  CL.actions.prevQ = function () { if (Q.i > 0) { Q.i--; draw(); } };
  CL.actions.quitQuiz = function () {
    if (!Q) return;
    const answered = Q.mode === 'test' ? Q.picks.some((p) => p != null) : Q.done.some(Boolean);
    if (answered) return finish();
    clearInterval(tick); Q = null; CL.hideOverlay('quiz-screen'); CL.render();
  };

  /* Several wrong answers in one subject today → offer a short drill on them (once per subject per day). */
  function pattern(q) {
    if (Q.kind === 'drill') return;
    const day = CL.today(), seen = CL.LS.get('cl_pattern', {});
    if (seen[q.s] === day) return;
    const wrongToday = CL.LS.get('cl_wrongday', {})[day + '|' + q.s] || 0;
    if (wrongToday < 4) return;
    seen[q.s] = day; CL.LS.set('cl_pattern', seen);
    $('sheet-body').innerHTML = '<div class="sheet-t">' + ic('alert') + esc(t('patternH')) + '</div><p class="muted">' + esc(t('patternB', { n: wrongToday, s: CL.subjName(q.s) })) + '</p>' +
      '<div class="row2"><button class="btn" data-act="startDrill" data-arg="' + q.s + '">' + esc(t('drill')) + '</button><button class="btn ghost" data-act="closeSheet">' + esc(t('later')) + '</button></div>';
    CL.showOverlay('sheet');
  }
  CL.actions.startDrill = function (el) {
    const s = el.getAttribute('data-arg');
    CL.hideOverlay('sheet');
    finish(true);
    const wrong = new Set(CL.state.progress.mistakes || []);
    const pool = CL.pool({ s }), mine = CL.shuffle(pool.filter((q) => wrong.has(q.id)));
    const fill = CL.shuffle(pool.filter((q) => !wrong.has(q.id) && (q.d === 'easy' || q.d === 'medium')));
    CL.startQuiz(mine.concat(fill).slice(0, 10), 'drill', t('mistakes') + ' · ' + CL.subjName(s));
  };

  function finish(silent) {
    clearInterval(tick);
    if (!Q) return;
    if (Q.mode === 'test') {          // score the test now
      Q.list.forEach((q, i) => { if (Q.picks[i] != null) { const ok = CL.isRight(q, Q.picks[i]); const xp = CL.recordAnswer(q, ok); CL.todayMark(q.id); Q.xp += xp; Q.done[i] = { ok, xp }; } });
    }
    const done = Q.done.filter(Boolean), right = done.filter((a) => a.ok).length, total = Q.list.length;
    const p = CL.state.progress;
    p.sessions++;
    p.recent = (p.recent || []).concat({ at: Date.now(), kind: Q.kind, label: String(Q.label).slice(0, 40), n: done.length, right, xp: Q.xp }).slice(-20);
    p.updatedAt = Date.now();
    CL.save(); CL.syncOut(true);
    const L = Q;
    Q = null;
    CL.hideOverlay('quiz-screen');
    if (silent) return;
    const pct = done.length ? Math.round((right / done.length) * 100) : 0;
    $('rs-ring').style.setProperty('--p', pct);
    $('rs-pct').textContent = pct + '%';
    $('rs-label').textContent = L.label + (L.mode === 'test' ? ' · ' + t('testLabel') : '');
    $('rs-score').textContent = right;
    $('rs-wrong').textContent = done.length - right;
    $('rs-skip').textContent = total - done.length;
    $('rs-xp').textContent = '+' + L.xp;
    $('rs-review').innerHTML = L.list.map((q, i) => {
      const a = L.done[i], pick = L.picks[i];
      return '<div class="rv ' + (!a ? 'skip' : a.ok ? 'ok' : 'no') + '"><div class="rv-q">' + (i + 1) + '. ' + esc(q.q) + '</div>' +
        (a && !a.ok ? '<div class="rv-a no">' + esc(t('yourAnswer')) + ': ' + esc(q.o[pick]) + '</div>' : '') +
        '<div class="rv-a ok">' + esc(t('answer')) + ': ' + esc(q.o[q.a]) + '</div>' + (q.sol ? '<div class="rv-s">' + esc(q.sol) + '</div>' : '') + '</div>';
    }).join('');
    $('rs-review').hidden = true;
    CL.state.lastQuiz = { list: L.list, kind: L.kind, label: L.label, mode: L.mode, secs: L.secs };
    CL.showOverlay('result-screen');
  }
  CL.actions.toggleReview = () => { $('rs-review').hidden = !$('rs-review').hidden; };
  CL.actions.again = function () {
    const L = CL.state.lastQuiz; CL.hideOverlay('result-screen');
    if (L) CL.startQuiz(CL.shuffle(L.list), L.kind, L.label, { test: L.mode === 'test', secs: L.secs });
  };
  CL.actions.closeResult = () => { CL.hideOverlay('result-screen'); CL.render(); };
})();
