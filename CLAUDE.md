# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Web POC for AI contact center agents. Three verticals (Seguros / Banca / Telco), five use cases (status queries, conversational IVR + auth, appointments, outbound campaigns, data updates). Voice via OpenAI Realtime API (WebRTC); text via Chat Completions. The `lib/agents/` and `lib/tools/` layers are channel-agnostic so they can be reused in a future Asterisk CTI integration.

The only application is `apps/web` (Next.js 16, TypeScript, Postgres via Prisma 7).

## Commands

All commands run from `apps/web/` unless noted.

```bash
npm run dev          # start dev server on :3000
npm run build        # production build
npx tsc --noEmit     # type-check without emitting (use this to verify changes)

# Database
npm run db:migrate   # prisma migrate dev
npm run db:seed      # tsx prisma/seed.ts — loads 9 demo customers + slots + outbound jobs
npm run db:reset     # migrate reset --force + re-seed
npm run db:studio    # Prisma Studio UI
```

First-time setup (local Postgres, no Docker needed):
```bash
# 1. Create the database manually (HeidiSQL or psql):
#    CREATE DATABASE contact_center_poc;
# 2. Copy and fill the env file:
#    cp ../../.env.example .env   # then set DATABASE_URL and OPENAI_API_KEY
# 3. Migrate + seed
npm run db:migrate
npm run db:seed
npm run dev
```

## Critical breaking changes (read before touching these areas)

### Next.js 16 (App Router)
- Route handler `params` is a **`Promise`** — always `await params` before using it:
  ```ts
  export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
  ```
- `RouteContext` is **not** available for `tsc --noEmit` before the first build; use inline types.

### Prisma 7
- **No `url` in `schema.prisma` datasource** — connection URL lives in `prisma.config.ts` only.
- Client is generated to `app/generated/prisma/` (not `node_modules/@prisma/client`). Import from `@/app/generated/prisma/client`.
- Runtime requires the `PrismaPg` adapter (see `lib/db/prisma.ts`). This applies to `seed.ts` too.
- JSON fields (`Json` type) reject `Record<string,unknown>` — cast with `as never`:
  ```ts
  payload: someObject as never
  ```

### OpenAI SDK v6 (Realtime GA)
- Ephemeral tokens: `openai.realtime.clientSecrets.create({ session: {...} })` (NOT `openai.beta.realtime.sessions.create`).
- Session config is nested: `audio.input.transcription`, `audio.input.turn_detection`, `audio.output.voice`.
- Response returns `response.value` (the token string), not `response.client_secret.value`.
- Chat completions tool calls: `ChatCompletionMessageToolCall` is a union; use the local `FunctionToolCall` type defined in `lib/runtime/agentLoop.ts` to avoid the missing `.function` error.

## Architecture

### Agent topology

```
router ──(authenticate_customer)──► status_agent
       ──(transfer_to_agent)──────► appointment_agent
                                  ► data_update_agent
                                  ► outbound_agent
```

All agents share `escalate_to_human` and `end_call`. The router always runs first; it authenticates (customer ID + date of birth) and hands off to the appropriate specialist.

### Tool system

`lib/tools/schemas.ts` is the single source of truth for all 17 tool JSON-Schemas. Each schema carries an `agents` array (whitelist). `getToolsForAgent(name)` filters by that whitelist; `toOpenAITools()` converts to the Chat Completions format.

`lib/tools/dispatcher.ts` receives `(name, args, ctx)` and routes to the right handler in `lib/tools/handlers/`. Every handler logs a `ConversationEvent` via `shared.ts:logTool`.

### Voice vs text channels

**Voice**: Browser → `POST /api/realtime/session` (server mints `ek_` token) → Browser creates WebRTC offer → `POST /api/realtime/sdp` (server proxies offer to OpenAI, returns SDP answer) → WebRTC established. Tool calls arrive via DataChannel; browser POSTs them to `POST /api/tools/[name]` and sends results back on the DataChannel. The SDP proxy is necessary to prevent browser extension headers (e.g. `openai-beta: realtime=v1`) from reaching OpenAI's GA endpoint.

**Text**: Browser ↔ `POST /api/chat` (SSE). The server runs the full agent loop in `lib/runtime/agentLoop.ts` (streaming Chat Completions + tool-use loop).

Both channels use the same `lib/agents/*.ts` system prompts and `lib/tools/` layer.

### Outbound calls (simulated)

1. Admin schedules an `OutboundJob` via `POST /api/outbound/jobs`.
2. `lib/scheduler/outboundScheduler.ts` (node-cron, 15-second poll) picks up PENDING jobs whose `scheduledAt` has passed, marks them RINGING, and pushes an SSE event.
3. The customer UI listens on `GET /api/outbound/ring?customerId=…`. On receiving the ring event it navigates to `/ringing` and the user "accepts" the call.
4. The scheduler is lazily started the first time any client connects to `/api/outbound/ring`.

### Data model highlights

- `Customer` is the root entity; `customerId` is the human-readable ID (e.g. `BAM-001`).
- Auth uses `customerId` + `dob` (no password).
- `Conversation` → `ConversationTurn[]` (USER/ASSISTANT/TOOL) + `ConversationEvent[]` (AUTH_PASSED, AGENT_HANDOFF, TOOL_CALLED, …).
- `OutboundJob.context` (Json) carries campaign-specific payload forwarded to the outbound agent.

### Key env vars

| Variable | Used in |
|---|---|
| `DATABASE_URL` | `prisma.config.ts` (CLI) + `lib/db/prisma.ts` (runtime) |
| `OPENAI_API_KEY` | `lib/runtime/agentLoop.ts`, `app/api/realtime/session/route.ts` |
| `OPENAI_REALTIME_MODEL` | session route (default `gpt-realtime`) |
| `OPENAI_TEXT_MODEL` | agentLoop (default `gpt-5.4`) |
