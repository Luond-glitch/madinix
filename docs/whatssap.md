# WhatsApp pages: where the files go and how they connect

WhatsApp here means **click-to-chat**: a button opens WhatsApp with the message already typed. It is free and needs no WhatsApp Business account or server. The conversation itself happens inside WhatsApp, outside the website.

## 1. Where each file goes
Unzip `whatsapp-files.zip` in your project's top folder (the one that contains `frontend`, `scripts` and `docs`). It only adds new files:

| File | Goes in | What it does |
|---|---|---|
| `WhatsApp.jsx` | `frontend/src/components/` | The WhatsApp page for miners, students and experts |
| `whatsapp.js` | `frontend/src/lib/` | Builds the wa.me links and messages, checks phone numbers |
| `whatsapp.css` | `frontend/src/styles/` | Green WhatsApp buttons, the on/off switch and notes |
| `apply-whatsapp.mjs` | `scripts/` | Connects the page to your existing files (step 2) |
| `WHATSAPP.md` | `docs/` | This guide |

## 2. Connect it to your pages
From the top folder run: `node scripts/apply-whatsapp.mjs`
It edits five existing files (backing each up as `*.bak-whatsapp`) and is safe to run twice. If it prints NOT FOUND for a spot, make that edit by hand from the list in step 4.

## 3. Add your support number
In `frontend/src/lib/config.js` the line becomes `export const SUPPORT = { email: "", phone: "", whatsapp: "+2547XXXXXXXX" };`
Use the number that will receive support chats. Until you set it, the support buttons show a short notice instead.

## 4. What the script changes (manual version)
1. `lib/config.js`: add `whatsapp: ""` to `SUPPORT`.
2. `lib/portals.js`: add `"WhatsApp"` to the miner menu (after "Contact and Support"), the expert menu (after "Messages") and the student menu (before "My Profile").
3. `pages/Dashboard.jsx`: add `import WhatsApp from "../components/WhatsApp.jsx";`, add `WhatsApp: "whatsapp",` at the start of the `VIEW` object, and add `{view === "whatsapp" && <WhatsApp />}` above the line `{view === "support" && <Support />}`.
4. `components/Support.jsx`: add `import { WhatsAppSupport } from "./WhatsApp.jsx";` and put `<div className="mt-3"><WhatsAppSupport /></div>` inside the "This platform" card.
5. `components/ExpertDirectory.jsx`: before the `{e.availability && ...}` line add a line that shows "WhatsApp: available once your request is accepted" when `e.whatsapp` is true.

## 5. How it works with what you already have
- **Experts** turn WhatsApp on or off on the new WhatsApp page (or in My Profile). It uses the same `whatsapp` setting as before.
- When an expert **accepts** a request while it is on, the request stores their number. The miner then sees "Start WhatsApp chat" on that request (already in My Requests) and on the new page under "Chat with your experts".
- Miners' phone numbers are never shared. Experts cannot start a WhatsApp chat with a miner.
- **Everyone** gets "Chat with platform support" on the WhatsApp page and in Contact and Support.
- The expert directory shows which experts offer WhatsApp.
- No Firestore rule changes are needed.

## 6. Test it
1. `npm run dev` and sign in as the demo expert, open WhatsApp, turn it on. (Approve the expert first in the admin page.)
2. Sign in as the demo miner, send a request, accept it as the expert, then open WhatsApp as the miner: the expert appears with "Open WhatsApp".
3. Set your number in `config.js` and check the support buttons open WhatsApp with the message typed.
4. Publish: `npm run build` then `firebase deploy --only hosting`.

## Limits
- WhatsApp chats are outside the platform: not moderated or saved here.
- Sending automatic WhatsApp messages or running a WhatsApp chatbot needs Meta's WhatsApp Business Cloud API and a server. Not included.
