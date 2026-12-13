'use strict';
/** The API running as a Netlify Function at /v1/*. Environment variables (Netlify → Functions, marked secret):
 *  FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY). Optional: FIREBASE_DB_URL,
 *  ALLOWED_ORIGINS (default: this site's own URL), OWNER_EMAILS. */
const serverless = require('serverless-http');
const express = require('express');
const { createApp } = require('./app');
const { initFirebase } = require('./firebase');

let handler;
const json = (status, body) => ({ statusCode: status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(body) });
module.exports.handler = async (event, context) => {
  if (!handler) {
    try { setUp(); } catch (e) {
      // A set-up problem (usually the Firebase key) is reported plainly; the message never contains the key itself.
      console.error('api setup failed:', e && e.message);
      return json(500, { ok: false, error: 'Server is not set up: ' + (e && e.message || 'unknown error'), code: 'setup' });
    }
  }
  return handler(event, context);
};
function setUp() {
    const env = process.env;
    const site = env.URL || '';
    const admin = initFirebase(env);
    const api = createApp({ db: admin.database(), auth: admin.auth(), config: require('./owner.config.json'),
      env: Object.assign({}, env, { ALLOWED_ORIGINS: env.ALLOWED_ORIGINS || [site, env.DEPLOY_PRIME_URL].filter(Boolean).join(',') }) });
    const outer = express();
    outer.set('trust proxy', 1);
    outer.use('/v1', api);
    outer.use('/.netlify/functions/api', api);
    handler = serverless(outer);
}
