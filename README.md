# msg-router/server

Node.js + TypeScript proxy that routes LoopMessage iMessage webhooks to Claude and OpenRouter models, including group chats.

# What the proxy does

- Receives LoopMessage webhooks for single chats, group chat creation, and inbound messages.
- Requires an API key on every webhook request.
- Runs messages through a command layer first:
  - `help` — show supported models and commands
  - `clear` — reset the current chat context
  - `contact card` — send the bot's vCard
  - `!` — use the default model (Sonnet)
- Routes tagged messages to one or more models:
  - `@sonnet` → `claude-3-7-sonnet-latest`
  - `@haiku` → `claude-3-5-haiku-latest`
  - `@rogue` → `sophosympatheia/rogue-rose-103b-v0.2:free` via OpenRouter
- Supports multiple model tags in one message. Each model replies separately, and multi-model replies are signed with the model name for transparent identity.
- Maintains a rolling 10-message context per chat so models can follow the conversation.
- Sends replies back through the LoopMessage API.
- Serves a downloadable vCard from `/vcard/`.
- Includes Claude tool schemas under `resources/bot-power-ups/` for tool-use experiments.

# Architecture

```
LoopMessage webhook
        │
        ▼
Express server (src/index.ts)
  ├─ x-api-key auth
  ├─ CommandHandlers ──► LoopAPI (send reply)
  └─ ModelHandlers ──► ClaudeAPI / OpenRouterAPI
                          │
                          ▼
                  RewritableContext (per-chat ring buffer)
                          │
                          ▼
                  LoopAPI (send reply)
```

| Path | Responsibility |
| --- | --- |
| `src/index.ts` | Server bootstrap, environment loading, webhook auth, route dispatch, vCard endpoint |
| `src/handlers/CommandHandlers.ts` | Command registry with `match` / `reply` handlers |
| `src/handlers/ModelHandlers.ts` | Model tag registry and multi-model reply signing |
| `src/llms/ClaudeAPI.ts` | Anthropic client, system prompts, tool schema loading |
| `src/llms/OpenRouterAPI.ts` | OpenAI-compatible client pointed at OpenRouter |
| `src/messaging/LoopAPI.ts` | LoopMessage send client, message types, context persistence |
| `src/cache/RewritableContext.ts` | Fixed-size 10-message ring buffer, serialized for Claude and OpenAI formats |
| `resources/bot-power-ups/` | Claude tool schemas |

Context and chat state are held in memory only. They reset when the process restarts and are not shared between multiple server instances.

# Dev setup

## Prerequisites

- Node.js 20+
- npm
- A LoopMessage account and sandbox number
- An Anthropic API key
- An OpenRouter API key

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

3. Fill in `.env`:

   ```
   PORT=3000
   PUBLIC_BASE_URL=https://example.com
   WEBHOOK_API_KEY=replace-with-a-long-random-string
   ANTHROPIC_API_KEY=
   OPEN_ROUTER_KEY=
   LOOP_AUTHORIZATION=
   LOOP_SECRET_KEY=
   ```

4. Generate a webhook key:

   ```bash
   openssl rand -hex 32
   ```

5. Start the dev server:

   ```bash
   npm run dev
   ```

6. Configure the LoopMessage webhook to point at `https://<your-host>/` and send the key as `x-api-key`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, defaults to `3000` |
| `PUBLIC_BASE_URL` | Public base URL used for vCard links |
| `WEBHOOK_API_KEY` | Required key for inbound webhook requests. If missing, every request is rejected |
| `ANTHROPIC_API_KEY` | Claude API key |
| `OPEN_ROUTER_KEY` | OpenRouter API key |
| `LOOP_AUTHORIZATION` | LoopMessage authorization header |
| `LOOP_SECRET_KEY` | LoopMessage secret key |

`.env` is gitignored. Never commit real credentials. `WEBHOOK_API_KEY` can be sent as `x-api-key: <key>` or `Authorization: Bearer <key>`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run with auto-reload |
| `npm start` | Run once with `ts-node` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run fmt` | Format with Prettier |

## Local webhook smoke test

```bash
curl -X POST http://localhost:3000/ \
  -H 'Content-Type: application/json' \
  -H "x-api-key: $WEBHOOK_API_KEY" \
  -d '{"alert_type":"other","text":"ping","recipient":"+15555550123"}'
```

A valid key returns `200`; a missing or wrong key returns `401 Unauthorized`.

# Deployment

Build with `npm run build`, then run the compiled entry point:

```bash
node dist/index.js
```

The host must provide every variable listed in `.env.example`.

# License

MIT © 2026 Jude Gerhart. See [LICENSE](LICENSE) for details.
