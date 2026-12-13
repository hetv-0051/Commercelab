/* CommerceLab app start-up: screens, tabs, buttons (one click handler for data-act), toast, theme, offline. */
'use strict';
CL.actions = CL.actions || {};
(function () {
  const $ = (id) => document.getElementById(id);
  CL.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  CL.showScreen = function (id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    $('main-app').hidden = id !== 'main-app';
    hideSplash();
  };

  /* Splash: stays at least a moment so the line can be read, then fades over the first screen. */
  const t0 = Date.now(), SPLASH_MIN = 2600;
  let splashGone = false;
  function hideSplash() {
    if (splashGone) return; splashGone = true;
    setTimeout(() => { const sp = $('splash'); if (sp) { sp.classList.add('gone'); sp.setAttribute('aria-busy', 'false'); } }, Math.max(0, SPLASH_MIN - (Date.now() - t0)));
  }

  /* Page loader between tabs: a short card with a study line. Fades in for a moment; never blocks taps. */
  let plT;
  CL.pageLoad = function (ms) {
    const el = $('page-loader'); if (!el) return;
    $('pl-tip').textContent = CL.tip();
    el.classList.add('on');
    clearTimeout(plT); plT = setTimeout(() => el.classList.remove('on'), ms || 650);
  };
  CL.showOverlay = (id) => { if ($(id).classList.contains('full')) CL.pageLoad(); $(id).hidden = false; document.body.classList.add('locked'); history.pushState({ overlay: id }, ''); };
  CL.hideOverlay = (id) => { $(id).hidden = true; if (!document.querySelector('.overlay:not([hidden])')) document.body.classList.remove('locked'); };
  // Phone Back button closes the open overlay instead of leaving the app.
  window.addEventListener('popstate', () => {
    const open = Array.from(document.querySelectorAll('.overlay:not([hidden])')).pop();
    if (!open) return;
    if (open.id === 'quiz-screen') CL.actions.quitQuiz(); else if (open.id === 'result-screen') CL.actions.closeResult(); else CL.hideOverlay(open.id);
  });

  let toastT;
  CL.toast = function (msg, kind) {
    const el = $('toast'); el.textContent = msg; el.className = 'toast show ' + (kind || '');
    clearTimeout(toastT); toastT = setTimeout(() => { el.className = 'toast'; }, 2800);
  };
  CL.busy = (on) => document.body.classList.toggle('busy', !!on);

  CL.applyTheme = function () {
    const ui = CL.state.ui, b = document.body;
    b.classList.toggle('dark', !!ui.dark);
    const btn = document.querySelector('.app-header [data-act="toggleDark"] use'); if (btn) btn.setAttribute('href', '/img/icons.svg#' + (ui.dark ? 'sun' : 'moon'));
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(b).getPropertyValue('--bg').trim() || '#0A0E15';
  };
  /* Fixed screen text: elements with data-t="key" (text) and data-ph="key" (placeholder). */
  CL.applyText = function () {
    document.documentElement.lang = CL.lang() === 'gu' ? 'gu' : 'en';
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = CL.t(el.getAttribute('data-t')); });
    document.querySelectorAll('[data-ph]').forEach((el) => { el.placeholder = CL.t(el.getAttribute('data-ph')); });
  };

  const TABS = ['home', 'practice', 'syllabus', 'notes', 'progress', 'profile'];
  CL.tab = CL.LS.get('cl_tab', 'home');
  CL.actions.tab = function (el) {
    const to = el.getAttribute('data-arg'); if (to === CL.tab) { window.scrollTo(0, 0); return; }
    CL.tab = to; CL.LS.set('cl_tab', CL.tab);
    CL.pageLoad();
    CL.render(); window.scrollTo(0, 0);
    const t = $('tab-' + CL.tab); if (t) { t.classList.remove('tab-in'); void t.offsetWidth; t.classList.add('tab-in'); }
  };
  CL.render = function () {
    if (!CL.state.profile) return;
    if (!TABS.includes(CL.tab)) CL.tab = 'home';
    TABS.forEach((k) => { $('tab-' + k).hidden = k !== CL.tab; $('nav-' + k).classList.toggle('active', k === CL.tab); });
    const prof = CL.state.profile;
    $('hdr-name').textContent = CL.t('hi') + ', ' + (prof.name || '').split(' ')[0] + ' 👋';
    $('hdr-sub').textContent = 'GSEB · ' + CL.t('std') + ' ' + prof.std + ' · ' + (prof.medium === 'gu' ? CL.t('gujarati') : CL.t('english'));
    ({ home: CL.renderHome, practice: CL.renderPractice, syllabus: CL.renderSyllabus, notes: CL.renderNotes, progress: CL.renderProgress, profile: CL.renderProfile })[CL.tab]();
  };
  CL.enterApp = async function () {
    if (!$('main-app').hidden) { CL.render(); return; }
    CL.showScreen('main-app');
    CL.render();
    await CL.ensureBank();
    CL.render();
    CL.loadNotice();
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = CL.actions[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const f = e.target.closest('[data-enter]'); if (f) { e.preventDefault(); CL.actions[f.getAttribute('data-enter')](); }
  });
  const net = () => document.body.classList.toggle('offline', !navigator.onLine);
  window.addEventListener('online', net); window.addEventListener('offline', () => { net(); CL.toast(CL.t('offline')); });

  function boot() {
    CL.importV35Local();
    if (!CL.LS.get('cl_ui', null) && CL.state.pendingProfile) CL.state.ui.lang = CL.state.pendingProfile.medium;
    CL.applyTheme(); CL.applyText(); net();
    $('splash-tip').textContent = CL.tip();
    if (window.firebase) CL.startAuth();
    else if (CL.state.profile) CL.enterApp();
    else CL.toast('Could not load sign-in. Check your internet.', 'error');
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
