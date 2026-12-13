'use strict';
/** Firebase Admin set-up shared by server.js and netlify-handler.js.
 *  Credentials: FIREBASE_SERVICE_ACCOUNT_JSON (whole JSON), or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (+ FIREBASE_PROJECT_ID).
 *  Database: FIREBASE_DB_URL; if missing, the project's default (us-central1) database URL is used.
 *  Never commit these; set them in the hosting's environment variables or a local .env that git ignores. */
const admin = require('firebase-admin');
const PROJECT_DEFAULT = 'commercelab-2269';

/** Values pasted into a hosting dashboard often keep the quotes from the JSON file or turn line breaks into "\n". */
const unquote = (v) => String(v || '').trim().replace(/^"([\s\S]*)",?$/, '$1').trim();
function cleanKey(v) {
  let k = unquote(v).replace(/\\n/g, '\n').replace(/\r/g, '');
  if (!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(k)) throw new Error('FIREBASE_PRIVATE_KEY does not look like a private key: copy the whole "private_key" value, from -----BEGIN PRIVATE KEY----- to -----END PRIVATE KEY-----');
  // A key pasted on one line with spaces instead of line breaks: rebuild the PEM lines.
  const m = /-----BEGIN ([A-Z ]*)PRIVATE KEY-----([\s\S]*?)-----END [A-Z ]*PRIVATE KEY-----/.exec(k);
  const body = m[2].replace(/\s+/g, '');
  return '-----BEGIN ' + m[1] + 'PRIVATE KEY-----\n' + body.replace(/(.{64})/g, '$1\n').replace(/\n$/, '') + '\n-----END ' + m[1] + 'PRIVATE KEY-----\n';
}

function initFirebase(env) {
  if (admin.apps.length) return admin;
  let credential, project;
  if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    project = unquote(env.FIREBASE_PROJECT_ID) || PROJECT_DEFAULT;
    credential = admin.credential.cert({ projectId: project, clientEmail: unquote(env.FIREBASE_CLIENT_EMAIL), privateKey: cleanKey(env.FIREBASE_PRIVATE_KEY) });
  } else if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    let sa;
    try { sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON); } catch (e) { throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON: paste the whole file'); }
    project = sa.project_id;
    sa.private_key = cleanKey(sa.private_key);
    credential = admin.credential.cert(sa);
  } else throw new Error('Firebase key missing: set FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_JSON) for Functions');
  const databaseURL = env.FIREBASE_DB_URL || 'https://' + (project || PROJECT_DEFAULT) + '-default-rtdb.firebaseio.com';
  admin.initializeApp({ credential, databaseURL });
  return admin;
}
module.exports = { initFirebase, cleanKey };
