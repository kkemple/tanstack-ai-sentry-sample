# tanstack-ai-sentry-sample

Follow-along sample for the how-to post "Instrumenting TanStack AI with Sentry".

## Prerequisites

- Node.js 22.9 or later
- [pnpm](https://pnpm.io) 10
- An [OpenRouter](https://openrouter.ai) API key
- A Sentry account with a Node.js project
- The Sentry CLI v4 (`npm install -g sentry`)
- An agent or editor that supports MCP servers

## Tags

| Tag | Contains |
| --- | --- |
| `start` | Plain TanStack AI + Hono + OpenRouter sample |
| `step-1` | `.sentryclirc` and `@sentry/node` |
| `step-2` | `src/instrument.ts`, preload start script, Hono Sentry middleware |
| `step-3` | `src/sentry-middleware.ts` wired into `src/chat.ts` |
| `step-5` | `.env.example` |
| `step-6` | Example `mcp.json` for the Sentry MCP server |
| `step-7` | Production sampler, scrubbing, `inlineSources`, and `start:prod` |
| `step-8` | `@sentry/browser` example and CORS for trace headers |

```bash
git checkout step-3
git diff step-2 step-3
```

## Run

```bash
cp .env.example .env
# set OPENROUTER_API_KEY in .env

pnpm install --frozen-lockfile
pnpm build
sentry local run -- pnpm start
```
