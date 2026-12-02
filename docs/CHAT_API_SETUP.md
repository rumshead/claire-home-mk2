# CLAIRE HOME — Free chat setup

CLAIRE HOME chat uses Cloudflare Workers AI. It does not use the OpenAI API and requires no provider API key.

## Free-only configuration

1. Keep the Cloudflare account on the Workers Free plan.
2. Workers AI currently includes 10,000 Neurons per day at no charge.
3. Do not upgrade to Workers Paid or add prepaid AI Gateway credits.
4. If the daily free allocation is exhausted, chat requests stop until the allocation resets. There is no paid fallback.

## Deploy and protect the Worker

See `worker/README.md`. The easiest route is Cloudflare Workers Builds: connect the existing GitHub repository, set its root directory to `worker`, and deploy with `npx wrangler deploy`. The checked-in Wrangler configuration declares the Workers AI binding `AI`. Then **protect the Worker behind Cloudflare Access for All traffic** and create an Allow policy for only your own email address. Do not leave the Worker publicly accessible.

A secret token embedded in a public GitHub Pages app can be extracted by visitors. CLAIRE HOME therefore no longer stores an app token. The Worker also checks Cloudflare's trusted `ctx.access` context, so a forged request header is not enough.

## Connect the PWA

1. Copy the deployed Worker URL.
2. Open that Worker URL directly in Safari and complete the Cloudflare Access email login.
3. Return to CLAIRE HOME > Settings.
4. Enter the Worker URL and save it.
5. Run the connection test, then send a short test message in the Chat tab.

The app sends credentialed requests using the Access session cookie. iOS/Safari privacy settings may block third-party cookies; if so, we should adjust the hosting/authentication architecture rather than add a shared secret to the public app.

## Current scope

- Text chat through Cloudflare Workers AI.
- Claire persona instructions stored server-side.
- Local conversation history, export/restore, loading/error states, connection test, and clear-history action.
- Calendar, Todoist, and project tool calls are not connected yet.
- The app does not silently attach task, memo, or calendar data to prompts.