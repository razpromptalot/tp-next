# Migration notes from `razpromptalot/tp`

- Original `tp` is a browser-first ES module app with global state, Netlify/Express proxy glue and UI-coupled AI tools.
- `tp-next` moves the planning domain into shared TypeScript modules with validation, timezone-aware timestamps and explicit hourly scheduling.
- Chat-to-plan is separated into `src/server/chatService.ts`, allowing OpenAI integration or deterministic fallback without changing UI code.
- The new timeline renders day and hour scales from the same normalized activity model instead of multiple loosely coupled renderers.
- Internationalization is prepared through locale dictionaries and per-activity timezone rendering rather than Swedish-only calendar assumptions.

