# CLAIRE HOME Chat API — Cloudflare Workers AI

This Worker uses Cloudflare Workers AI directly. It does not call OpenAI or any other paid API.

## Free-only design

- Keep the Cloudflare account on the Workers Free plan.
- Workers AI includes a daily free allocation of 10,000 Neurons.
- When the free allocation or another Free-plan limit is reached, requests fail until the limit resets. This Worker has no paid fallback and does not upgrade the account.
- Do not enable a Paid plan or add prepaid AI Gateway credits if the requirement is strictly zero cost.
- The selected model is `@cf/google/gemma-4-26b-a4b-it`; change `AI_MODEL` only to another model available on the Free plan.

## Deploy

The Worker source and `wrangler.toml` are ready in this folder. You can deploy with Wrangler from a computer, or create a Worker in the Cloudflare dashboard and paste `src/index.js`, then add the Workers AI binding named `AI`.

For Wrangler deployment:

```sh
npm install -g wrangler
wrangler login
wrangler secret put CLAIRE_APP_TOKEN
wrangler deploy
```

Generate a random app token with at least 32 random bytes. Store it privately and enter the same value into CLAIRE HOME > Settings. Never commit it to GitHub or send it in chat.

## Dashboard setup

1. Open Workers & Pages and create a Worker named `claire-home-chat`.
2. Open the Worker settings and add a Workers AI binding with variable name `AI`.
3. Add the variable `ALLOWED_ORIGIN` = `https://rumshead.github.io`.
4. Add the variable `AI_MODEL` = `@cf/google/gemma-4-26b-a4b-it`.
5. Add the secret `CLAIRE_APP_TOKEN` with a long random value.
6. Deploy the code in `src/index.js`.

## Security and limits

- CORS is restricted to the CLAIRE HOME GitHub Pages origin.
- The Worker requires a bearer app token on `/health` and `/chat`.
- No OpenAI API key or paid provider key is used.
- Conversation history stays in the browser and is sent to Cloudflare Workers AI for each reply.
- The Worker does not store conversation history.
- This is a single-user shared-token design. Do not distribute the app token.
- Cloudflare Free limits apply. Usage above the daily free allocation fails rather than triggering paid fallback.
