# CLAIRE HOME Worker — private memory API and legacy compatibility

The Worker provides password-session authentication and an authenticated Cloudflare D1 knowledge API. A legacy Workers AI chat route remains in the source for compatibility, but the current PWA does not expose or call an in-app chat interface.

## Free-only policy
- Keep the Cloudflare account on the Workers Free plan.
- Do not upgrade to Workers Paid, enable billing, add prepaid AI Gateway credits, or add paid fallbacks.
- When a Free-plan quota or limit is reached, stop and wait for the limit to reset.
- Check the Cloudflare dashboard for current allowance and usage; published limits can change.

## Authentication and security
- Cloudflare Access is not required. The Worker uses a dedicated password and short-lived signed sessions.
- `APP_PASSWORD` must be a unique passphrase of at least 16 characters.
- `SESSION_SIGNING_KEY` must contain at least 32 random characters; 64 hexadecimal characters are recommended.
- Store both as Cloudflare Worker Secrets. Never put secrets in GitHub, `wrangler.toml`, the PWA, or a chat message.
- Successful login returns a signed bearer token valid for 12 hours. The PWA stores the token in this browser's localStorage and sends it in the Authorization header.
- Login throttling is best-effort per Worker isolate, not a globally durable rate limiter. Use a strong, unique passphrase.
- Browser requests are restricted by CORS to `https://rumshead.github.io`. CORS is not a substitute for authentication; every private endpoint still requires a valid session.
- Do not put personal profile facts or private user records in this public repository. The repository itself is public.

## Required Worker configuration
Cloudflare Dashboard → **Workers & Pages → claire-home-mk2 → Settings**:

### Secrets
- `APP_PASSWORD` — private passphrase, at least 16 characters.
- `SESSION_SIGNING_KEY` — random signing key, at least 32 characters.

The old Todoist secret is not required for the current Life Edition interface.

### D1 binding
- Binding variable: `DB`
- Database: `claire-home-memory`
- Migration: `worker/migrations/0001_knowledge_store.sql`

The owner has confirmed that the D1 database was created, the migration executed successfully, the `DB` binding added in the Cloudflare dashboard, and an authenticated memory sync completed.

The dashboard-managed binding is the active deployment configuration. The `worker/wrangler.toml` D1 block is intentionally left commented because the database ID is not stored in this public repository. Do not run `wrangler deploy` from this template as-is: a Wrangler deployment without the D1 binding could replace the working configuration. If a future Wrangler deployment is required, first add the real binding locally and keep the database ID out of Git.

## Deploy
The current Worker is managed from the Cloudflare dashboard. Do not change account plan or billing settings. Do not deploy a replacement Worker unless its Free-plan configuration, secrets, and D1 binding have been verified.

## API
- `GET /health` — public minimal service health check; contains no private records.
- `POST /auth/login` — verifies the passphrase and issues a 12-hour signed session.
- `GET /auth/verify` — verifies the bearer session.
- `GET /knowledge/health` — authenticated D1 connection and record-count check.
- `GET /knowledge/items` — authenticated, bounded listing of active records.
- `POST /knowledge/items` — authenticated create/update with revision snapshots.
- `DELETE /knowledge/items/:id` — authenticated soft archive with revision snapshot.

All knowledge routes require a valid signed Worker session. The database is never queried directly from browser JavaScript. The app's explicit sync preview is read-only; writes and archive operations begin only after the owner confirms.

## Data model
- `knowledge_items`: memory, project, decision, idea, note, and reference records with importance, confirmation state, status, timestamps, and version.
- `knowledge_revisions`: snapshots of earlier records before update or archive.
- Deletes are soft-archives; revision history is retained.

## Backup and recovery boundaries
- The PWA's JSON export/merge-restore backs up local browser data only. It does not export D1 records.
- D1 revision rows are change history, not a complete point-in-time database backup.
- Before large imports or schema changes, use Cloudflare's D1 export/backup facilities if available on the current plan, and verify the current Free-plan limits. Never enable paid features to do so.
- The app currently has no dedicated D1 export/restore screen. Do not describe local JSON export as a cloud database backup.

## Privacy
Never send the D1 database ID, app passphrase, signing key, bearer session token, or personal records in chat or commit them to the public repository.
