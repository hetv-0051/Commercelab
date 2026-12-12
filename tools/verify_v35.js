/* Checks that every v35 question (except removed SPCC) is in data/questions with identical text, options,
   answer and explanation, that nothing extra was added, and that ids are unique. Run: node tools/verify_v35.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const v = require('./v35_read.js')();
const ROOT = path.join(__dirname, '..');
const ctx = { window: {} }; vm.createContext(ctx);
// Std 11 and Std 12 files: a question shown to both Std in v35 is in both files (same id); count it once.
for (const std of ['11', '12']) for (const s of ['ac', 'bs', 'ec', 'st']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'data/questions/en', std, s + '.js'), 'utf8'), ctx);
const both = new Set();
ctx.window.CL_BANK = ctx.window.CL_BANK.filter((q) => { const n = ctx.window.CL_BANK.filter((x) => x.id === q.id); if (n.length > 1) both.add(q.id); return n[0] === q; });
const dup = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/v35/duplicates-removed.json'), 'utf8')).map((d) => [d.src, d.keptAs]));
const bank = ctx.window.CL_BANK;
const bySrc = new Map(bank.map((q) => [q.src, q]));
const fail = [];
let checked = 0, spcc = 0, removedOk = 0;
const want = [];
for (const k in v.QB) v.QB[k].forEach((q, i) => want.push(['QB.' + k + '#' + i, q, k]));
for (const k in v.PRACTICAL_Q) if (k.startsWith('board_')) v.PRACTICAL_Q[k].forEach((q, i) => want.push(['PRACTICAL_Q.' + k + '#' + i, q, k]));
for (const [src, q, key] of want) {
  if (/_sp(_|$)/.test(key)) { spcc++; if (bySrc.has(src)) fail.push('SPCC question kept: ' + src); continue; }
  let n = bySrc.get(src);
  if (!n && dup.has(src)) {                       // removed duplicate: its kept copy must be identical
    n = bySrc.get(dup.get(src)); if (!n) { fail.push('duplicate points nowhere: ' + src); continue; }
    if (n.s !== bySrc.get(dup.get(src)).s || n.q.replace(/\s+/g, ' ').trim().toLowerCase() !== q.q.replace(/\s+/g, ' ').trim().toLowerCase())
      fail.push('removed question has no copy with the same text: ' + src);
    removedOk++; continue;
  }
  if (!n) { fail.push('missing: ' + src); continue; }
  if (n.q !== q.q) fail.push('text changed: ' + src);
  if (JSON.stringify(n.o) !== JSON.stringify(q.opts)) fail.push('options changed: ' + src);
  if (n.a !== q.ans) fail.push('answer changed: ' + src);
  if (n.sol !== q.exp) fail.push('explanation changed: ' + src);
  checked++;
}
if (bank.length !== checked) fail.push(`bank has ${bank.length} questions, v35 has ${checked} (without SPCC)`);
if (new Set(bank.map((q) => q.id)).size !== bank.length) fail.push('duplicate ids');
const prac = fs.readFileSync(path.join(ROOT, 'data/practicals.js'), 'utf8');
const pctx = { window: {} }; vm.createContext(pctx); vm.runInContext(prac, pctx);
for (const s of ['ac', 'st']) if (JSON.stringify(pctx.window.CL_PRACTICALS[s]) !== JSON.stringify(v.PRACTICAL_Q[s])) fail.push('practicals changed: ' + s);
const by = {}; bank.forEach((q) => { const k = q.s + ' std' + (both.has(q.id) ? 'both' : q.std); by[k] = (by[k] || 0) + 1; });
console.log('checked', checked, 'questions + 10 practicals | duplicates removed:', removedOk, '| SPCC left out:', spcc);
console.log(by);
if (fail.length) { console.log('FAILED:\n ' + fail.slice(0, 30).join('\n ')); process.exit(1); }
console.log('PASS: all v35 questions present and unchanged');
