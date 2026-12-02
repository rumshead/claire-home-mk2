# CLAIRE HOME Chat API (Cloudflare Worker)

This is a minimal single-user API adapter. The OpenAI key stays in a Cloudflare Worker secret; it is never placed in the public PWA.

## Prerequisites
- A Cloudflare account with Workers enabled.
- An OpenAI API project/key. API usage is billed separately from a ChatGPT subscription; set a usage budget/alert before enabling.
- Node.js and Wrangler CLI.

## Deploy
From this directory:

```sh
npm install -g wrangler
wrangler login
wrangler secret put OPENAI_API_KEY
wrangler secret put CLAIRE_APP_TOKEN
wrangler deploy
```

For `CLAIRE_APP_TOKEN`, generate a long random value (at least 32 random bytes). Store it in a password manager, not in GitHub. Enter the same value into CLAIRE HOME > Settings. The endpoint URL is the Worker URL printed by Wrangler.

## Optional model configuration
The default model is `gpt-6.2-astra`. To change it, update `OPENAI_MODEL` in `wrangler.toml` to a model enabled for your API project and redeploy.

## Security notes
- The PWA origin is restricted to `https://rumshead.github.io` by default. If the Pages hostname changes, update `ALLOWED_ORIGIN`.
- The Worker requires a bearer app token on both `/health` and `/chat`.
- The OpenAI API key is a Worker secret only.
- Requests are limited to 20 recent messages, 4,000 characters each, and 32 KB declared body size.
- Provider error bodies and secrets are not returned to the browser.
- Conversation history is held in browser localStorage. It is sent to OpenAI for each reply; it is not stored by this Worker. The API request sets `store: false`.
- This simple shared-token setup is intended for one personal user. Do not distribute the app token. Rotate it if exposed. For broader use, add Cloudflare Access or per-user identity and durable rate limiting.
- Configure API spend alerts/limits in the OpenAI platform. Cloudflare Worker availability and limits depend on your account plan.

## API
- `GET /health` — authenticated health check.
- `POST /chat` — authenticated JSON body: `{ "messages": [{ "role": "user" | "assistant", "content": "..." }] }`.
