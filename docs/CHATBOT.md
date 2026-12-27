# Chatbot

The "Ask about Chirag" bubble answers visitors' questions from the resume, projects and certifications on this site.

## How it works

1. `scripts/build-knowledge.mjs` runs before each build. It reads the resume PDF, `projects.json` and `certs.json` and writes `public/data/chat-knowledge.json` (generated, not committed). Phone numbers are removed.
2. The chat Worker (`workers/chat/`) loads that file from the live site and keeps it for 5 minutes.
3. For each question it runs a keyword search for the most relevant projects, then sends those, the resume, the certifications and a list of all project names to a Workers AI model.
4. `src/components/Chat/` shows the answer, with code and demo links for the projects it names. The Worker adds those links from the project data, not the model. The bubble is hidden on `/admin`.

New content reaches the bot when the site is deployed. The Worker only needs deploying again when `workers/chat/` or `wrangler.chat.toml` changes.

This Worker is separate from the CMS Worker, so the public endpoint has no access to the GitHub token.

## Deploy

```bash
npx wrangler login
npm run deploy-chat
```

Log in again if wrangler reports missing OAuth scopes or chat requests fail with "Authentication error". If the deployed URL differs from the one in `src/components/Chat/chatApi.js`, update it there.

## Cost

It is free on the **Workers Free** plan, which includes 10,000 Workers AI neurons a day. When they run out, requests fail until 00:00 UTC and the bubble asks visitors to come back tomorrow. On Workers Paid, extra usage is billed.

`MODEL` in `wrangler.chat.toml` must be a model the free plan can use. Check [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) before changing it.

Cloudflare retires models from time to time. If the bubble always says it can't answer, run `npx wrangler tail portfolio-chat-worker`: error 5028 means the model was retired, so set a new `MODEL` and run `npm run deploy-chat`.

Each visitor can ask 8 questions a minute. A determined abuser could still use up the day's allowance, which stops the bot for the day but costs nothing on the free plan.

## Run locally

```bash
npx wrangler dev -c wrangler.chat.toml --var ALLOWED_ORIGINS:https://localhost:3000
```

Set `VITE_CHAT_URL=http://localhost:8787` in `.env.local`, then run `npm run dev`. Local runs call the real model and use the same daily allowance.

## Change what it knows

- Hobbies and contact links: `PROFILE` in `scripts/build-knowledge.mjs`
- Rules and tone: `buildSystemPrompt` in `workers/chat/index.js`
- Everything else: edit the resume, projects or certifications as usual
