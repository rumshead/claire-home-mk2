# CLAIRE HOME — LIFE EDITION

A personal-space PWA for daily life, health, food discoveries, personal projects, and user-curated knowledge.

## Main spaces
- **Home** — the landing page and quick access to personal areas.
- **Health** — local Apple Health / Fitness import, daily activity summaries retained for up to 365 days, and the latest seven workout rows. An optional Syntropy iPhone webhook can send daily Apple Health JSON directly to the private D1 health endpoint. A scoped write-only token is issued by the authenticated Worker; health data is not sent to Workers AI. See `health-setup.html`.
- **Gourmet Log** — a local restaurant journal with photos, visit date, area, cuisine, budget, rating, dishes, drinks, wine, revisit flag, notes, and search.
- **Projects** — personal projects and archives.
- **Memory** — user-curated structured memories and ordinary notes, with explicit synchronization to the private D1 store.
- **Settings** — local JSON backup/merge-restore, connection settings, and privacy controls.

## Interface boundaries
- There is no visible in-app chat tab, chat composer, or transcript-based memory workflow.
- Legacy chat markup and Worker routes remain only for compatibility; they are not part of the current daily interface.
- Work-oriented schedule, calendar, Todoist, and briefing screens are not current navigation features.

## Data locations
- Tasks, projects, memos, health records, gourmet entries, and locally curated memories are stored in this browser's localStorage. When health cloud sync is explicitly enabled, daily health snapshots are also stored in the private D1 database.
- **Memory** records are synchronized only after the owner explicitly confirms the sync preview. **Health** records are sent only after the owner enables the scoped health-sync token and configures the iPhone webhook.
- D1 is accessed only by the authenticated Worker. The database ID, credentials, and personal records must never be committed to this repository.
- The sync is manual; it does not run in the background. The sync preview is read-only until the owner confirms.
- JSON export and merge-restore cover the local PWA data. They are not a backup or restore mechanism for the D1 database.
- Local browser data does not automatically sync between devices. Gourmet Log data remains local. Health snapshots can be stored in private D1 when enabled.

## Deployment and privacy
- The GitHub Pages site is built from this repository by the Pages workflow.
- The repository source is public. Do not put personal records, credentials, API tokens, private prompts containing personal profile facts, or database identifiers in commits.
- D1 data is stored server-side and is not included in the public repository.
- No analytics or third-party tracking are included.
- Cloudflare Workers and D1 must remain on the Free plan. Do not enable billing, upgrade plans, add paid services, or configure paid fallbacks. If a Free allowance is exhausted, stop and wait for reset.

## Current infrastructure status
- Cloudflare Worker: `claire-home-mk2`
- D1 database: `claire-home-memory`
- D1 schema: `worker/migrations/0001_knowledge_store.sql` plus `worker/migrations/0002_health_sync.sql` for private health snapshots and scoped write-only webhook tokens.
- The owner has confirmed successful authenticated memory synchronization after creating the D1 database, applying the initial migration, and adding the `DB` binding in the Cloudflare dashboard. Apply migration `0002_health_sync.sql` before enabling the health webhook.
- The Worker dashboard binding is authoritative for the currently deployed service. The commented Wrangler template intentionally contains no database ID; do not deploy from Wrangler until a valid binding configuration is supplied locally.

## Deploy
The GitHub Pages workflow deploys the static PWA from the repository root. After a successful workflow run, refresh the installed PWA on iPhone. If the old screen remains, use the in-app update control or close and reopen the PWA.
