# NexMine AI proxy (Cloudflare Worker)

The website's AI assistant calls this Worker directly. Firebase is not involved.

## Deploy (run these inside the nexmine-ai-proxy folder)
```
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put COHERE_API_KEY
npx wrangler deploy
```
Each `secret put` asks you to paste the key. `deploy` prints the Worker address, like https://nexmine-ai-proxy.YOURNAME.workers.dev
Secrets are stored in Cloudflare. The `.env` file in the Firebase `functions` folder is NOT read by the Worker.

## Check it works
1. Open the Worker address in a browser. You should see `{"ok":true,...,"keysFound":{"gemini":true,"openai":true,"cohere":true}}`. A `false` means that key was not saved: run its `secret put` again and deploy again.
2. Test the providers: open `<worker address>/health`. Each provider shows "ok" or the exact error.
3. Ask a question from PowerShell:
```
Invoke-RestMethod -Uri "https://YOUR-WORKER.workers.dev" -Method Post -ContentType "application/json" -Body '{"message":"how can I mine gold safely"}'
```

## How it answers
1. Greetings and fixed phrases (hello, habari, thanks) are answered at once.
2. Otherwise it asks Gemini, ChatGPT and Cohere in turn. If one fails or cannot answer, the next one tries.
3. If all fail, it answers from the hand-written topics in `src/manual.json`.
4. If that has nothing, it answers from the platform library in `src/library.json`.
5. If that has nothing, it gives a short "not available" message.

Edit `src/manual.json` to add phrases or topic answers, then run `npx wrangler deploy` again.

## Local testing
`npx wrangler dev` uses the keys in `.dev.vars`. Never commit that file.

## Safety note
The Worker is open: anyone who knows its address can use your AI keys. For protection, add a rate-limiting rule in the Cloudflare dashboard (Security > WAF > Rate limiting rules), or set `ALLOWED_ORIGINS` in `wrangler.toml` to your own websites.
