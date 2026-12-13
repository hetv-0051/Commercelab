/* Builds the website into dist/ (what Netlify publishes). Only the files listed below are copied, so tools, the
   v35 archive, backend code and notes never end up on the public site.

   Use another Firebase project (e.g. a test copy on a different account) without editing any code: set
     CL_FIREBASE_CONFIG = the web app config from Firebase console → Project settings → Your apps
   It may be pasted as JSON or straight from the console ({ apiKey: "...", authDomain: "...", ... }).
   The config in dist/cl-config.js and the allowed hosts in the pages' security policy are swapped to match.

   node tools/build_site.js            → dist/ */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'dist');

const FILES = ['index.html', 'admin.html', 'offline.html', 'manifest.json', 'sw.js', 'styles.css', 'admin.css',
  'app.js', 'admin.js', 'cl-config.js', 'cl-i18n.js', 'cl-tips.js', 'cl-store.js', 'cl-bank.js', 'cl-xp.js', 'cl-sync.js',
  'cl-auth.js', 'cl-quiz.js', 'cl-ui.js', 'cl-notes.js', 'data/practicals.js'];
const DIRS = ['data/questions', 'data/notes', 'vendor', 'img', 'icons'];
const SKIP = /(^|\/)(\.|node_modules)|logo-master\.png$/;

function copy(rel) {
  const src = path.join(ROOT, rel), dst = path.join(OUT, rel);
  if (fs.statSync(src).isDirectory()) { for (const f of fs.readdirSync(src)) copy(rel + '/' + f); return; }
  if (SKIP.test(rel)) return;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  out.push(rel);
}

/** Reads a Firebase web config pasted as JSON or as the console's JS object. */
function parseConfig(text) {
  text = String(text).trim();
  try { return JSON.parse(text); } catch (e) { /* not JSON: read key: "value" pairs */ }
  const cfg = {};
  for (const m of text.matchAll(/([A-Za-z]+)\s*:\s*["']([^"']+)["']/g)) cfg[m[1]] = m[2];
  return cfg;
}

const out = [];
fs.rmSync(OUT, { recursive: true, force: true });
for (const f of FILES.concat(DIRS)) copy(f);

// Default config, as written in cl-config.js
const sandbox = { window: {} }; sandbox.window.CL = {}; sandbox.CL = sandbox.window.CL;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'cl-config.js'), 'utf8'), sandbox);
const base = sandbox.CL.firebase;

if (process.env.CL_FIREBASE_CONFIG) {
  const cfg = parseConfig(process.env.CL_FIREBASE_CONFIG);
  for (const k of ['apiKey', 'authDomain', 'projectId', 'appId']) if (!cfg[k]) throw new Error('CL_FIREBASE_CONFIG is missing ' + k);
  if (!cfg.databaseURL) cfg.databaseURL = 'https://' + cfg.projectId + '-default-rtdb.firebaseio.com';
  const keep = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const body = keep.filter((k) => cfg[k]).map((k) => '  ' + k + ': ' + JSON.stringify(cfg[k])).join(',\n');
  const p = path.join(OUT, 'cl-config.js');
  const src = fs.readFileSync(p, 'utf8').replace(/CL\.firebase = \{[\s\S]*?\n\};/, 'CL.firebase = {\n' + body + '\n};');
  if (!src.includes(JSON.stringify(cfg.apiKey))) throw new Error('Could not replace CL.firebase in cl-config.js');
  fs.writeFileSync(p, src);
  const host = (u) => new URL(u).host;
  for (const page of ['index.html', 'admin.html']) {
    const f = path.join(OUT, page);
    let html = fs.readFileSync(f, 'utf8');
    html = html.split(host(base.databaseURL)).join(host(cfg.databaseURL)).split(base.authDomain).join(cfg.authDomain);
    fs.writeFileSync(f, html);
  }
  console.log('Firebase project: ' + cfg.projectId + ' (from CL_FIREBASE_CONFIG)');
} else console.log('Firebase project: ' + base.projectId + ' (default)');

// Offline cache: list the files and give the cache a name that changes whenever any file changes.
const hash = crypto.createHash('sha256');
for (const rel of out.sort()) hash.update(rel).update(fs.readFileSync(path.join(OUT, rel)));
const shell = out.filter((r) => r !== 'sw.js' && r !== 'admin.html' && r !== 'admin.js' && r !== 'admin.css' && !/^icons\/(maskable|apple)/.test(r));
const swPath = path.join(OUT, 'sw.js');
fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8')
  .replace("'__BUILD__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
  .replace('[/*__FILES__*/]', JSON.stringify(shell.map((r) => '/' + r))));
console.log('dist/: ' + out.length + ' files');
