# CLAIRE HOME Chat API — Cloudflare Workers AI

This Worker uses Cloudflare Workers AI directly. It does not call OpenAI or any other paid API.

## Free-only design

- Keep the Cloudflare account on the Workers Free plan.
- Workers AI currently includes 10,000 Neurons per day at no charge.
- When the free allocation or another Free-plan limit is reached, requests fail until the limit resets. This Worker has no paid fallback and does not upgrade the account.
- Do not enable a Paid plan or add prepaid AI Gateway credits.
- The selected model is `@cf/google/gemma-4-26b-a4b-it`, listed by Cloudflare as available on Workers Free.

## Authentication and security

- **Cloudflare Access is mandatory.** Protect this Worker behind Access for **All traffic**, and create an Allow policy for the user's own email address.
- The app uses the Cloudflare Access browser session cookie. It stores no shared API token or password.
- The Worker rejects requests missing Cloudflare's Access JWT assertion header as a deployment-safety check. Cloudflare Access itself must enforce authentication; the header-presence check is not a substitute for Access.
- The app sends a simple cross-origin request (`text/plain`) to avoid an unauthenticated CORS preflight. The Worker only allows the GitHub Pages origin and credentialed requests.
- Safari/iOS may restrict third-party cookies. If login succeeds but the app cannot connect, check browser cookie settings; we may need to adjust the hosting/authentication architecture.

## Deploy

Deploy from a computer with Wrangler:

```sh
npm install -g wrangler
wrangler login
wrangler deploy
```

No app token or provider API key is needed.

## Dashboard setup

1. Open Workers & Pages and create a Worker named `claire-home-chat`.
2. Deploy the code in `src/index.js`.
3. Add a Workers AI binding named `AI`.
4. Set `AI_MODEL` = `@cf/google/gemma-4-26b-a4b-it`.
5. In the Worker's Access tab, choose **Protect this Worker behind Access** and protect **All traffic**.
6. Create an Allow policy limited to the email address used by the user.
7. Keep the account on Workers Free. Do not enable billing or paid add-ons.

## API

- `GET /health` returns service status and model.
- `POST /chat` accepts `{ "messages": [{ "role": "user", "content": "..." }] }`.
- Conversation history remains in the browser and is sent to Workers AI for each reply.
- The Worker does not store conversation history.