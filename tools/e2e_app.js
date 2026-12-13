/* Browser test of the app at phone size against the mock server.
   Run: node tools/e2e_app.js   (starts tools/dev_server.js --mock itself). SHOTS=dir saves screenshots. */
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert');
const PORT = 8000 + Math.floor(Math.random() * 900);
const BASE = 'http://localhost:' + PORT;
const SHOTS = process.env.SHOTS || '';
const seed = { users: { old7: { email: 'meera@example.com', name: 'Meera Shah', std: '12', xp: 777, streak: 4, bestStreak: 11, qs: 300, totalCorrect: 210, totalSessions: 30, subjectStats: { oc: { qs: 40, correct: 30 }, sp: { qs: 9, correct: 9 } }, password: 'plain123' } } };

(async () => {
  const srv = spawn(process.execPath, [path.join(__dirname, 'dev_server.js'), '--mock'], { env: Object.assign({}, process.env, { PORT, MOCK_SEED: JSON.stringify(seed) }), stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok) => srv.stdout.once('data', ok));
  const browser = await chromium.launch();
  const errors = [];
  let n = 0;
  const step = (name) => console.log('  ✓', name);
  let patternSeen = 0;
  const later = async (page) => { if (await page.$('#sheet:not([hidden]) [data-act="closeSheet"].btn')) { patternSeen++; if (patternSeen === 1) await shot(page, 'pattern'); await page.click('#sheet .btn.ghost[data-act="closeSheet"]'); } };
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, String(++n).padStart(2, '0') + '-' + name + '.png') }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
    await page.goto(BASE);
    await page.waitForSelector('#auth-screen.active');
    await shot(page, 'signin');
    step('sign-in screen shows');

    // New student with email: no approval wait.
    await page.click('[data-act="authPage"][data-arg="signin"]');
    await page.click('[data-arg="signup"]:visible');
    await page.fill('#su-name', 'Riya Patel'); await page.fill('#su-email', 'riya@example.com'); await page.fill('#su-pass', 'secret1');
    await page.click('[data-act="signUp"]');
    await page.waitForSelector('#onboarding.active');
    assert.equal(await page.inputValue('#ob-name'), 'Riya Patel');
    await page.click('[data-act="obStd"][data-arg="12"]');
    await shot(page, 'onboarding');
    await page.click('[data-act="obSave"]');
    await page.waitForSelector('#main-app:not([hidden]) #tab-home .hero');
    step('sign-up → Std + medium → app at once (no approval)');
    await shot(page, 'home');
    assert.match(await page.textContent('#hdr-sub'), /Std 12/);

    // Today's 10
    await page.click('#tab-home [data-act="today10"]');
    await page.waitForSelector('#quiz-screen:not([hidden])');
    let right = 0;
    for (let i = 0; i < 10; i++) {
      await page.click('#qz-opts .opt >> nth=0');
      await page.waitForSelector('#qz-fb:not([hidden])');
      await later(page);
      if (await page.$('#qz-fb.ok')) right++;
      else if (await page.$('#qz-fb [data-act="toggleSol"]')) assert.ok(!(await page.$('#qz-exp[hidden]')), 'a wrong answer opens the solution');
      if (i === 0) await shot(page, 'quiz-answered');
      await page.click('#qz-next');
    }
    await page.waitForSelector('#result-screen:not([hidden])');
    assert.equal(await page.textContent('#rs-score'), String(right));
    assert.equal(await page.textContent('#rs-skip'), '0');
    await shot(page, 'result');
    await page.click('[data-act="toggleReview"]');
    assert.equal(await page.$$eval('#rs-review .rv', (x) => x.length), 10);
    await page.click('[data-act="closeResult"]');
    step("Today's 10: 10 questions, result " + right + '/10, review shows all');

    // Subject → Practice tab → level practice
    await page.click('#tab-home [data-act="openSubject"][data-arg="ac"]');
    await page.waitForSelector('#tab-practice:not([hidden]) .seg button.on[data-arg="ac"]');
    await shot(page, 'practice');
    await page.click('[data-act="practiseLevel"][data-arg="hard"]');
    await page.waitForSelector('#quiz-screen:not([hidden])');
    assert.match(await page.textContent('#qz-meta'), /Accountancy.*Hard/i);
    await page.click('#qz-opts .opt >> nth=1');
    await later(page);
    await page.click('[data-act="quitQuiz"]');
    await page.waitForSelector('#result-screen:not([hidden])');
    assert.equal(+(await page.textContent('#rs-score')) + +(await page.textContent('#rs-wrong')), 1);
    assert.equal(await page.textContent('#rs-skip'), '9');
    await page.click('[data-act="closeResult"]');
    step('subject practice by level; quitting early scores answered questions only');

    // Timed test: no feedback until submit; answers can change.
    await page.click('[data-act="testLevel"][data-arg="easy"]');
    await page.waitForSelector('#quiz-screen:not([hidden])');
    assert.match(await page.textContent('#qz-timer'), /^1[45]:\d\d$/);
    await page.click('#qz-opts .opt >> nth=0'); await page.click('#qz-opts .opt >> nth=2');
    assert.ok(await page.$('#qz-fb[hidden]'), 'no feedback in a test');
    assert.equal(await page.$$eval('#qz-opts .opt.sel', (x) => x.length), 1);
    await shot(page, 'test-mode');
    await page.click('#qz-next'); await page.click('#qz-opts .opt >> nth=1');
    await page.click('[data-act="quitQuiz"]');
    await page.waitForSelector('#result-screen:not([hidden])');
    assert.equal(await page.textContent('#rs-skip'), '13');
    await page.click('[data-act="closeResult"]');
    step('timed test: countdown, change answer, scored on submit (13 skipped)');

    // Progress synced to the (mock) database
    await page.click('#nav-progress');
    await page.waitForSelector('#tab-progress .big-pct');
    await shot(page, 'progress');
    await page.waitForTimeout(1800);
    const dump = await (await fetch(BASE + '/__dump')).json();
    const uid = Object.keys(dump.accounts).find((k) => dump.accounts[k].profile && dump.accounts[k].profile.name === 'Riya Patel');
    assert.equal(dump.accounts[uid].progress.qs, 13);
    assert.equal(dump.accounts[uid].profile.std, '12');
    assert.ok(dump.leaderboard['12'][uid].xp >= 0);
    step('progress saved to database (13 answers) + leaderboard entry');

    // Gujarati screen text, dark mode
    await page.click('#nav-profile');
    await page.click('[data-act="toggleLang"]');
    assert.equal(await page.textContent('#nav-home span[data-t]'), 'હોમ');
    const isDark = () => page.evaluate(() => document.body.classList.contains('dark'));
    const wasDark = await isDark();
    await page.click('[data-act="toggleDark"] >> nth=1');
    assert.equal(await isDark(), !wasDark);
    await shot(page, 'profile-gu-' + (wasDark ? 'light' : 'dark'));
    await page.click('[data-act="toggleDark"] >> nth=1');
    assert.equal(await isDark(), wasDark);
    await page.click('[data-act="toggleLang"]');
    step('Gujarati screen text + dark mode');

    // Sign out, sign in again: progress comes back from the database.
    await page.click('[data-act="signOut"]:visible');
    await page.waitForSelector('#auth-screen.active');
    await page.click('[data-act="authPage"][data-arg="signin"]');
    await page.fill('#si-email', 'riya@example.com'); await page.fill('#si-pass', 'secret1');
    await page.click('[data-act="signIn"]');
    await page.waitForSelector('#main-app:not([hidden])');
    await page.waitForFunction(() => CL.state.progress.qs === 13);
    step('sign out → sign in: progress restored from the database');

    // Gujarati-medium student: separate bank (empty for now) → clear notice.
    const ctx2 = await browser.newContext({ viewport: { width: 360, height: 760 }, isMobile: true });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => errors.push(e.message));
    await p2.goto(BASE);
    await p2.click('[data-act="google"]');
    await p2.waitForSelector('#onboarding.active');
    await p2.click('[data-act="obStd"][data-arg="11"]');
    await p2.click('[data-act="obMedium"][data-arg="gu"]');
    assert.equal(await p2.textContent('[data-t="letsGo"]'), 'શરૂ કરીએ');
    await p2.click('[data-act="obSave"]');
    await p2.waitForSelector('#tab-home .notice');
    assert.ok(!(await p2.$('#tab-home [data-act="today10"]')), 'no English questions shown to Gujarati medium');
    assert.match(await p2.textContent('#tab-home'), /વાર્ષિક/, 'Std 11: annual exam card');
    await shot(p2, 'gujarati-medium-std11');
    step('Gujarati medium: own bank (empty → notice), Gujarati screen text, Std 11 annual exam');

    // v35 student: old progress on the phone + old account in the database (verified email) come over.
    const ctx3 = await browser.newContext({ viewport: { width: 360, height: 760 }, isMobile: true });
    await ctx3.addInitScript(() => { if (!localStorage.getItem('commercelab_v2')) localStorage.setItem('commercelab_v2', JSON.stringify({ name: 'Meera Shah', class: '12', medium: 'en', xp: 500, qs: 280, totalCorrect: 200, subjectStats: { ac: { qs: 100, correct: 80 } } })); window.__mockGoogle = 'meera@example.com'; });
    const p3 = await ctx3.newPage();
    p3.on('pageerror', (e) => errors.push(e.message));
    await p3.goto(BASE);
    await p3.click('[data-act="google"]');
    await p3.waitForSelector('#main-app:not([hidden])');
    await p3.click('#nav-progress');
    const prog = await p3.textContent('#tab-progress');
    assert.match(prog, /777 XP/);
    const d3 = await (await fetch(BASE + '/__dump')).json();
    assert.equal(d3.users.old7.migratedTo, 'g_meeraexamplecom');
    assert.equal(d3.users.old7.password, undefined);
    assert.equal(d3.accounts.g_meeraexamplecom.profile.name, 'Meera Shah');
    step('v35 student: old account moved (verified email), old password deleted, XP kept');

    assert.deepEqual(errors, [], 'browser errors');
    console.log('E2E PASS');
  } catch (e) {
    console.error('E2E FAIL:', e.message, errors.length ? '\nbrowser errors: ' + errors.join(' | ') : '');
    process.exitCode = 1;
  } finally { await browser.close(); srv.kill(); }
})();
