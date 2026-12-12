/* Checks every question bank listed in data/questions/manifest.js (English and Gujarati).
   Errors (exit 1): missing or wrong fields, answer not one of the options, a file in the wrong medium folder,
   an id used twice for different questions (ids are unique across both mediums: Gujarati-medium ids start at 1000001;
   a question in both the Std 11 and Std 12 files keeps one id and must be the same question), a question whose std
   does not match its folder (Std 11 and Std 12 banks are separate: data/questions/<medium>/<std>/).
   Warnings: two options with the same text (the app accepts either, but the question should be fixed).
   Run: node tools/check_banks.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'data/questions/manifest.js'), 'utf8'), ctx);
const files = ctx.CL_BANK_FILES || {};
const SUBJ = ['ac', 'bs', 'ec', 'st'], DIFF = ['easy', 'medium', 'hard', 'extreme'];
const ID_RANGE = { en: [1, 999999], gu: [1000001, 1999999] };
const errors = [], warnings = [], ids = new Map();
let total = 0;
const same = (a, b) => a.q === b.q && JSON.stringify(a.o) === JSON.stringify(b.o) && a.a === b.a && a.s === b.s;
for (const med of Object.keys(files)) for (const std of Object.keys(files[med])) {
  const seenHere = new Set();
  for (const s of files[med][std]) {
    const rel = 'data/questions/' + med + '/' + std + '/' + s + '.js';
    ctx.CL_BANK = [];
    try { vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel }); } catch (e) { errors.push(rel + ': ' + e.message); continue; }
    for (const q of ctx.CL_BANK) {
      total++;
      const at = rel + ' id ' + q.id + ': ';
      if (!Number.isInteger(q.id) || q.id < ID_RANGE[med][0] || q.id > ID_RANGE[med][1]) errors.push(at + 'id must be a whole number from ' + ID_RANGE[med].join(' to '));
      if (seenHere.has(q.id)) errors.push(at + 'id used twice in Std ' + std);
      seenHere.add(q.id);
      if (ids.has(q.id) && !same(ids.get(q.id).q, q)) errors.push(at + 'id also used for a different question in ' + ids.get(q.id).rel);
      if (!ids.has(q.id)) ids.set(q.id, { rel, q });
      if (String(q.std) !== std) errors.push(at + 'std ' + q.std + ' but the file is in ' + std + '/');
      if (q.med !== med) errors.push(at + 'med is "' + q.med + '" but the file is in ' + med + '/');
      if (q.s !== s.split('-')[0] || !SUBJ.includes(q.s)) errors.push(at + 'subject "' + q.s + '" (file ' + s + ')');
      if (/-tb$/.test(s) && (q.src !== 'textbook' || !Number.isInteger(q.ch))) errors.push(at + 'textbook question needs src and ch');
      if (!DIFF.includes(q.d)) errors.push(at + 'level "' + q.d + '"');
      if (typeof q.q !== 'string' || !q.q.trim()) errors.push(at + 'question text missing');
      if (!Array.isArray(q.o) || q.o.length !== 4 || q.o.some((x) => typeof x !== 'string' || !x.trim())) errors.push(at + 'needs 4 options with text');
      else {
        if (!Number.isInteger(q.a) || q.a < 0 || q.a > 3) errors.push(at + 'answer must be 0–3');
        const t = q.o.map((x) => x.trim());
        if (new Set(t).size !== t.length) warnings.push(at + 'two options have the same text: ' + JSON.stringify(q.o));
      }
    }
  }
}
for (const w of warnings) console.log('WARN  ' + w);
for (const e of errors) console.log('ERROR ' + e);
console.log('checked ' + total + ' questions in ' + Object.keys(files).map((m) => m + ' (' + Object.keys(files[m]).map((st) => 'Std ' + st + ': ' + files[m][st].length + ' files').join(', ') + ')').join('; ') +
  ' → ' + (errors.length ? 'FAIL (' + errors.length + ' errors)' : 'PASS') + (warnings.length ? ', ' + warnings.length + ' warning(s)' : ''));
process.exit(errors.length ? 1 : 0);
