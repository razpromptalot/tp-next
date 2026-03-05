# TP Next

TP Next is a new takt planning app for international construction teams. It preserves chat-based planning from `razpromptalot/tp`, but replaces the original browser-global architecture with a typed domain model, timezone-aware scheduling and a clear day/hour timeline.

## What was built

- New codebase in a separate folder and repo target: `tp-next`
- React + TypeScript frontend with a responsive planning dashboard
- Shared planning domain for projects, stages and activities with hourly timestamps
- Serverless chat endpoint on Netlify with validation, logging and graceful fallback mode
- Chat-to-plan flow that can create plans, break activities down to hourly detail and move activities across timezones
- Local persistence, i18n-ready UI (`sv-SE` / `en-US`) and automated tests

## Architecture

- `src/shared/*`: domain types, validation, time helpers and planning functions
- `src/server/*`: chat orchestration, OpenAI adapter and deterministic fallback planner
- `netlify/functions/*`: production API surface for Netlify deploys
- `src/components/*`: UI surfaces for chat, sidebar and timeline
- `docs/migration-notes.md`: short comparison to the original `tp`

## Stack choice

- Frontend: React 19 + TypeScript + Vite
- Backend: Netlify Functions in TypeScript
- Data model: shared domain helpers with Zod validation
- Timezone layer: Luxon, with UTC storage and local rendering
- Testing: Vitest

The main tradeoff is deliberate: no external database was added because the requested scope focuses on a working planning product, deployability and robust domain logic. State is persisted locally today, and the API/domain boundary is already structured so a database can be introduced later without rewriting the UI.

## Local setup

1. `npm install`
2. `npm run dev`

Notes:

- `npm run dev` uses `netlify dev` so the UI and functions run together.
- If `OPENAI_API_KEY` is not configured, chat falls back to a deterministic planner that still supports the required end-to-end flows.
- To use OpenAI in production, set `OPENAI_API_KEY` and optionally `OPENAI_MODEL`.

## Verification commands

- `npm run lint`
- `npm run test`
- `npm run build`
- `npm run scenarios`

## Manual scenarios covered

1. Create a 2-week plan via chat
2. Break down an activity into hourly detail via chat
3. Move an activity across timezones and verify render output

## Migration notes

See [docs/migration-notes.md](./docs/migration-notes.md).
