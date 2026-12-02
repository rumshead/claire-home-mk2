# CLAIRE HOME — Free chat setup

CLAIRE HOME chat uses Cloudflare Workers AI. It does not use the OpenAI API and requires no OpenAI API key.

## Free-only configuration

1. Keep the Cloudflare account on the Workers Free plan.
2. Use the Workers AI daily free allocation (currently 10,000 Neurons/day).
3. Do not upgrade to Workers Paid or add prepaid AI Gateway credits.
4. If the daily free allocation is exhausted, chat requests stop until the allocation resets. There is no paid fallback.

## Deploy the Worker

See `worker/README.md`. The Worker needs a Workers AI binding named `AI`, the `CLAIRE_APP_TOKEN` secret, and the `ALLOWED_ORIGIN` / `AI_MODEL` variables.

## Connect the PWA

1. Copy the deployed Worker URL.
2. Open CLAIRE HOME > Settings.
3. Enter the Worker URL and the same private app token.
4. Save settings and run the connection test.
5. Send a short test message in the Chat tab.

Never put the app token in GitHub or send it in chat. The OpenAI API is not used.

## Current scope

- Text chat through Cloudflare Workers AI.
- Claire persona instructions stored server-side.
- Local conversation history, export/restore, loading/error states, connection test, and clear-history action.
- Calendar, Todoist, and project tool calls are not connected yet.
- The app does not silently attach task, memo, or calendar data to prompts.
