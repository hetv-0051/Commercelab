'use strict';
/** Firebase Admin set-up shared by server.js and netlify-handler.js.
 *  Credentials: FIREBASE_SERVICE_ACCOUNT_JSON (whole JSON), or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.
 *  Never commit these; set them in the hosting's environment variables or a local .env that git ignores. */
const admin = require('firebase-admin');
const DB_DEFAULT = 'https://commercelab-2269-default-rtdb.firebaseio.com';
const PROJECT = 'commercelab-2269';

function initFirebase(env) {
  if (admin.apps.length) return admin;
  let credential;
  if (env.FIREBASE_SERVICE_ACCOUNT_JSON) credential = admin.credential.cert(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON));
  else if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    credential = admin.credential.cert({ projectId: PROJECT, clientEmail: env.FIREBASE_CLIENT_EMAIL, privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') });
  } else throw new Error('Firebase service account missing (FIREBASE_SERVICE_ACCOUNT_JSON)');
  admin.initializeApp({ credential, databaseURL: env.FIREBASE_DB_URL || DB_DEFAULT });
  return admin;
}
module.exports = { initFirebase };
