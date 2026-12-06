# CLAIRE HOME — Legacy chat API setup

> **Retired from the Life Edition UI (2026-12-06):** The instructions below describe a previous chat interface and are retained only for historical reference. Do not follow the chat-tab setup steps for the current app. Current Worker use is limited to explicit authenticated private-memory sync. Keep Cloudflare on the Free plan.


CLAIRE HOME chat uses Cloudflare Workers AI. It does not use the OpenAI API and requires no paid provider API key.

## Free-only configuration

1. Keep the Cloudflare account on the Workers Free plan.
2. Do not upgrade to Workers Paid, enable billing, or add prepaid AI Gateway credits.
3. When a Free-plan quota is exhausted, requests stop until the limit resets. There is no paid fallback.

## Worker authentication

Cloudflare Zero Trust / Access is not used. The Worker authenticates the owner with a private passphrase and issues a signed session token.

In Cloudflare Dashboard, open **Workers & Pages → claire-home-mk2 → Settings → Variables and Secrets** and add these as **Secret** values:

- `APP_PASSWORD`: a unique passphrase of at least 16 characters.
- `SESSION_SIGNING_KEY`: at least 32 random characters; 64 hexadecimal characters are recommended.
- `TODOIST_API_TOKEN`: the Todoist personal API token (needed only for task sync).

Never put secrets in the public GitHub repository, PWA settings, or chat. Do not send the passphrase or tokens to ChatGPT. You can also set secrets from the `worker` directory with `npx wrangler secret put SECRET_NAME`.

## Deploy and connect

1. Deploy the Worker code from the repository's `worker` directory. Keep the Workers Free plan; do not enable billing.
2. Copy the deployed Worker URL.
3. Open CLAIRE HOME → Settings.
4. Enter the Worker URL and save it.
5. Enter your dedicated passphrase in the authentication section and log in.
6. Run the connection test, then try a short message in the Chat tab.
7. Use **Todoistと同期** to import tasks after login.

The PWA stores the signed 12-hour session token in this browser's localStorage. The Worker validates it on every private request. Logging out removes the local token; the passphrase and signing key remain server-side.

## Current scope

- Text chat through Cloudflare Workers AI.
- Claire persona instructions stored server-side.
- Local conversation history, connection test, loading/error states, and clear-history action.
- Todoist read-only snapshot sync; no write-back or deletion.
- Google Calendar is not connected.
- The app does not silently attach task, memo, or calendar data to prompts.
