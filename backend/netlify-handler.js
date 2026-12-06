'use strict';
/** The API running as a Netlify Function at /v1/*. Environment variables (Netlify → Functions, marked secret):
 *  FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY). Optional: FIREBASE_DB_URL,
 *  ALLOWED_ORIGINS (default: this site's own URL), OWNER_EMAILS. */
const serverless = require('serverless-http');
const express = require('express');
const { createApp } = require('./app');
const { initFirebase } = require('./firebase');

let handler;
module.exports.handler = async (event, context) => {
  if (!handler) {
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
  return handler(event, context);
};
