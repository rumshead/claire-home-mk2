# CLAIRE HOME — LIFE EDITION

A personal-space PWA for daily life, health, food discoveries, and personal projects.

## Main spaces
- **Home** — a quiet landing page, quick access to Health, Gourmet Log, and personal projects.
- **Health** — local Apple Health / Fitness import, activity summaries, and the latest seven workout rows.
- **Gourmet Log** — local restaurant journal with photos, visit date, area, cuisine, budget, rating, dishes, drinks, wine, revisit flag, notes, and search.
- **Projects** — personal projects and archives. Círculo is retained as a long-term business archive; PROJECT CREA, STUDY, and PROJECT CLAIRE remain personal workspaces.
- **Memory** — user-curated structured memory and ordinary notes.

## Removed from the daily interface
Work-oriented schedule, task, calendar, Todoist, and briefing screens are no longer part of the main navigation. Existing compatibility code and hidden legacy views remain in the source for safe migration; they are not presented as daily features.

## Data migration and preservation
On the first launch of this Life Edition, the app makes a one-time local backup of the previous CLAIRE HOME data in browser localStorage under `claire-home-pre-life-edition-backup-v2`. The local safety copy excludes Himawari-labelled records and retired calendar / non-Círculo Todoist data. The active workspace then removes Himawari records, calendar caches, briefing checkpoints, and non-Círculo Todoist records. Círculo records and other personal project data are retained. The migration is local to the current browser and is not uploaded.
Gourmet Log entries and compressed photos are stored in the same local browser database. Use the app's JSON export regularly. Data does not automatically sync between devices.

## Privacy and free-tier policy
- No analytics or third-party tracking.
- Health and Gourmet Log data remain local to the device.
- No paid Cloudflare features, billing changes, or paid AI fallback are introduced. A private Cloudflare D1 knowledge store and manual memory sync UI are prepared for the Free plan; the live database is not active until the owner provisions it, applies the migration, and binds it to the Worker.
- The visible app has no chat tab, chat screen, chat composer, or chat-based memory suggestion UI. Legacy chat markup and transcript data are retained only in hidden compatibility storage; they are not presented or sent to AI. The Worker retains legacy chat routes for compatibility, while the Memory view uses its authenticated connection only for explicit private knowledge sync.

## Deploy
The GitHub Pages workflow deploys the static PWA from the repository root. After the commit is published, open the Pages URL on iPhone and refresh the installed PWA. If the old screen remains, use the in-app update control or close and reopen the PWA.
