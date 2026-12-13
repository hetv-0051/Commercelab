/* Textbook content screens: Textbook MCQs (Practice), chapter notes (Notes), chapter list (Syllabus), and the
   diagrams, drawn from data (data/notes/…) so they stay sharp, follow light/dark mode and can be in Gujarati. */
'use strict';
(function () {
  const t = (k, v) => CL.t(k, v), esc = (s) => CL.esc(s);
  const ic = (n, cls) => '<svg class="' + (cls || 'i') + '" aria-hidden="true"><use href="/img/icons.svg#' + n + '"/></svg>';

  /* ── Diagrams ── lines: [[depth, text], …] */
  function nest(lines) {
    const root = { c: [] }, stack = [root];
    for (const [d, text] of lines) {
      const node = { t: text, c: [] };
      stack.length = d + 1;
      (stack[d] || stack[stack.length - 1]).c.push(node);
      stack[d + 1] = node;
    }
    return root.c;
  }
  const treeUl = (nodes, lvl) => '<ul>' + nodes.map((n) => '<li><span class="dg-n' + (lvl === 0 ? ' root' : n.c.length ? ' mid' : '') + '">' + esc(n.t) + '</span>' +
    (n.c.length ? treeUl(n.c, lvl + 1) : '') + '</li>').join('') + '</ul>';
  const side = (text) => text.split(' + ').map((x) => '<span class="dg-n">' + esc(x.trim()) + '</span>').join('');
  const DRAW = {
    tree: (L) => '<div class="dg-tree">' + treeUl(nest(L), 0) + '</div>',
    pyramid: (L) => {
      const n = L.length;
      return '<div class="dg-pyr">' + L.slice().reverse().map(([, x], i) => '<div class="dg-step" style="--w:' + (40 + (60 * (i + 1)) / n) + '%"><b>' + (n - i) + '</b>' + esc(x) + '</div>').join('') + '</div>';
    },
    pillars: (L) => '<div class="dg-pil"><div class="dg-top">' + esc(L[0][1]) + '</div><div class="dg-legs">' +
      L.slice(1).map(([, x]) => { const [a, b] = x.split('|').map((y) => y.trim()); return '<div class="dg-leg"><span>' + esc(a) + '</span><small>' + esc(b || '') + '</small></div>'; }).join('') + '</div></div>',
    matrix: (L) => {
      const cols = L[0][1].split('|').map((x) => x.trim());
      return '<div class="dg-mx"><table><thead><tr><th></th>' + cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
        L.slice(1).map(([, r]) => '<tr><th>' + esc(r) + '</th>' + cols.map(() => '<td><i></i></td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    },
    hub: (L) => '<div class="dg-hub"><span class="dg-n root">' + esc(L[0][1]) + '</span>' + L.slice(1).map(([, x], i) => '<span class="dg-n p' + i + '">' + esc(x) + '</span>').join('') + '</div>',
    flow: (L) => '<div class="dg-flow">' + L.map(([, x]) => '<div class="dg-row">' + side(x) + '</div>').join('<div class="dg-arrow">' + ic('down') + '</div>') + '</div>'
  };
  DRAW.img = (L, d) => '<img class="dg-img" src="/' + esc(d.src) + '" alt="' + esc(d.title) + '" loading="lazy">';
  const most = () => '<span class="tag hot">' + esc(t('mostAsked')) + '</span>';
  CL.diagram = (d) => '<figure class="card dg"><figcaption>' + esc(d.title) + (d.most ? most() : '') + '</figcaption>' + (DRAW[d.kind] || DRAW.tree)(d.lines, d) + '</figure>';
  const where = (c) => [c.part ? t('partN', { n: c.part }) : '', c.page ? t('pageN', { n: c.page }) : ''].filter(Boolean).join(' · ');

  /* ── Helpers ── */
  const tbPool = (s, ch) => CL.pool({ s }).filter((q) => q.src === 'textbook' && (!ch || q.ch === ch)).sort((a, b) => a.id - b.id);
  const subjWithNotes = () => CL.SUBJECTS.filter((s) => CL.notesFor(s.id));
  const back = (act) => '<button class="back" data-act="' + act + '">' + ic('chev', 'i flip') + esc(t('back')) + '</button>';
  const chRow = (c, act, arg, right) => '<button class="card row" data-act="' + act + '" data-arg="' + arg + '"><span class="ch-no num">' + c.n + '</span>' +
    '<span class="row-m"><b>' + esc(c.t) + '</b><small>' + right + '</small></span>' + ic('chev', 'i chev') + '</button>';

  /* ── Practice: Textbook MCQs ── */
  CL.tbSection = function () {
    const list = subjWithNotes();
    if (!list.length) return '';
    return '<div class="sec-h">' + ic('cap') + esc(t('textbookMcqs')) + '</div>' + list.map((s) => {
      const n = CL.notesFor(s.id), q = tbPool(s.id).length;
      return '<button class="card row" data-act="tbOpen" data-arg="' + s.id + '"><span class="row-i">' + ic(s.id) + '</span><span class="row-m"><b>' + esc(CL.subjName(s.id)) +
        '</b><small>' + esc(t('tbSub', { n: q, c: n.chapters.length })) + '</small></span><span class="tag hot">' + esc(t('boardImp')) + '</span></button>';
    }).join('');
  };
  CL.renderTbChapters = function (s) {
    const n = CL.notesFor(s);
    if (!n) { CL.state.tb = null; return CL.renderPractice(); }
    const all = tbPool(s);
    document.getElementById('tab-practice').innerHTML = back('tbClose') + '<div class="page-h">' + esc(t('textbookMcqs')) + '</div><div class="page-sub">' + esc(CL.subjName(s)) + ' · ' + esc(t('stdN', { std: n.std })) + '</div>' +
      '<button class="card row" data-act="tbPractise" data-arg="0"><span class="row-i">' + ic('practice') + '</span><span class="row-m"><b>' + esc(t('allChapters')) + '</b><small>' + esc(t('mcqsN', { n: all.length })) + '</small></span>' + ic('chev', 'i chev') + '</button>' +
      '<div class="sec-h">' + esc(t('chapters')) + '</div>' +
      n.chapters.map((c) => chRow(c, 'tbPractise', c.n, esc(t('mcqsN', { n: tbPool(s, c.n).length })))).join('');
  };
  CL.actions.tbOpen = (el) => { CL.state.tb = el.getAttribute('data-arg'); CL.render(); window.scrollTo(0, 0); };
  CL.actions.tbClose = () => { CL.state.tb = null; CL.render(); };
  CL.actions.tbPractise = function (el) {
    const s = CL.state.tb, ch = +el.getAttribute('data-arg'), n = CL.notesFor(s);
    const c = ch && n.chapters.find((x) => x.n === ch);
    CL.startQuiz(tbPool(s, ch), 'textbook', t('textbookMcqs') + ' · ' + (c ? t('chN', { n: ch }) : t('allChapters')));
  };

  /* ── Notes ── */
  CL.renderNotes = function () {
    const el = document.getElementById('tab-notes'), v = CL.state.notesView;
    const n = v && CL.notesFor(v.s);
    if (n && v.ch === 'abbr') {
      el.innerHTML = back('notesBack') + '<div class="page-h">' + esc(t('abbreviations')) + '</div><div class="page-sub">' + esc(CL.subjName(v.s)) + '</div>' +
        '<div class="card nlist">' + n.abbr.map(([a, b]) => '<div class="ab"><b>' + esc(a) + '</b><span>' + esc(b) + '</span></div>').join('') + '</div>';
      return;
    }
    if (n && v.ch) {
      const c = n.chapters.find((x) => x.n === v.ch);
      if (c) {
        el.innerHTML = back('notesBack') + '<div class="page-h">' + esc(t('chN', { n: c.n })) + ' · ' + esc(c.t) + '</div><div class="page-sub">' + esc([CL.subjName(v.s), where(c)].filter(Boolean).join(' · ')) + '</div>' +
          ((c.topics || []).length ? '<div class="sec-h">' + ic('cap') + esc(t('impTopics')) + '</div><div class="card nlist">' +
            c.topics.map(([x, m]) => '<div class="tp">' + esc(x) + (m ? most() : '') + '</div>').join('') + '</div>' : '') +
          ((c.formulas || []).length ? '<div class="sec-h">' + ic('bulb') + esc(t('formulas')) + '</div><div class="card nlist">' +
            c.formulas.map(([a, b]) => '<div class="fm"><b>' + esc(a) + '</b><code>' + esc(b) + '</code></div>').join('') + '</div>' : '') +
          (c.diagrams.length ? '<div class="sec-h">' + ic('bulb') + esc(t('impDiagrams')) + '</div>' + c.diagrams.map(CL.diagram).join('') : '') +
          (c.secB.length ? '<div class="sec-h">' + ic('notes') + esc(t('secBQs')) + '</div><div class="card nlist">' +
            c.secB.map(([q, a], i) => '<div class="nb"><div class="nb-q"><span class="num">' + (i + 1) + '.</span> ' + esc(q) + '</div>' + (a ? '<div class="nb-a">' + esc(a) + '</div>' : '') + '</div>').join('') + '</div>' : '');
        return;
      }
    }
    if (n) {
      el.innerHTML = back('notesBack') + '<div class="page-h">' + esc(CL.subjName(v.s)) + '</div><div class="page-sub">' + esc(t('notesChSub')) + '</div>' +
        n.chapters.map((c) => chRow(c, 'notesCh', c.n, esc([c.part ? t('partN', { n: c.part }) : '', c.diagrams.length ? t(c.diagrams.length === 1 ? 'diagram1' : 'diagramsN', { n: c.diagrams.length }) : '', c.secB.length ? t('secBN', { n: c.secB.length }) : ''].filter(Boolean).join(' · ')))).join('') +
        ((n.abbr || []).length ? '<button class="card row" data-act="notesCh" data-arg="abbr"><span class="ch-no num">' + ic('notes') + '</span><span class="row-m"><b>' + esc(t('abbreviations')) + '</b><small>' + esc(t('abbrSub', { n: n.abbr.length })) + '</small></span>' + ic('chev', 'i chev') + '</button>' : '');
      return;
    }
    CL.state.notesView = null;
    const have = subjWithNotes().map((s) => s.id);
    el.innerHTML = '<div class="sec-h" style="margin-top:4px">' + esc(t('notesH')) + '</div>' +
      CL.SUBJECTS.map((s) => {
        const nn = CL.notesFor(s.id);
        if (nn) return '<button class="card row" data-act="notesSubj" data-arg="' + s.id + '"><span class="row-i">' + ic(s.id) + '</span><span class="row-m"><b>' + esc(CL.subjName(s.id)) + '</b><small>' +
          esc(t('notesReady', { c: nn.chapters.length })) + '</small></span>' + ic('chev', 'i chev') + '</button>';
        return '<div class="card row"><span class="row-i">' + ic(s.id) + '</span><span class="row-m"><b>' + esc(CL.subjName(s.id)) + '</b><small>' + esc(t('notesSubj')) + '</small></span><span class="tag">' + esc(t('soonShort')) + '</span></div>';
      }).join('') + (have.length ? '' : '<div class="card soon">' + ic('notes') + '<div>' + esc(t('notesSoon')) + '</div></div>');
  };
  CL.actions.notesSubj = (el) => { CL.state.notesView = { s: el.getAttribute('data-arg') }; CL.render(); window.scrollTo(0, 0); };
  CL.actions.notesCh = (el) => { const a = el.getAttribute('data-arg'); CL.state.notesView.ch = a === 'abbr' ? a : +a; CL.render(); window.scrollTo(0, 0); };
  CL.actions.notesBack = () => { const v = CL.state.notesView; if (v && v.ch) delete v.ch; else CL.state.notesView = null; CL.render(); window.scrollTo(0, 0); };

  /* ── Syllabus: chapter list per subject (from the textbook index) ── */
  /* Syllabus: each chapter opens to show its topics. Weightage tags only where the official blueprint marks are entered. */
  CL.syllabusChapters = function (s) {
    const n = CL.notesFor(s);
    if (!n) return '';
    const marks = n.chapters.map((c) => c.marks || 0).filter(Boolean).sort((a, b) => b - a);
    const high = marks.length ? marks[Math.min(2, marks.length - 1)] : Infinity;      // top 3 chapters by marks
    return n.chapters.map((c) => {
      const tags = (c.marks ? '<span class="tag">' + esc(t('marksN', { n: c.marks })) + '</span>' : '') + (c.marks && c.marks >= high ? '<span class="tag hot">' + esc(t('highW')) + '</span>' : '');
      const most = c.topics.filter((x) => x[1]).length;
      return '<details class="syl-ch"><summary><span class="ch-no num">' + c.n + '</span><span class="syl-t">' + esc(c.t) +
        '<small>' + esc([c.page ? (c.part ? t('partN', { n: c.part }) + ' · ' : '') + t('pageShort', { n: c.page }) : '', t('topicsN', { n: c.topics.length }), most ? t('mostN', { n: most }) : ''].filter(Boolean).join(' · ')) + '</small></span>' + tags + ic('chev', 'i chev') + '</summary>' +
        '<ul class="syl-tp">' + c.topics.map(([x, m]) => '<li' + (m ? ' class="m"' : '') + '>' + esc(x) + (m ? ' <span class="tag hot">' + esc(t('mostAsked')) + '</span>' : '') + '</li>').join('') + '</ul></details>';
    }).join('');
  };
})();
