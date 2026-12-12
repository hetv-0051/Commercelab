/* Loads the app's engine files (the same files the browser runs) into a sandbox with a clock the test controls,
   a phone storage, and a fake network. Used by tests/engine.test.js and tests/rules.test.js. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ENGINE = ['cl-config.js', 'cl-store.js', 'cl-bank.js', 'cl-xp.js', 'cl-sync.js'];
const BANK = ['11', '12'].flatMap((std) => ['ac', 'bs', 'ec', 'st'].map((s) => 'data/questions/en/' + std + '/' + s + '.js'));

/** opts: now (ms or ISO), storage (object of saved keys), fetch (async (url, init) => {ok,status,json}), bank (array) */
function load(opts) {
  const o = opts || {};
  let now = typeof o.now === 'string' ? Date.parse(o.now) : (o.now || Date.parse('2026-12-06T06:00:00Z'));
  const store = Object.assign({}, o.storage || {});
  const calls = [];
  class FakeDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(now); }
    static now() { return now; }
  }
  const noop = () => {};
  const ctx = {
    console, Promise, JSON, Math, Object, Array, Set, Map, Number, String, Error, RegExp, Symbol, encodeURIComponent, URL,
    Date: FakeDate, setTimeout: (f) => { ctx.__timers.push(f); return ctx.__timers.length; }, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    __timers: [],
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    navigator: { onLine: o.onLine !== false },
    document: { addEventListener: noop, createElement: () => ({}), head: { appendChild: noop }, visibilityState: 'visible' },
    fetch: async (url, init) => { calls.push({ url, init }); return o.fetch ? o.fetch(url, init) : { ok: true, status: 200, json: async () => ({}) }; }
  };
  ctx.window = ctx; ctx.addEventListener = noop;
  vm.createContext(ctx);
  for (const f of ENGINE) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  if (o.bank !== false) {
    if (Array.isArray(o.bank)) ctx.CL_BANK = o.bank;
    else for (const f of BANK) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
    ctx.CL_BANK_FILES = { en: { 11: ['ac', 'bs', 'ec', 'st'], 12: ['ac', 'bs', 'ec', 'st'] }, gu: { 11: [], 12: [] } };
    ctx.CL.bankLoaded = { 'en|11': true, 'en|12': true };
  }
  const CL = ctx.CL;
  return {
    CL, ctx, store, calls,
    setNow(t) { now = typeof t === 'string' ? Date.parse(t) : t; },
    addDays(n) { now += n * 864e5; },
    /** Data passed out of the sandbox, as plain objects (so deepEqual works across the boundary). */
    plain: (v) => JSON.parse(JSON.stringify(v)),
    get: (k) => (k in store ? JSON.parse(store[k]) : undefined),
    runTimers: async () => { const t = ctx.__timers.splice(0); for (const f of t) await f(); }
  };
}
module.exports = { load, ROOT };
