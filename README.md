# NexMine: Responsible Gold Mining and Environmental Protection Platform

JavaScript only. **React (Vite + Tailwind)** frontend talking straight to **Firebase**: Authentication, Cloud Firestore, Cloud Storage, Hosting and Cloud Functions (Node.js). No Python, no PostgreSQL.

```
frontend/      React app (src/lib = Firebase layer, src/components, src/pages, src/data/library.json)
functions/     Cloud Functions (Node 20): AI assistant, admin actions, phone password reset, notification triggers
firestore.rules, storage.rules   The security rules. They replace the old server-side permission checks.
scripts/seed.mjs                 Creates the first administrator or demo accounts
tests/rules.test.mjs             Security-rule tests (Firestore emulator)
docs/DEPLOY.md  docs/DATABASE.md Step-by-step deployment, and the Firestore data model
```

## Run locally
```bash
npm install                      # root tools (firebase-tools, admin SDK, rules tests)
npm --prefix frontend install
npm --prefix functions install
npm run dev                      # http://localhost:5173, talks to your real Firebase project
```

## Demo accounts (create with `node scripts/seed.mjs`, see docs/DEPLOY.md)
| Portal | Sign in with | Password |
|---|---|---|
 admin@nexmine.demo / Admin@Demo2026
 demo.expert@nexmine.demo / Expert@Demo2026
 demo_miner@miners.example.com / Miner@123
 demo.researcher@nexmine.demo / Student@123

Never create demo accounts in the production project.

## Password rules
Miner and student: 4 characters + one special character. Expert: 6 + one special. Administrator: 10 + one special.
Firebase itself needs 6 or more characters, so the app adds a fixed suffix before sending the password (see `frontend/src/lib/pw.js`). The suffix is public in the code, so it adds no security. Short passwords stay weak.

## Password reset
Email (experts, students, admin): Firebase sends the link. Phone (everyone, the only option for miners): Firebase texts a code, then a Cloud Function sets the new password. Phone codes need the Blaze plan for real SMS.

## What changed from the Python version
- Login for experts and students is by email (Firebase needs an email). Miners still use a username.
- Search runs in the browser over the newest records, because Firestore has no full-text search.
- File attachments live in Cloud Storage; messages update live instead of every 5 seconds.
- AI keys are in `functions/.env` and used only by Cloud Functions. That file and `scripts/serviceAccountKey.json` are private: keep them out of git.
