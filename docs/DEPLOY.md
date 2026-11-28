# Deploying NexMine on Firebase (project nexmine-53de7)

You need Node.js 20+. Install the CLI once and sign in:
```bash
npm install -g firebase-tools
firebase login
```

## 1. Firebase console (one time)
1. **Authentication > Sign-in method**: turn on **Email/Password** and **Phone**. For phone sign-in during testing, add test numbers; real SMS to Kenyan numbers needs billing.
2. **Authentication > Templates > Password reset > Edit > Customize action URL**: set it to `https://nexmine-53de7.web.app/reset` (or your own domain). This makes reset emails open the app's own reset page, which applies the password suffix. Without it, email resets will not match the sign-in form.
3. **Authentication > Settings > Authorized domains**: your hosting domain should be listed (nexmine-53de7.web.app and .firebaseapp.com are automatic; add a custom domain here).
4. **Firestore Database**: create it in **production mode**. Note its location, because the location cannot be changed later.
5. **Storage**: click Get started.
6. **Upgrade to the Blaze (pay as you go) plan.** Cloud Functions and Secret Manager need it. Usage inside the monthly free quota costs nothing, but set a **budget alert** (Billing > Budgets).

## 2. Match the region
Open `functions/config.js` and `frontend/src/lib/firebase.js` and set the same region as your Firestore location (for example `us-central1` for nam5, `europe-west1` for eur3). If unsure, tell me which Firestore location you chose.

## 3. Install, and check the AI keys file
```bash
npm install
npm --prefix frontend install
npm --prefix functions install
```
The AI keys are in `functions/.env` (already filled in). The Cloud Functions read them when deployed; they never reach the website.
To change a key later, edit that file and run `firebase deploy --only functions`.
**Never commit `functions/.env` or `scripts/serviceAccountKey.json`, and never put them in the `frontend` folder.** They are already listed in `.gitignore`.

## 4. Deploy
Rules first, so the database is never left open:
```bash
firebase deploy --only firestore:rules,storage
firebase deploy            # builds the frontend, then deploys Hosting and Functions
```
Answer yes if asked to enable APIs or to grant Storage rules access to Firestore.
The site appears at https://nexmine-53de7.web.app

## 5. Create the first administrator
The service-account key is already at `scripts/serviceAccountKey.json`, and the script uses it automatically.
```bash
node scripts/seed.mjs --admin you@example.com "A-Strong-Password-1!"
```
Then open `/auth/admin`, sign in, and approve experts. (`node scripts/seed.mjs` with no arguments creates the demo accounts: use it only on a test project.)

## 6. Tighten the web API key
Google Cloud console > APIs and Services > Credentials > the browser key: restrict it to HTTP referrers `nexmine-53de7.web.app/*`, `nexmine-53de7.firebaseapp.com/*` and your own domain. Consider turning on Firebase App Check.

## 7. Check it works
- `/auth/admin`: sign in, open **Users and analytics**, press **Test AI providers** on the expert page.
- Register a miner, an expert and a student. Approve the expert. Send a request from the miner and accept it as the expert.
- Run the security tests: `npm run test:rules` (needs Java for the emulator).

## Troubleshooting
- "permission-denied": the rules were not deployed, or the signed-in account has no profile document.
- AI shows an error or only built-in answers: Blaze not enabled, the keys in `functions/.env` are wrong or out of credit, or the region in step 2 does not match. Use **Test AI providers** on the admin page to see which one fails.
- Phone code never arrives: Phone sign-in is off, billing is off, or the domain is not authorised.
