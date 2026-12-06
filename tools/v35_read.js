/* Reads the data banks out of archive/CommerceLab_v35.html exactly as written (before v35's runtime tagging).
   Used by extract_v35.js and verify_v35.js. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function readV35(file) {
  file = file || path.join(__dirname, '..', 'archive', 'CommerceLab_v35.html');
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((l) => l.startsWith('// COMMERCELAB — FULL APP LOGIC'));
  const end = lines.findIndex((l) => l.startsWith('window.QB = QB;'));
  if (start < 0 || end < 0) throw new Error('v35 data section not found');
  // Notes live further down; take them as source text and evaluate them alone.
  const src = lines.join('\n');
  const literal = (name) => {
    const i = src.indexOf('const ' + name + ' = ');
    let j = src.indexOf('=', i) + 1, d = 0, q = null, k;
    while (src[j] === ' ') j++;
    for (k = j; k < src.length; k++) {
      const c = src[k];
      if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '{' || c === '[') d++; else if ((c === '}' || c === ']') && --d === 0) break;
    }
    return vm.runInNewContext('(' + src.slice(j, k + 1) + ')');
  };
  const code = lines.slice(start, end + 1).join('\n') +
    '\n;globalThis.__o = JSON.parse(JSON.stringify({QB, PRACTICAL_Q, SUBJECTS_C11, SUBJECTS_C12}));';
  const px = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : px), apply: () => px, construct: () => px, set: () => true });
  const ctx = { console: { log() {}, warn() {}, error() {} }, document: px, localStorage: { getItem: () => null, setItem() {} },
    navigator: px, setTimeout() {}, setInterval() {}, addEventListener() {}, location: px, history: px,
    matchMedia: () => px, fetch: () => new Promise(() => {}), screen: px, performance: { now: () => 0 } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(code, ctx);
  const o = ctx.__o;
  o.NOTES_DATA = literal('NOTES_DATA'); o.NOTES_TREE = literal('NOTES_TREE');
  return o;
};
