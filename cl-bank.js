/* Question banks: data/questions/<medium>/<std>/<subject>.js, listed in data/questions/manifest.js.
   English-medium and Gujarati-medium students have separate banks, and Std 11 and Std 12 have separate files. */
'use strict';
(function () {
  const loaded = {};
  function load(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((ok) => {
      const s = document.createElement('script');
      s.src = src; s.onload = () => ok(true); s.onerror = () => { delete loaded[src]; ok(false); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  CL.bankMedium = () => (CL.state.profile && CL.state.profile.medium) || 'en';
  /* Std 11 and Std 12 banks are separate files (data/questions/<medium>/<std>/<file>.js); only the student's own are loaded. */
  const stdOf = () => String((CL.state.profile || {}).std || '12');
  const bankKey = () => CL.bankMedium() + '|' + stdOf();
  const filesFor = (list, med) => ((window[list] || {})[med] || {})[stdOf()] || [];
  CL.isBankReady = () => !!(CL.bankLoaded && CL.bankLoaded[bankKey()]);
  CL.bankHas = (med) => filesFor('CL_BANK_FILES', med).length > 0;
  CL.ensureBank = async function () {
    const med = CL.bankMedium(), std = stdOf(), key = bankKey();
    const files = filesFor('CL_BANK_FILES', med);
    filesFor('CL_NOTE_FILES', med).forEach((n) => load('/data/notes/' + med + '/' + std + '/' + n + '.js').then(() => { if (CL.tab === 'notes' || CL.tab === 'syllabus') CL.render(); }));
    const ok = await Promise.all(files.map((s) => load('/data/questions/' + med + '/' + std + '/' + s + '.js')));
    CL.bankLoaded = CL.bankLoaded || {};
    CL.bankLoaded[key] = files.length > 0 && ok.every(Boolean);
    return CL.bankLoaded[key];
  };
  /* All questions this student can practise (medium + Std), optionally for one subject / level. */
  CL.pool = function (opt) {
    const o = opt || {}, prof = CL.state.profile || {}, med = CL.bankMedium();
    return (window.CL_BANK || []).filter((q) => (q.med || 'en') === med && String(q.std) === String(prof.std) &&
      (!o.s || q.s === o.s) && (!o.d || q.d === o.d) && (!o.ids || o.ids.includes(q.id)));
  };
  /* Notes and syllabus of one subject for this student's medium and Std (null until loaded / not given yet). */
  CL.notesFor = (s) => (window.CL_NOTES || {})[CL.bankMedium() + '|' + s + '|' + ((CL.state.profile || {}).std || '')] || null;
  // A question in both the Std 11 and Std 12 files has one id: prefer this student's Std copy.
  CL.byId = (id) => { const all = (window.CL_BANK || []).filter((q) => q.id === id); return all.find((q) => String(q.std) === stdOf()) || all[0]; };

  /* Small seeded random generator, so "Today's 10" stays the same set all day. */
  CL.rand = function (seed) {
    let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  CL.shuffle = function (arr, rnd) { const a = arr.slice(), r = rnd || Math.random; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ── Option engine ─────────────────────────────────────────────
     Each time a question is shown its options come in a new order, so a student learns the answer, not its letter.
     - An option like "All of the above" / "None of these" (English or Gujarati) stays last; the others still move.
     - If an option or the solution names another option by letter ("both (a) and (b)", "answer is (c)"),
       the order is kept as printed: moving them would make the question wrong.
     - Across one quiz the correct answer is spread evenly over A–D, and a question never shows its
       answer at the same letter as the last time this student saw it. */
  const PIN_LAST = /^\s*(all|none|both|neither)\s+of\s+(the\s+)?(above|these|them|this)\b|^\s*(all|none)\s+the\s+above|ઉપર(ના|નાં|ની|નું)?\s*(બધા|બધાં|તમામ|બંને|એક પણ નહિ|એકપણ નહીં|એક પણ નહીં|પૈકી એક પણ નહિ)|ઉપરોક્ત\s*(બધા|બધાં|તમામ|બંને|એક પણ)|^\s*(આપેલ\s*)?(બધા|બધાં|તમામ)\s*(જ\s*)?(વિકલ્પ|સાચા)|^\s*એક પણ નહિ/i;
  const LETTER_REF = /\b(both|only|either)\s*\(?[a-d]\)?\s*(and|or|&)\s*\(?[a-d]\)?|\(\s*[a-d]\s*\)\s*(and|&)\s*\(\s*[a-d]\s*\)|\(\s*[a-d]\s*\)\s*(અને|તથા)\s*\(\s*[a-d]\s*\)|\([અબકડ]\)\s*(અને|તથા)\s*\([અબકડ]\)/i;
  const SOL_LETTER = /\b(option|opt\.?|choice|answer is|ans\.?)\s*[:\-]?\s*\(?[a-dA-D]\)?(?![a-z])|^\s*\(?[a-dA-D]\)\s|વિકલ્પ\s*\(?[a-dઅબકડ]\)?/i;
  CL.optPinned = (q) => (q.o || []).map((o) => PIN_LAST.test(String(o)));
  CL.canShuffle = function (q) {
    if (!q || !Array.isArray(q.o) || q.o.length < 2 || q.noShuf) return false;
    if (q.o.some((o) => LETTER_REF.test(String(o)))) return false;
    return !SOL_LETTER.test(String(q.sol || ''));
  };
  const LAST_KEY = 'cl_optpos', LAST_MAX = 3000;
  let lastPos = null;
  const lastGet = () => lastPos || (lastPos = CL.LS && CL.LS.get(LAST_KEY, null) || {});
  const lastSave = () => { if (!CL.LS) return; const k = Object.keys(lastPos); if (k.length > LAST_MAX) for (const x of k.slice(0, k.length - LAST_MAX)) delete lastPos[x]; CL.LS.set(LAST_KEY, lastPos); };
  /* Order (original option indexes) for one question. want = preferred position of the correct answer, or null. */
  CL.optOrder = function (q, want, rnd) {
    const n = (q && q.o || []).length, idx = [...Array(n).keys()];
    if (!CL.canShuffle(q)) return idx;
    const r = rnd || Math.random, pin = CL.optPinned(q);
    const free = idx.filter((k) => !pin[k]), fixed = idx.filter((k) => pin[k]);
    if (pin[q.a] || free.length < 2) return CL.shuffle(free, r).concat(fixed);
    const prev = lastGet()[q.id];
    let at = want != null && want < free.length && want !== prev ? want : null;
    if (at === null) { const ok = [...Array(free.length).keys()].filter((k) => k !== prev); at = ok[Math.floor(r() * ok.length)]; }
    const rest = CL.shuffle(free.filter((k) => k !== q.a), r);
    rest.splice(at, 0, q.a);
    return rest.concat(fixed);
  };
  /* Orders for a whole quiz: correct answers spread evenly over the letters, in a random sequence. */
  CL.quizOrders = function (list, rnd) {
    const r = rnd || Math.random, slots = [];
    while (slots.length < list.length) slots.push(...CL.shuffle([0, 1, 2, 3], r));
    const out = list.map((q, i) => CL.optOrder(q, (q.o || []).length >= 4 ? slots[i] : null, r));
    const lp = lastGet();
    list.forEach((q, i) => { if (q && q.id != null && CL.canShuffle(q)) lp[q.id] = out[i].indexOf(q.a); });
    lastSave();
    return out;
  };

  /* Today's 10: across all subjects, questions not seen before first, a mix of levels (3 easy, 4 medium, 2 hard,
     1 extreme when available). Same set all day for this student. doneIds = the ones already answered today. */
  const WANT = { easy: 3, medium: 4, hard: 2, extreme: 1 };
  CL.todaySet = function () {
    const day = CL.today(), prof = CL.state.profile || {};
    const saved = CL.LS.get('cl_today10', null);
    if (saved && saved.day === day && saved.med === CL.bankMedium() && saved.std === prof.std && (saved.uid == null || saved.uid === (CL.state.uid || '')) && saved.ids.length) {
      if (!Array.isArray(saved.doneIds)) saved.doneIds = saved.ids.slice(0, saved.done || 0);   // older format kept a count
      saved.done = saved.doneIds.length;
      return saved;
    }
    if (!CL.isBankReady()) return null;
    const seen = new Set(CL.state.progress.seen || []);
    const rnd = CL.rand(day + '|' + (CL.state.uid || '') + '|' + prof.std + '|' + CL.bankMedium());
    const all = CL.shuffle(CL.pool(), rnd);
    const fresh = all.filter((q) => !seen.has(q.id)), old = all.filter((q) => seen.has(q.id));
    const pick = [];
    for (const d of CL.DIFF) pick.push(...fresh.filter((q) => q.d === d).slice(0, WANT[d]));
    for (const q of fresh.concat(old)) { if (pick.length >= CL.TODAY_SET) break; if (!pick.includes(q)) pick.push(q); }
    const ids = CL.shuffle(pick.slice(0, CL.TODAY_SET), rnd).map((q) => q.id);
    if (!ids.length) return null;
    const set = { day, med: CL.bankMedium(), std: prof.std, uid: CL.state.uid || '', ids, doneIds: [], done: 0 };
    CL.LS.set('cl_today10', set);
    return set;
  };
  /* Mark one of today's questions answered (any mode). */
  CL.todayMark = function (id) {
    const s = CL.todaySet();
    if (!s || !s.ids.includes(id) || s.doneIds.includes(id)) return;
    s.doneIds.push(id); s.done = s.doneIds.length;
    CL.LS.set('cl_today10', s);
  };
  /* Questions of today's set not answered yet (all of them again once the set is finished). */
  CL.todayLeft = function () {
    const s = CL.todaySet(); if (!s) return [];
    const left = s.ids.filter((id) => !s.doneIds.includes(id));
    return CL.pool({ ids: left.length ? left : s.ids }).sort((a, b) => s.ids.indexOf(a.id) - s.ids.indexOf(b.id));
  };
})();
