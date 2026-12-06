'use strict';
/** Local / standalone run: node server.js  (PORT, FIREBASE_SERVICE_ACCOUNT_JSON, ALLOWED_ORIGINS from the environment). */
const { createApp } = require('./app');
const { initFirebase } = require('./firebase');
const admin = initFirebase(process.env);
const app = createApp({ db: admin.database(), auth: admin.auth(), config: require('./owner.config.json'), env: process.env });
const outer = require('express')();
outer.use('/v1', app);
const port = Number(process.env.PORT) || 8787;
outer.listen(port, () => console.log('CommerceLab API on http://localhost:' + port + '/v1'));
