/* Quiz screen and result screen (Section A practice). No negative marking. Options are shown in a shuffled order. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => CL.esc(s);
  let Q = null;   // { list, i, answers:[{id, pick, ok}], kind, xp, label, order:[[...]] }

  CL.startQuiz = function (list, kind, label) {
    if (!list.length) return CL.toast(CL.t('noQuestions'), 'error');
    Q = { list, i: 0, answers: [], kind, xp: 0, label, order: list.map((q) => CL.shuffle(q.o.map((_, k) => k))) };
    CL.showOverlay('quiz-screen');
    draw();
  };
  function draw() {
    const q = Q.list[Q.i], ans = Q.answers[Q.i];
    $('qz-label').textContent = Q.label;
    $('qz-count').textContent = CL.t('q') + ' ' + (Q.i + 1) + ' ' + CL.t('of') + ' ' + Q.list.length;
    $('qz-bar').style.width = Math.round((Q.i / Q.list.length) * 100) + '%';
    $('qz-meta').innerHTML = '<span class="chip">' + esc(CL.subjName(q.s)) + '</span><span class="chip lv-' + q.d + '">' + esc(CL.t(q.d)) + '</span>' +
      (q.pyq ? '<span class="chip hot">PYQ</span>' : '');
    $('qz-q').textContent = q.q;
    $('qz-opts').innerHTML = Q.order[Q.i].map((k, pos) => {
      let cls = 'opt';
      if (ans) { if (k === q.a) cls += ' right'; else if (k === ans.pick) cls += ' wrong'; else cls += ' dim'; }
      return '<button class="' + cls + '" data-act="pick" data-arg="' + k + '"' + (ans ? ' disabled' : '') + '><span class="opt-key">' + 'ABCD'[pos] + '</span><span class="opt-txt">' + esc(q.o[k]) + '</span></button>';
    }).join('');
    $('qz-exp').hidden = !ans;
    if (ans) $('qz-exp').innerHTML = '<div class="exp-h ' + (ans.ok ? 'ok' : 'no') + '">' + (ans.ok ? '✓ ' + CL.t('correct') : '✗ ' + CL.t('wrong')) +
      (ans.xp ? ' · +' + ans.xp + ' XP' : '') + '</div>' + (q.sol ? '<div class="exp-b"><b>' + CL.t('explanation') + ':</b> ' + esc(q.sol) + '</div>' : '');
    $('qz-next').hidden = !ans;
    $('qz-next').textContent = Q.i === Q.list.length - 1 ? CL.t('finish') : CL.t('next') + ' →';
  }
  CL.actions.pick = function (el) {
    if (!Q || Q.answers[Q.i]) return;
    const q = Q.list[Q.i], pick = +el.getAttribute('data-arg'), ok = pick === q.a;
    const xp = CL.recordAnswer(q, ok);
    Q.xp += xp; Q.answers[Q.i] = { id: q.id, pick, ok, xp };
    if (navigator.vibrate) try { navigator.vibrate(ok ? 15 : [30, 40, 30]); } catch (e) {}
    draw();
    CL.syncOut();
  };
  CL.actions.next = function () {
    if (Q.i < Q.list.length - 1) { Q.i++; draw(); $('quiz-screen').scrollTop = 0; } else finish();
  };
  CL.actions.quitQuiz = function () {
    if (Q && Q.answers.length && Q.answers.length < Q.list.length) { finish(); return; }
    Q = null; CL.hideOverlay('quiz-screen'); CL.render();
  };
  function finish() {
    const done = Q.answers.filter(Boolean), right = done.filter((a) => a.ok).length;
    const p = CL.state.progress;
    p.sessions++;
    p.recent = (p.recent || []).concat({ at: Date.now(), kind: Q.kind, label: String(Q.label).slice(0, 40), n: done.length, right, xp: Q.xp }).slice(-20);
    if (Q.kind === 'today') { const t = CL.LS.get('cl_today10', null); if (t) { t.done = Math.max(t.done || 0, done.length); CL.LS.set('cl_today10', t); } }
    CL.save(); CL.syncOut(true);
    const pct = done.length ? Math.round((right / done.length) * 100) : 0;
    $('rs-score').textContent = right + ' / ' + done.length;
    $('rs-pct').textContent = pct + '%';
    $('rs-xp').textContent = '+' + Q.xp;
    $('rs-msg').textContent = pct >= 80 ? '🎉' : pct >= 50 ? '👍' : '💪';
    $('rs-review').innerHTML = Q.list.map((q, i) => {
      const a = Q.answers[i]; if (!a) return '';
      return '<div class="rv ' + (a.ok ? 'ok' : 'no') + '"><div class="rv-q">' + (i + 1) + '. ' + esc(q.q) + '</div>' +
        (a.ok ? '' : '<div class="rv-a no">' + CL.t('yourAnswer') + ': ' + esc(q.o[a.pick]) + '</div>') +
        '<div class="rv-a ok">' + CL.t('answer') + ': ' + esc(q.o[q.a]) + '</div>' + (q.sol ? '<div class="rv-s">' + esc(q.sol) + '</div>' : '') + '</div>';
    }).join('');
    $('rs-review').hidden = true;
    CL.state.lastQuiz = { list: Q.list, kind: Q.kind, label: Q.label };
    Q = null;
    CL.hideOverlay('quiz-screen'); CL.showOverlay('result-screen');
  }
  CL.actions.toggleReview = () => { $('rs-review').hidden = !$('rs-review').hidden; };
  CL.actions.again = function () {
    const L = CL.state.lastQuiz; CL.hideOverlay('result-screen');
    if (L) CL.startQuiz(CL.shuffle(L.list), L.kind, L.label);
  };
  CL.actions.closeResult = () => { CL.hideOverlay('result-screen'); CL.render(); };
})();
