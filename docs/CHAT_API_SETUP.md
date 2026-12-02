# CLAIRE HOME — Chat API setup

The PWA chat client and a server-side API adapter are now included. The live connection is not enabled until the Worker is deployed and its secrets are configured.

## One-time setup still required
1. Create/select a Cloudflare account and enable Workers.
2. Create an OpenAI API project/key and configure a small usage budget/alert.
3. From `worker/`, deploy the Worker using the steps in `worker/README.md`.
4. Enter the Worker URL and the private app token in CLAIRE HOME > Settings.
5. Run the connection test, then send a short test message.

No OpenAI API key or private token belongs in this repository. The browser stores only the app bearer token locally on the user's device. Conversation history remains in localStorage and can be deleted from the Chat tab.

## Current scope
- Real text chat through the OpenAI Responses API.
- Claire persona prompt held server-side.
- Local conversation history, export/restore, loading/error states, connection test, clear-history action.
- No calendar/Todoist/project tool calls yet; no app data is silently added to prompts.
- Voice, server-side identity, robust rate limiting, cloud sync, and external action confirmations are later phases.
