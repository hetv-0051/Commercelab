/* CommerceLab admin page. Every action goes through the API, which checks the admin claim on the server. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  firebase.initializeApp(CL.firebase);
  const auth = firebase.auth();
  const A = {};
  let std = 'all';

  function toast(m, k) { const el = $('toast'); el.textContent = m; el.className = 'toast show ' + (k || ''); setTimeout(() => { el.className = 'toast'; }, 2600); }
  async function api(method, path, body) {
    const u = auth.currentUser; const tok = u ? await u.getIdToken() : '';
    const r = await fetch(CL.api + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Request failed');
    return d;
  }
  const show = (id) => ['adm-signin', 'adm-claim', 'adm-main'].forEach((s) => { $(s).hidden = s !== id; });

  auth.onAuthStateChanged(async (u) => {
    if (!u) { $('adm-who').textContent = ''; return show('adm-signin'); }
    $('adm-who').textContent = u.email || '';
    const t = await u.getIdTokenResult(true);
    if (!t.claims.admin) return show('adm-claim');
    show('adm-main'); tab('overview');
  });

  A.admGoogle = () => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch((e) => toast(e.message, 'error'));
  A.admEmail = () => auth.signInWithEmailAndPassword($('adm-email').value.trim(), $('adm-pass').value).catch(() => toast('Wrong email or password', 'error'));
  A.admSignOut = () => auth.signOut();
  A.admClaim = async () => {
    try { await api('POST', '/admin/claim-owner'); await auth.currentUser.getIdToken(true); toast('You are admin now', 'success'); show('adm-main'); tab('overview'); }
    catch (e) { toast(e.message, 'error'); }
  };
  A.admTab = (el) => tab(el.getAttribute('data-arg'));
  function tab(name) {
    document.querySelectorAll('.adm-tabs [data-act="admTab"]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-arg') === name));
    ['overview', 'students', 'notices', 'log'].forEach((k) => { $('adm-' + k).hidden = k !== name; });
    if (name === 'overview') overview(); else if (name === 'students') search(); else if (name === 'log') log();
  }
  async function overview() {
    $('adm-overview').innerHTML = '<div class="muted">Loading…</div>';
    try {
      const s = await api('GET', '/admin/summary');
      const box = (n, l) => '<div class="card"><b>' + n + '</b><span class="muted">' + l + '</span></div>';
      $('adm-overview').innerHTML = '<div class="adm-grid">' + box(s.students, 'Students') + box(s.newToday, 'New today') + box(s.activeToday, 'Practised today') +
        box(s.std11, 'Std 11') + box(s.std12, 'Std 12') + box(s.en, 'English medium') + box(s.gu, 'Gujarati medium') + box(s.blocked, 'Blocked') + '</div>';
    } catch (e) { $('adm-overview').innerHTML = '<div class="card">' + esc(e.message) + '</div>'; }
  }
  async function search() {
    $('adm-users').innerHTML = '<div class="muted">Loading…</div>';
    try {
      const r = await api('GET', '/admin/users?q=' + encodeURIComponent($('adm-q').value.trim()));
      $('adm-users').innerHTML = '<div class="muted">' + r.total + ' found' + (r.total > 100 ? ' (first 100)' : '') + '</div><table class="adm-t"><tr><th>Student</th><th>Std</th><th class="hide-sm">Medium</th><th class="hide-sm">XP / Qs</th><th class="hide-sm">Last day</th><th></th></tr>' +
        r.users.map((u) => '<tr><td><b>' + esc(u.name || '—') + '</b>' + (u.admin ? ' <span class="tag blue">admin</span>' : '') + (u.blocked ? ' <span class="tag red">blocked</span>' : '') +
          '<br><span class="muted">' + esc(u.email) + (u.city ? ' · ' + esc(u.city) : '') + '</span></td><td>' + esc(u.std) + '</td><td class="hide-sm">' + esc(u.medium) + '</td><td class="hide-sm">' + u.xp + ' / ' + u.qs + '</td><td class="hide-sm">' + esc(u.lastDay || '—') + '</td>' +
          '<td><button class="btn ghost" data-act="admBlock" data-uid="' + esc(u.uid) + '" data-on="' + (u.blocked ? 0 : 1) + '">' + (u.blocked ? 'Unblock' : 'Block') + '</button> ' +
          '<button class="btn ghost" data-act="admRole" data-uid="' + esc(u.uid) + '" data-on="' + (u.admin ? 0 : 1) + '">' + (u.admin ? 'Remove admin' : 'Make admin') + '</button></td></tr>').join('') + '</table>';
    } catch (e) { $('adm-users').innerHTML = '<div class="card">' + esc(e.message) + '</div>'; }
  }
  A.admSearch = search;
  A.admBlock = async (el) => {
    const on = el.getAttribute('data-on') === '1';
    if (on && !confirm('Block this student? They will be signed out and cannot use CommerceLab.')) return;
    try { await api('POST', '/admin/users/block', { uid: el.getAttribute('data-uid'), blocked: on }); toast(on ? 'Blocked' : 'Unblocked', 'success'); search(); } catch (e) { toast(e.message, 'error'); }
  };
  A.admRole = async (el) => {
    const on = el.getAttribute('data-on') === '1';
    if (!confirm(on ? 'Give this account admin rights?' : 'Remove admin rights?')) return;
    try { await api('POST', '/admin/users/admin', { uid: el.getAttribute('data-uid'), admin: on }); toast('Done', 'success'); search(); } catch (e) { toast(e.message, 'error'); }
  };
  A.admStd = (el) => { std = el.getAttribute('data-arg'); document.querySelectorAll('[data-act="admStd"]').forEach((b) => b.classList.toggle('sel', b === el)); };
  A.admNotice = async () => {
    const text = $('adm-notice').value.trim();
    if (text.length < 3) return toast('Write the notice', 'error');
    try { await api('POST', '/admin/notice', { text, std }); $('adm-notice').value = ''; toast('Notice sent', 'success'); } catch (e) { toast(e.message, 'error'); }
  };
  async function log() {
    $('adm-log').innerHTML = '<div class="muted">Loading…</div>';
    try {
      const r = await api('GET', '/admin/log');
      $('adm-log').innerHTML = '<table class="adm-t"><tr><th>When</th><th>Action</th><th>Detail</th></tr>' + r.log.map((x) => '<tr><td>' + new Date(x.at).toLocaleString() + '</td><td>' + esc(x.action) + '</td><td>' + esc(x.detail) + '</td></tr>').join('') + '</table>';
    } catch (e) { $('adm-log').innerHTML = '<div class="card">' + esc(e.message) + '</div>'; }
  }
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && A[el.getAttribute('data-act')]) { e.preventDefault(); A[el.getAttribute('data-act')](el); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('[data-enter]')) { e.preventDefault(); A[e.target.closest('[data-enter]').getAttribute('data-enter')](); } });
})();
