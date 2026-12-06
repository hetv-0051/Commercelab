# CommerceLab

GSEB Std 11 & 12 Commerce exam prep: more accuracy and marks in Section A and Section B.

- Subjects: Accountancy, OCM (BS), Economics and Statistics.
- English and Gujarati medium, each with its own question bank.

The plan and decisions are in `PLAN.md`. How to put it online, including a test copy on another account, is in **`DEPLOY.md`**.

## Quick start

```bash
npm run setup   # install the API's packages
npm run dev     # http://localhost:8080 (test sign-in, in-memory database; no accounts needed)
npm test        # API tests, engine tests, question bank check, v35 question check
npm run test:rules   # database rules on Firebase's own emulator (needs Java)
npm run e2e     # browser test of the whole app
npm run build   # dist/ as published by Netlify
```

## Layout

| Path | What |
|---|---|
| `index.html`, `styles.css`, `app.js`, `cl-*.js` | The app: screens, themes, sign-in, practice and tests, XP and streak, sync, Gujarati text |
| `admin.html`, `admin.css`, `admin.js` | Admin panel (students, block, notices, log) |
| `sw.js`, `manifest.json`, `offline.html` | Install-to-home-screen and offline use |
| `data/questions/en/`, `gu/` | Question banks per medium and subject (English from v35, unchanged) |
| `data/practicals.js` | Accountancy / Statistics practicals |
| `data/v35/` | v35 notes and chapter lists (not published) |
| `img/`, `icons/` | Logo, line-icon sprite, app icons |
| `vendor/` | Firebase sign-in SDK and fonts, served from the site itself |
| `backend/` | The API (`/v1`): account set-up, old-account move, admin. Tests in `backend/test/` |
| `netlify/functions/api.js` | The API as a Netlify Function |
| `database.rules.json` | Realtime Database rules (`firebase.json` lets the Firebase CLI deploy them) |
| `netlify.toml` | Netlify build, API route, headers |
| `tests/` | Engine tests (XP, streak, Today's 10, sync) and database rules tests |
| `tools/` | Build, local server, question bank check, v35 extract/verify, browser test |
| `archive/` | CommerceLab v35 (backup, single file) |

## Secrets

Firebase Admin keys go only in environment variables (Netlify settings or a local `.env`, which git ignores).
See `.env.example`.
