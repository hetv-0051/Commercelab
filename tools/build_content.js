/* Builds textbook content from content/<medium>/<subject><std>.txt (format described at the top of each file):
     data/questions/<medium>/<std>/<subject>-tb.js   textbook MCQs (question bank; src "textbook", chapter number)
     data/notes/<medium>/<std>/<subject>.js          chapters (syllabus), Section B questions with answers, diagrams
   and lists them in data/questions/manifest.js. Question ids: <std><chapter 2 digits><number 2 digits>
   (120105 = Std 12, chapter 1, MCQ 5), plus 200000 for Accountancy, 400000 Economics, 600000 Statistics (OCM 0);
   Gujarati medium adds 1000000.  Run: node tools/build_content.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SUBJ = ['ac', 'bs', 'ec', 'st'];
const ID_BASE = { bs: 0, ac: 200000, ec: 400000, st: 600000 };   // keeps textbook ids of different subjects apart

function parse(file) {
  const out = { chapters: [], abbr: [] };
  let ch = null, dg = null;
  fs.readFileSync(file, 'utf8').split('\n').forEach((raw, i) => {
    const at = path.basename(file) + ':' + (i + 1) + ' ';
    if (!raw.trim() || raw.startsWith('#')) return;
    if (dg && /^ {2}/.test(raw)) { const depth = (raw.match(/^ */)[0].length / 2) - 1; dg.lines.push([depth, raw.trim()]); return; }
    dg = null;
    let [tag, ...rest] = raw.split(' '), body = rest.join(' ').trim();
    // "Q#n ..." keeps the textbook's own exercise number n, so the same question gets the same id in
    // both mediums even when one edition drops or adds a question
    let num = 0;
    if (/^Q#\d+$/.test(tag)) { num = +tag.slice(2); tag = 'Q'; }
    if (tag === 'A') {                       // abbreviation (for the whole subject)
      const k = body.indexOf(' = ');
      if (k < 0) throw new Error(at + 'A needs: short form = full form');
      out.abbr.push([body.slice(0, k).trim(), body.slice(k + 3).trim()]); return;
    }
    if (tag === 'CH') {
      // CH n | title | page | part | marks   (marks = chapter weightage from the official GSEB blueprint; leave empty if unknown)
      const [n, title, page, part, marks] = body.split('|').map((x) => x.trim());
      ch = { n: +n, t: title, page: +page || null, part: +part || null, topics: [], formulas: [], mcq: [], secB: [], diagrams: [] };
      if (+marks) ch.marks = +marks;
      if (!ch.n) throw new Error(at + 'chapter number');
      out.chapters.push(ch); return;
    }
    if (!ch) throw new Error(at + 'line before the first CH');
    if (tag === 'T') { const most = body.startsWith('* '); ch.topics.push(most ? [body.slice(2), 1] : [body, 0]); return; }
    if (tag === 'F') {
      const k = body.indexOf(' = ');
      if (k < 0) throw new Error(at + 'F needs: name = formula');
      ch.formulas.push([body.slice(0, k).trim(), body.slice(k + 3).trim()]); return;
    }
    if (tag === 'Q') {
      // "\|" inside a question or option is a literal bar (e.g. modulus |x − 3|); the answer letter may be a–d or A–D
      const p = body.split(/(?<!\\)\|/).map((x) => x.replace(/\\\|/g, '|').trim());
      if (p.length === 6) p[5] = p[5].toUpperCase();
      if (p.length !== 6 || !/^[ABCD]$/.test(p[5]) || p.slice(0, 5).some((x) => !x)) throw new Error(at + 'Q needs: question | A | B | C | D | answer letter');
      const n = num || (ch.mcq.length ? ch.mcq[ch.mcq.length - 1].n + 1 : 1);
      if (ch.mcq.some((m) => m.n === n)) throw new Error(at + 'MCQ number ' + n + ' used twice in this chapter');
      ch.mcq.push({ n, q: p[0], o: p.slice(1, 5), a: 'ABCD'.indexOf(p[5]) }); return;
    }
    if (tag === 'B') {
      const k = body.indexOf(' = ');      // "B question" alone: the textbook gives no answer, so none is shown
      ch.secB.push(k < 0 ? [body.trim(), ''] : [body.slice(0, k).trim(), body.slice(k + 3).trim()]); return;
    }
    if (tag === 'D') {                       // D kind | title | [most]   or   D img | title | img/textbook/x.png | [most]
      const [kind, title, ...more] = body.split('|').map((x) => x.trim());
      if (!['tree', 'pyramid', 'pillars', 'matrix', 'hub', 'flow', 'img'].includes(kind)) throw new Error(at + 'diagram kind ' + kind);
      dg = { kind, title, lines: [] };
      if (kind === 'img') {
        dg.src = more.shift();
        if (!dg.src || !fs.existsSync(path.join(ROOT, dg.src))) throw new Error(at + 'image not found: ' + dg.src);
      }
      if (more.includes('most')) dg.most = 1;
      ch.diagrams.push(dg); if (kind === 'img') dg = null; return;
    }
    throw new Error(at + 'unknown line: ' + raw);
  });
  return out;
}

const bankFiles = {}, noteFiles = { en: { 11: [], 12: [] }, gu: { 11: [], 12: [] } };
const manifestPath = path.join(ROOT, 'data/questions/manifest.js');
const ctx = {}; new Function('window', fs.readFileSync(manifestPath, 'utf8'))(ctx);
for (const med of ['en', 'gu']) { bankFiles[med] = {}; for (const std of [11, 12]) bankFiles[med][std] = (((ctx.CL_BANK_FILES || {})[med] || {})[std] || []).filter((f) => !/-tb$/.test(f)); }

for (const med of ['en', 'gu']) {
  const dir = path.join(ROOT, 'content', med);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => /^[a-z]{2}1[12]\.txt$/.test(x)).sort()) {
    const s = f.slice(0, 2), std = +f.slice(2, 4);
    if (!SUBJ.includes(s)) throw new Error(f + ': unknown subject');
    const data = parse(path.join(dir, f));
    const qs = [];
    for (const ch of data.chapters) ch.mcq.forEach((m) => {
      qs.push({ id: (med === 'gu' ? 1000000 : 0) + ID_BASE[s] + Number(String(std) + String(ch.n).padStart(2, '0') + String(m.n).padStart(2, '0')), s, med, std, sec: 'A', d: 'medium', q: m.q, o: m.o, a: m.a, src: 'textbook', ch: ch.n, imp: true });
    });
    const name = s + '-tb';
    fs.mkdirSync(path.join(ROOT, 'data/questions', med, String(std)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'data/questions', med, String(std), name + '.js'),
      '/* Textbook MCQs: ' + s + ' Std ' + std + ', ' + med + ' medium. Generated by tools/build_content.js from content/' + med + '/' + f + ' (edit that file). */\n' +
      'window.CL_BANK = window.CL_BANK || [];\nwindow.CL_BANK.push(\n' + qs.map((q) => JSON.stringify(q)).join(',\n') + '\n);\n');
    bankFiles[med][std].push(name);
    const notes = { s, std, med, abbr: data.abbr, chapters: data.chapters.map((c) => ({ n: c.n, t: c.t, page: c.page, part: c.part, topics: c.topics, formulas: c.formulas, mcq: c.mcq.length, secB: c.secB, diagrams: c.diagrams })) };
    fs.mkdirSync(path.join(ROOT, 'data/notes', med, String(std)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'data/notes', med, String(std), s + '.js'),
      '/* Notes and syllabus: ' + s + ' Std ' + std + ', ' + med + ' medium. Generated by tools/build_content.js from content/' + med + '/' + f + ' (edit that file). */\n' +
      'window.CL_NOTES = window.CL_NOTES || {};\nwindow.CL_NOTES[' + JSON.stringify(med + '|' + s + '|' + std) + '] = ' + JSON.stringify(notes) + ';\n');
    noteFiles[med][std].push(s);
    console.log(med + '/' + f + ': ' + data.chapters.length + ' chapters, ' + qs.length + ' MCQs, ' +
      data.chapters.reduce((a, c) => a + c.secB.length, 0) + ' Section B, ' + data.chapters.reduce((a, c) => a + c.diagrams.length, 0) + ' diagrams, ' +
      data.chapters.reduce((a, c) => a + c.topics.length, 0) + ' topics, ' + data.abbr.length + ' abbreviations');
  }
}
fs.writeFileSync(manifestPath, '/* Question bank and notes files per medium and Std (loaded by cl-bank.js). Banks from tools/extract_v35.js; textbook\n   files (-tb) and notes from tools/build_content.js. */\nwindow.CL_BANK_FILES = ' +
  JSON.stringify(bankFiles) + ';\nwindow.CL_NOTE_FILES = ' + JSON.stringify(noteFiles) + ';\n');
