/* Engine tests: dates (India time), XP and levels, streak, answer checking, Today's 10, question pools,
   progress cleaning, sync merge and saving. Run: node --test tests/ */
'use strict';
const test = require('node:test');
const assert = require('assert');
const { load } = require('./sandbox');

const profile = (std, medium) => ({ name: 'Riya Patel', std: std || '12', medium: medium || 'en', city: '' });
const q = (id, s, d, extra) => Object.assign({ id, s: s || 'ac', med: 'en', std: null, d: d || 'easy', q: 'Q' + id, o: ['a', 'b', 'c', 'd'], a: 0 }, extra || {});

/* ── Dates ─────────────────────────────────────────────────────────── */
test('India date changes at midnight IST, not UTC', () => {
  const { CL } = load();
  assert.equal(CL.today(Date.parse('2026-12-06T18:29:59Z')), '2026-12-06');   // 23:59:59 IST
  assert.equal(CL.today(Date.parse('2026-12-06T18:30:00Z')), '2026-12-07');   // 00:00 IST
  assert.equal(CL.today(Date.parse('2026-12-31T19:00:00Z')), '2027-01-01');
});
test('dayAdd: month ends, year end, leap years', () => {
  const { CL } = load();
  assert.equal(CL.dayAdd('2026-12-31', 1), '2027-01-01');
  assert.equal(CL.dayAdd('2027-01-01', -1), '2026-12-31');
  assert.equal(CL.dayAdd('2028-02-28', 1), '2028-02-29');
  assert.equal(CL.dayAdd('2027-03-01', -1), '2027-02-28');
  assert.equal(CL.dayAdd('2026-12-06', -7), '2026-11-29');
});

/* ── Levels ────────────────────────────────────────────────────────── */
test('levels: L2 at 100 XP, L3 at 300, L4 at 600; matches step-by-step count for every XP to 200,000', () => {
  const { CL } = load();
  const L = (x) => CL.levelOf(x).level;
  assert.equal(L(0), 1); assert.equal(L(99), 1); assert.equal(L(100), 2); assert.equal(L(299), 2); assert.equal(L(300), 3); assert.equal(L(600), 4);
  assert.equal(L(-5), 1); assert.equal(L(NaN), 1);
  let lvl = 1;
  for (let xp = 0; xp <= 200000; xp++) {
    while (50 * (lvl + 1) * lvl <= xp) lvl++;
    const r = CL.levelOf(xp);
    if (r.level !== lvl || !(r.from <= xp && xp < r.to)) assert.fail('xp ' + xp + ': got ' + JSON.stringify(r) + ', want level ' + lvl);
  }
});

/* ── Answer checking ───────────────────────────────────────────────── */
test('answer check: right index; an option with the same text as the answer also counts; bad input is wrong', () => {
  const { CL } = load({ bank: false });
  const dup = q(380, 'ac', 'medium', { o: ['₹10,000', '₹11,111', '₹10,000', '₹1,000'], a: 0 });
  assert.equal(CL.isRight(dup, 0), true);
  assert.equal(CL.isRight(dup, 2), true, 'same text as the answer');
  assert.equal(CL.isRight(dup, 1), false);
  assert.equal(CL.isRight(dup, 4), false); assert.equal(CL.isRight(dup, -1), false);
  assert.equal(CL.isRight(dup, '0'), false); assert.equal(CL.isRight(dup, null), false); assert.equal(CL.isRight(null, 0), false);
});
test('every question in the English bank: 4 options, a valid answer, ids unique numbers within each Std', () => {
  const { CL, ctx } = load();
  const B = ctx.CL_BANK, ids = new Set();
  for (const x of B) {
    assert.ok(Number.isInteger(x.id) && x.id > 0 && !ids.has(x.std + '|' + x.id), 'id ' + x.id); ids.add(x.std + '|' + x.id);
    assert.equal(x.o.length, 4, 'options of ' + x.id);
    assert.ok(Number.isInteger(x.a) && x.a >= 0 && x.a < 4, 'answer of ' + x.id);
    assert.ok(CL.isRight(x, x.a));
    assert.ok(['ac', 'bs', 'ec', 'st'].includes(x.s) && CL.DIFF.includes(x.d) && x.med === 'en' && [11, 12].includes(x.std), 'fields of ' + x.id);
  }
  assert.equal(new Set(B.map((x) => x.id)).size, 2065, 'all 2065 v35 questions');
});

/* ── Recording answers, XP ─────────────────────────────────────────── */
test('XP by level; XP for a question only once a day; next day it pays again; wrong answers give 0', () => {
  const s = load({ bank: false }), { CL } = s;
  assert.equal(CL.recordAnswer(q(1, 'ac', 'easy'), true), 5);
  assert.equal(CL.recordAnswer(q(2, 'bs', 'medium'), true), 10);
  assert.equal(CL.recordAnswer(q(3, 'ec', 'hard'), true), 15);
  assert.equal(CL.recordAnswer(q(4, 'st', 'extreme'), true), 20);
  assert.equal(CL.recordAnswer(q(5, 'st', 'extreme'), false), 0);
  assert.equal(CL.recordAnswer(q(1, 'ac', 'easy'), true), 0, 'same question again today: no XP');
  const p = CL.state.progress;
  assert.equal(p.xp, 50); assert.equal(p.qs, 6); assert.equal(p.correct, 5);
  assert.equal(p.dayXp['2026-12-06'], 50); assert.equal(p.days['2026-12-06'], 6);
  assert.deepEqual(s.plain(p.subj.ac), { qs: 2, correct: 2 });
  assert.deepEqual(s.plain(p.diff.extreme), { qs: 2, correct: 1 });
  s.addDays(1);
  assert.equal(CL.recordAnswer(q(1, 'ac', 'easy'), true), 5, 'next day: XP again');
  assert.equal(CL.state.progress.dayXp['2026-12-07'], 5);
});
test('mistake book: wrong adds, right removes, no duplicates, kept to the last 300', () => {
  const s = load({ bank: false }), { CL } = s;
  CL.recordAnswer(q(1), false); CL.recordAnswer(q(2), false); CL.recordAnswer(q(1), false);
  assert.deepEqual(s.plain(CL.state.progress.mistakes), [2, 1]);
  CL.recordAnswer(q(2), true);
  assert.deepEqual(s.plain(CL.state.progress.mistakes), [1]);
  for (let i = 100; i < 500; i++) CL.recordAnswer(q(i), false);
  assert.equal(CL.state.progress.mistakes.length, 300);
  assert.equal(CL.state.progress.mistakes[299], 499);
});
test('seen list: no duplicates, latest last, kept to 1500; day history kept to 90 days', () => {
  const s = load({ bank: false }), { CL } = s;
  CL.recordAnswer(q(1), true); CL.recordAnswer(q(2), true); CL.recordAnswer(q(1), true);
  assert.deepEqual(s.plain(CL.state.progress.seen), [2, 1]);
  for (let i = 10; i < 1700; i++) CL.recordAnswer(q(i), true);
  assert.equal(CL.state.progress.seen.length, 1500);
  for (let d = 0; d < 120; d++) { s.addDays(1); CL.recordAnswer(q(1), true); }
  assert.equal(Object.keys(CL.state.progress.days).length, 90);
  assert.equal(Object.keys(CL.state.progress.dayXp).length, 90);
});
test('answers are saved on the phone straight away', () => {
  const s = load({ bank: false });
  s.CL.recordAnswer(q(1, 'ac', 'medium'), true);
  assert.equal(s.get('cl_progress').xp, 10);
  assert.ok(s.get('cl_progress').updatedAt > 0);
});

/* ── Streak ────────────────────────────────────────────────────────── */
test('streak: days in a row count up; many answers in one day count once; best streak kept', () => {
  const s = load({ bank: false }), { CL } = s;
  for (let d = 0; d < 4; d++) { CL.recordAnswer(q(1), true); CL.recordAnswer(q(2), false); s.addDays(1); }
  s.addDays(-1);
  assert.equal(CL.state.progress.streak, 4); assert.equal(CL.streakNow(), 4); assert.equal(CL.state.progress.bestStreak, 4);
});
test('streak: a missed day shows 0 at once, and the next answer starts again at 1', () => {
  const s = load({ bank: false }), { CL } = s;
  for (let d = 0; d < 5; d++) { CL.recordAnswer(q(1), true); s.addDays(1); }
  assert.equal(CL.streakNow(), 5, 'next morning: still 5 (can keep it today)');
  s.addDays(1);
  assert.equal(CL.streakNow(), 0, 'a whole day missed');
  CL.recordAnswer(q(1), true);
  assert.equal(CL.state.progress.streak, 1); assert.equal(CL.state.progress.bestStreak, 5);
});
test('streak across midnight in India: 23:59 and 00:01 IST are two days in a row', () => {
  const s = load({ bank: false, now: '2026-12-06T18:29:00Z' }), { CL } = s;
  CL.recordAnswer(q(1), true);
  s.setNow('2026-12-06T18:31:00Z');
  CL.recordAnswer(q(2), true);
  assert.equal(CL.state.progress.streak, 2);
  assert.deepEqual(Object.keys(CL.state.progress.days).sort(), ['2026-12-06', '2026-12-07']);
});
test('week dots run Monday to Sunday in India time', () => {
  const s = load({ bank: false, now: '2026-12-06T10:00:00Z' }), { CL } = s;   // Sunday 6 Dec
  CL.recordAnswer(q(1), true);
  s.setNow('2026-11-30T10:00:00Z'); CL.recordAnswer(q(2), true);              // Monday 30 Nov
  s.setNow('2026-11-29T10:00:00Z'); CL.recordAnswer(q(3), true);              // previous Sunday: not this week
  s.setNow('2026-12-06T10:00:00Z');
  assert.deepEqual(s.plain(CL.weekDots()), [true, false, false, false, false, false, true]);
});

/* ── Question pools ────────────────────────────────────────────────── */
test('pool: only the student\'s medium and Std (separate Std 11 / Std 12 banks); subject and level filters', () => {
  const s = load(), { CL, ctx } = s;
  CL.state.profile = profile('11');
  const p11 = CL.pool();
  assert.ok(p11.length > 0 && p11.every((x) => x.std === 11));
  CL.state.profile = profile('12');
  const p12 = CL.pool();
  assert.ok(p12.length > 0 && p12.every((x) => x.std === 12));
  assert.equal(p11.length + p12.length, ctx.CL_BANK.length);
  assert.equal(CL.byId(p12[0].id).std, 12, 'byId gives this Std\'s copy');
  assert.ok(CL.pool({ s: 'st', d: 'hard' }).every((x) => x.s === 'st' && x.d === 'hard'));
  CL.state.profile = profile('12', 'gu');
  assert.equal(CL.pool().length, 0, 'Gujarati medium never gets English questions');
});

/* ── Today's 10 ────────────────────────────────────────────────────── */
test("Today's 10: 10 questions for this Std, 3 easy / 4 medium / 2 hard / 1 extreme when all are new", () => {
  const s = load(), { CL } = s;
  CL.state.profile = profile('12'); CL.state.uid = 'u1';
  const set = CL.todaySet();
  assert.equal(set.ids.length, 10); assert.equal(new Set(set.ids).size, 10);
  const qs = set.ids.map(CL.byId);
  assert.ok(qs.every((x) => x.std === 12));
  const by = {}; qs.forEach((x) => { by[x.d] = (by[x.d] || 0) + 1; });
  assert.deepEqual(by, { easy: 3, medium: 4, hard: 2, extreme: 1 });
});
test("Today's 10: same set all day (even if the phone's copy is lost), new set tomorrow, different per student", () => {
  const s = load(), { CL } = s;
  CL.state.profile = profile('12'); CL.state.uid = 'u1';
  const a = s.plain(CL.todaySet().ids);
  s.ctx.localStorage.removeItem('cl_today10');
  assert.deepEqual(s.plain(CL.todaySet().ids), a, 'rebuilt the same');
  CL.state.uid = 'u2';
  assert.notDeepEqual(s.plain(CL.todaySet().ids), a, 'another student');
  CL.state.uid = 'u1'; s.addDays(1);
  assert.notDeepEqual(s.plain(CL.todaySet().ids), a, 'tomorrow');
});
test("Today's 10: questions already seen are picked only when no new ones are left", () => {
  const s = load(), { CL } = s;
  CL.state.profile = profile('12'); CL.state.uid = 'u1';
  const all = CL.pool().map((x) => x.id);
  CL.state.progress.seen = all.slice(0, all.length - 6);           // only 6 new questions left
  const set = CL.todaySet();
  const fresh = new Set(all.slice(-6));
  assert.equal(set.ids.filter((id) => fresh.has(id)).length, 6, 'all 6 new ones are in');
  assert.equal(set.ids.length, 10);
});
test("Today's 10: progress is by question; restarting or replaying doesn't count twice; left = not yet answered", () => {
  const s = load(), { CL } = s;
  CL.state.profile = profile('12'); CL.state.uid = 'u1';
  const ids = CL.todaySet().ids;
  CL.todayMark(ids[0]); CL.todayMark(ids[1]); CL.todayMark(ids[1]); CL.todayMark(999999);
  assert.equal(CL.todaySet().done, 2);
  assert.deepEqual(s.plain(CL.todayLeft().map((x) => x.id)), s.plain(ids.slice(2)), 'continues where the student stopped, same order');
  ids.forEach(CL.todayMark);
  assert.equal(CL.todaySet().done, 10);
  assert.equal(CL.todayLeft().length, 10, 'finished: can do the set again');
});
test("Today's 10: not built before the questions load; another student on the phone gets their own set", () => {
  const s = load(), { CL } = s;
  CL.state.profile = profile('12'); CL.state.uid = 'u1';
  CL.bankLoaded = {};
  assert.equal(CL.todaySet(), null);
  assert.equal(s.get('cl_today10'), undefined, 'an empty set is never saved');
  CL.bankLoaded = { 'en|12': true };
  const mine = CL.todaySet(); CL.todayMark(mine.ids[0]);
  CL.state.uid = 'u9';
  assert.equal(CL.todaySet().done, 0);
});
test("Today's 10: a set saved by the older app version (count only) still works", () => {
  const s = load(), { CL } = s;
  CL.state.profile = profile('12'); CL.state.uid = '';
  const ids = CL.pool().slice(0, 10).map((x) => x.id);
  s.ctx.localStorage.setItem('cl_today10', JSON.stringify({ day: '2026-12-06', med: 'en', std: '12', ids, done: 3 }));
  assert.equal(CL.todaySet().done, 3);
  assert.equal(CL.todayLeft()[0].id, ids[3]);
});

/* ── Cleaning stored data ──────────────────────────────────────────── */
test('broken or tampered progress is cleaned: no negatives, correct ≤ attempted, bad dates and ids dropped', () => {
  const { CL } = load({ bank: false });
  const p = CL.cleanProgress({ xp: '-50', qs: 10, correct: 99, streak: 3.7, lastDay: 'yesterday', subj: { ac: { qs: 5, correct: 9 }, x: 5 },
    days: { '2026-12-01': 4, 'bad': 9 }, mistakes: { 0: 4, 1: 'x', 2: -2 }, seen: [1, 2.5, 3], recent: [null, { at: 1, n: 2, right: 1 }] });
  assert.equal(p.xp, 0); assert.equal(p.correct, 10); assert.equal(p.streak, 3); assert.equal(p.lastDay, '');
  assert.equal(p.subj.ac.correct, 5); assert.equal(p.subj.x, undefined);
  assert.deepEqual(Object.keys(p.days), ['2026-12-01']);
  assert.deepEqual(Array.from(p.mistakes), [4]); assert.deepEqual(Array.from(p.seen), [1, 3]); assert.equal(p.recent.length, 1);
  assert.equal(CL.cleanProgress(null).xp, 0);
});

/* ── Sync ──────────────────────────────────────────────────────────── */
test('sync in: larger totals win; later practice day decides the streak; seen lists joined', () => {
  const s = load({ bank: false }), { CL } = s;
  Object.assign(CL.state.progress, { xp: 100, qs: 20, correct: 15, streak: 2, lastDay: '2026-12-05', subj: { ac: { qs: 20, correct: 15 } }, seen: [1, 2], updatedAt: 1000 });
  CL.syncIn({ xp: 80, qs: 30, correct: 20, streak: 6, lastDay: '2026-12-06', subj: { ac: { qs: 10, correct: 9 }, st: { qs: 10, correct: 5 } }, seen: [2, 3], days: { '2026-12-06': 4 }, updatedAt: 500 });
  const p = s.plain(CL.state.progress);
  assert.equal(p.xp, 100); assert.equal(p.qs, 30); assert.equal(p.correct, 20);
  assert.equal(p.streak, 6); assert.equal(p.lastDay, '2026-12-06'); assert.equal(p.bestStreak, 6);
  assert.deepEqual(p.subj, { ac: { qs: 20, correct: 15 }, st: { qs: 10, correct: 5 } });
  assert.deepEqual(p.seen.sort(), [1, 2, 3]);
  assert.equal(p.days['2026-12-06'], 4);
});
test('sync in: mistake book comes from the copy changed last (a fixed mistake does not come back)', () => {
  const s = load({ bank: false }), { CL } = s;
  CL.recordAnswer(q(7), false); CL.recordAnswer(q(7), true);         // fixed on this phone just now
  CL.syncIn({ xp: 0, qs: 1, correct: 0, mistakes: [7], updatedAt: Date.parse('2026-12-01') });
  assert.deepEqual(s.plain(CL.state.progress.mistakes), []);
  CL.syncIn({ xp: 0, qs: 1, correct: 0, mistakes: [7, 8], updatedAt: Date.parse('2026-12-07') });   // newer, from another phone
  assert.deepEqual(s.plain(CL.state.progress.mistakes), [7, 8]);
  assert.equal(CL.syncIn(null), false);
});
test('save body: every field the database rules allow and nothing else; last 30 days; numbers cleaned', () => {
  const s = load({ bank: false }), { CL } = s;
  for (let d = 0; d < 40; d++) { CL.recordAnswer(q(d + 1, 'bs', 'hard'), d % 3 !== 0); s.addDays(1); }
  CL.state.progress.recent = [{ at: 5, kind: 'today', label: 'x'.repeat(90), n: 10, right: 7, xp: 40 }];
  const b = s.plain(CL.progressBody());
  assert.deepEqual(Object.keys(b).sort(), ['bestStreak', 'correct', 'dayXp', 'days', 'diff', 'lastDay', 'mistakes', 'qs', 'recent', 'seen', 'sessions', 'streak', 'subj', 'updatedAt', 'xp']);
  assert.equal(Object.keys(b.days).length, 30); assert.equal(Object.keys(b.dayXp).length, 30);
  assert.equal(b.recent[0].label.length, 40);
  assert.ok(b.correct <= b.qs);
});
test('saving: success clears "unsaved"; a refused save stays unsaved and is retried; offline does not try', async () => {
  let status = 401;
  const s = load({ bank: false, fetch: async () => ({ ok: status === 200, status, json: async () => ({}) }) }), { CL } = s;
  CL.user = () => ({ uid: 'u1', getIdToken: async () => 'tok' });
  CL.state.profile = { name: '', std: '12', medium: 'en' };
  CL.recordAnswer(q(1), true); CL.syncOut();
  await s.runTimers();
  assert.equal(s.get('cl_dirty'), true); assert.match(CL.state.syncError, /401/);
  status = 200;
  assert.equal(await CL.syncFlush(), true);
  assert.equal(s.get('cl_dirty'), false); assert.equal(CL.state.syncError, null);
  const lb = s.calls.filter((c) => /leaderboard\/12\/u1/.test(c.url)).pop();
  assert.equal(JSON.parse(lb.init.body).name, 'Student', 'empty name → "Student"');
  const put = s.calls.filter((c) => /accounts\/u1\/progress/.test(c.url)).pop();
  assert.deepEqual(JSON.parse(put.init.body).updatedAt, { '.sv': 'timestamp' }, 'time stamped by the database');
  const n = s.calls.length;
  s.ctx.navigator.onLine = false; CL.syncOut(true); await s.runTimers();
  assert.equal(s.calls.length, n);
  assert.equal(await CL.syncFlush(), false, 'still unsaved');
});

/* ── Phone storage ─────────────────────────────────────────────────── */
test('sign-out / another student: everything of the student is removed from the phone, screen settings stay', () => {
  const s = load({ bank: false }), { CL } = s;
  CL.state.profile = profile(); CL.state.uid = 'u1'; CL.save();
  CL.recordAnswer(q(1), false);
  ['cl_today10', 'cl_pattern', 'cl_notice_seen', 'cl_dirty', 'cl_uid'].forEach((k) => s.ctx.localStorage.setItem(k, '1'));
  CL.resetUser();
  for (const k of CL.USER_KEYS) assert.equal(s.get(k), undefined, k);
  assert.ok(s.get('cl_ui'));
  assert.equal(CL.state.progress.qs, 0); assert.equal(CL.state.profile, null);
});
test('v35 progress on the phone is brought over once (OCM → BS, SPCC dropped)', () => {
  const old = { name: 'Meera', class: '11', medium: 'gu', xp: 300, streak: 2, bestStreak: 8, qs: 50, totalCorrect: 40, totalSessions: 5,
    subjectStats: { oc: { qs: 10, correct: 9 }, sp: { qs: 5, correct: 5 } } };
  const s = load({ bank: false, storage: { commercelab_v2: JSON.stringify(old) } }), { CL } = s;
  assert.equal(CL.importV35Local(), true);
  const p = s.plain(CL.state.progress);
  assert.equal(p.xp, 300); assert.equal(p.correct, 40); assert.deepEqual(p.subj, { bs: { qs: 10, correct: 9 } });
  assert.deepEqual(s.plain(CL.state.pendingProfile), { name: 'Meera', std: '11', medium: 'gu', city: '' });
  assert.equal(CL.importV35Local(), false, 'only once');
});

/* ── Option engine ─────────────────────────────────────────────────── */
test('options: every order keeps all options, and the answer is still found by its index', () => {
  const { CL } = load();
  for (let i = 0; i < 200; i++) {
    const x = q(i, 'ac', 'easy', { a: i % 4 }), ord = CL.optOrder(x);
    assert.deepEqual(ord.slice().sort(), [0, 1, 2, 3]);
    assert.ok(CL.isRight(x, ord[ord.indexOf(x.a)]));
  }
});
test('options: "All of the above" / Gujarati "ઉપરના બધા" stay last; letter references are never moved', () => {
  const { CL } = load();
  const all = q(1, 'ac', 'easy', { o: ['x', 'y', 'z', 'All of the above'], a: 3 });
  const gu = q(2, 'ac', 'easy', { o: ['x', 'y', 'z', 'ઉપરના બધા'], a: 0 });
  const ref = q(3, 'ac', 'easy', { o: ['x', 'y', 'Both (a) and (b)', 'z'], a: 2 });
  const sol = q(4, 'ac', 'easy', { sol: 'Answer is (c) because…', a: 2 });
  for (let i = 0; i < 50; i++) {
    assert.equal(CL.optOrder(all)[3], 3);
    assert.equal(CL.optOrder(gu)[3], 3);
    assert.deepEqual(CL.optOrder(ref), [0, 1, 2, 3]);
    assert.deepEqual(CL.optOrder(sol), [0, 1, 2, 3]);
  }
});
test('options: answers spread evenly over A–D in a quiz, and never at the same letter as last time', () => {
  const { CL } = load();
  const list = Array.from({ length: 40 }, (_, i) => q(i + 1, 'ac', 'easy', { a: 0 }));
  const first = CL.quizOrders(list), count = [0, 0, 0, 0];
  first.forEach((o, i) => count[o.indexOf(list[i].a)]++);
  assert.deepEqual(count, [10, 10, 10, 10]);
  const again = CL.quizOrders(list);
  again.forEach((o, i) => assert.notEqual(o.indexOf(list[i].a), first[i].indexOf(list[i].a)));
});
