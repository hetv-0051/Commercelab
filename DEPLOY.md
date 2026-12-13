# Deploying CommerceLab

CommerceLab is a static website plus a small API (`/v1`). On Netlify the website is built into `dist/` and the API
runs as the Netlify Function `api`. Everything Netlify needs is in `netlify.toml`, so no build settings need to be
typed in by hand.

There are three ways to run it:

| Goal | Accounts needed | Section |
|---|---|---|
| Try it on your own computer | none | [1. Local, no accounts](#1-local-no-accounts) |
| Test site on another account (recommended for testing) | Netlify + a new Firebase project | [2. Test copy](#2-test-copy-on-another-account) |
| The real site, with the real students | Netlify + access to Firebase `commercelab-2269` | [3. Real site](#3-real-site-commercelab-2269) |

A test copy has its own sign-ins and database, so nothing done there touches real students' accounts.

---

## 1. Local, no accounts

Needs Node.js 20 or newer.

```bash
npm run setup      # installs the API's packages (backend/node_modules)
npm run dev        # http://localhost:8080 with a test sign-in and an in-memory database
```

Sign in with any email and password: no email is sent and nothing is saved after the server stops.
`/__dump` shows the in-memory database.

Checks:

```bash
npm test           # API tests + every v35 question present and unchanged
npm run e2e        # full browser run (Playwright + Chromium must be installed)
npm run build      # builds dist/ exactly as Netlify does
```

---

## 2. Test copy on another account

### 2a. Get the code to the other account

The repository is private. Do one of these:

- **Recommended:** on GitHub open `hetv-0051/commercelab` → **Settings → Collaborators → Add people**, and add the
  other GitHub account. That account can then pick the repository in Netlify.
- Or, without GitHub access, deploy from a copy of the code with the Netlify CLI (see 2d, last step).

### 2b. Create the Firebase test project (5 minutes)

On <https://console.firebase.google.com>, signed in with the testing account:

1. **Add project**, for example `commercelab-test`. Google Analytics is not needed.
2. **Build → Authentication → Get started.**
   - Under **Sign-in method**, turn on **Google** and **Email/Password**.
   - Under **Settings → Authorized domains**, add the Netlify address once you have it (for example `commercelab-test.netlify.app`).
3. **Build → Realtime Database → Create database.**
   - Choose any location and start in **locked mode**.
   - Copy the database URL shown at the top, for example `https://commercelab-test-default-rtdb.firebaseio.com`.
4. Database rules: open the **Rules** tab, replace everything with the contents of `database.rules.json` from this
   repository, then press **Publish**.

   Or use the command line:

   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only database --project commercelab-test
   ```
5. **Project settings (gear) → General → Your apps → Web (`</>`)**.
   - Register an app with any nickname; Firebase Hosting is not needed.
   - Copy the whole `firebaseConfig = { ... }` block it shows.
6. **Project settings → Service accounts → Generate new private key.**
   - A JSON file downloads. **This is a password.**
   - Never commit it, never send it in chat, and delete it from Downloads after step 2c.

### 2c. Create the Netlify site

On <https://app.netlify.com>, signed in with the testing account:

1. **Add new site → Import an existing project → GitHub**, then choose `hetv-0051/commercelab`.
2. Choose the branch: `claude/wizardly-goldberg-bvfdzt` for now. Leave the build settings as they are; they come from `netlify.toml`.
3. Before the first deploy (or afterwards under **Site configuration → Environment variables**), add:

| Name | Value | Scopes | Secret? |
|---|---|---|---|
| `CL_FIREBASE_CONFIG` | the `firebaseConfig` block from 2b step 5 (paste it as is) | Builds | no |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | the whole JSON file from 2b step 6, pasted as one value | Functions | **yes** |
| `FIREBASE_DB_URL` | the database URL from 2b step 3. Needed only if it does not end in `-default-rtdb.firebaseio.com` | Functions | no |
| `OWNER_EMAILS` | the tester's email address(es), comma-separated: they may become admin | Functions | no |

4. Deploy. The build log should say `Firebase project: commercelab-test (from CL_FIREBASE_CONFIG)`.

### 2d. Check it

1. Open `https://<your-site>.netlify.app/v1/health`. It should show `{"ok":true,"app":"commercelab",...}`.
2. Add `<your-site>.netlify.app` to Firebase **Authorized domains** (2b step 2) if you have not yet.
3. Open the site, sign up, choose Std and medium, and practise.
4. **Admin:**
   - Open `/admin.html` and sign in with an `OWNER_EMAILS` address.
   - With Google sign-in the email counts as verified. With email and password, click the link in the verification email first.
   - Press **Make me admin**, then sign out and in again.
5. Without GitHub access, from a copy of the code:

   ```bash
   npx netlify-cli login
   npx netlify-cli init     # create a new site
   ```

   Then set the variables above with `npx netlify-cli env:set NAME value`, or add them on the website, and run:

   ```bash
   npx netlify-cli deploy --build --prod
   ```

Students' old v35 accounts exist only in the real project. In a test project the "move old account" step simply
finds nothing; this is expected.

---

## 3. Real site (commercelab-2269)

Same as section 2, with these differences:

- **Skip 2b** (the project already exists) and **leave `CL_FIREBASE_CONFIG` empty**.
- The site then uses `commercelab-2269`.
- The service account must come from the `commercelab-2269` project owner, under **Project settings → Service accounts**.
- Add the Netlify domain (and later the custom domain) to `commercelab-2269` **Authentication → Authorized domains**.
- Publish `database.rules.json` to `commercelab-2269` before students use the new app. Afterwards, check that the old
  `users/` records still work for the account move.
- `hetvaghela2117@gmail.com` is already an owner (`backend/owner.config.json`); `OWNER_EMAILS` adds more.

---

## Environment variables, all in one place

See `.env.example`. For a local run of the real API (not the test sign-in):

```bash
cp .env.example .env
# fill in FIREBASE_SERVICE_ACCOUNT_JSON, then:
set -a; . ./.env; set +a; npm run api     # API on http://localhost:8787/v1
```

| Name | Used by | What it is |
|---|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | API | Firebase Admin key (secret) |
| `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` + `FIREBASE_PROJECT_ID` | API | Use these three instead of the JSON if Netlify says the function's variables are too large (4 KB limit) |
| `FIREBASE_DB_URL` | API | Database URL; default `https://<project-id>-default-rtdb.firebaseio.com` |
| `OWNER_EMAILS` | API | Extra owner emails for "Make me admin" |
| `ALLOWED_ORIGINS` | API | Sites allowed to call the API; default on Netlify is the site's own address |
| `CL_FIREBASE_CONFIG` | build | Firebase web config of another project; empty = `commercelab-2269` |

## When something goes wrong

| What you see | Fix |
|---|---|
| Google sign-in: `auth/unauthorized-domain` | Add the site's domain under Firebase **Authentication → Settings → Authorized domains** |
| `/v1/health` gives 502 or 500 | Netlify → **Logs → Functions → api**. Usually `FIREBASE_SERVICE_ACCOUNT_JSON` is missing, is not set for the Functions scope, or is not the whole JSON |
| Signs in, but progress does not save (`Permission denied`) | The database rules were not published (2b step 4), or `CL_FIREBASE_CONFIG` and the service account are from different projects |
| Build says `(default)` on a test site | `CL_FIREBASE_CONFIG` is not set for the **Builds** scope; set it and trigger a new deploy |
| Old version keeps showing on a phone | The offline cache updates on the next visit; close and reopen the app once |
