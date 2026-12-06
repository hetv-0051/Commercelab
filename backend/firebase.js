'use strict';
/** Firebase Admin set-up shared by server.js and netlify-handler.js.
 *  Credentials: FIREBASE_SERVICE_ACCOUNT_JSON (whole JSON), or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (+ FIREBASE_PROJECT_ID).
 *  Database: FIREBASE_DB_URL; if missing, the project's default (us-central1) database URL is used.
 *  Never commit these; set them in the hosting's environment variables or a local .env that git ignores. */
const admin = require('firebase-admin');
const PROJECT_DEFAULT = 'commercelab-2269';

function initFirebase(env) {
  if (admin.apps.length) return admin;
  let credential, project;
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    project = sa.project_id;
    credential = admin.credential.cert(sa);
  } else if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    project = env.FIREBASE_PROJECT_ID || PROJECT_DEFAULT;
    credential = admin.credential.cert({ projectId: project, clientEmail: env.FIREBASE_CLIENT_EMAIL, privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') });
  } else throw new Error('Firebase service account missing (FIREBASE_SERVICE_ACCOUNT_JSON)');
  const databaseURL = env.FIREBASE_DB_URL || 'https://' + (project || PROJECT_DEFAULT) + '-default-rtdb.firebaseio.com';
  admin.initializeApp({ credential, databaseURL });
  return admin;
}
module.exports = { initFirebase };
