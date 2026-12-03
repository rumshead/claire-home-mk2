# CLAIRE HOME MK2

Personal command-center PWA prototype.

## Included
- Claire’s Topics secretary dashboard with daily/afternoon briefing, Google Calendar read-only schedule, To-Do priorities, and local health/commute snapshots
- Task detail workspace: descriptions, due dates, priority, project assignment, next actions, notes, step checklists, and automatic progress percentages
- Consistent completion state: finishing every step completes the task; reopening a task resets its unfinished steps
- Task cards show project labels, importance, status, progress, and the next action at a glance
- Project detail workspace: editable project goals, linked tasks, and completion progress
- Local task management (add, complete, filter, delete)
- Project list management
- Personal memo storage and curated structured memory records
- Confirmed memory context can be explicitly enabled or disabled for AI chat
- User-triggered AI memory suggestions with per-item approval; nothing is saved automatically
- JSON backup and non-destructive merge import (existing tasks and memos are preserved)
- Claire chat UI with local conversation history and a secure Cloudflare Workers AI adapter
- Universal settings center opened from the persistent top-right gear button
- Password-authenticated, short-lived Worker sessions for PWA-to-Worker requests
- Todoist read-only snapshot sync into the PWA without deleting local-only data
- AM 07:00 and PM 15:00 first-open refresh checkpoints for daily briefing data
- Apple Health export.xml import plus a local Shortcuts URL-fragment handoff for Apple Fitness workout history and optional JSON daily health snapshots (local-only); dashboard shows the seven most recent workouts across imported dates
- In-app manual update check and reload control
- Network-first service worker updates with offline fallback
- PWA manifest and app icon

## Deploy with GitHub Pages
1. Open the repository Settings.
2. Open **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then Save.
5. Wait for the Pages deployment to finish. The site URL is shown in Settings > Pages.
6. Open that URL in Safari on iPhone, tap Share, then **Add to Home Screen**.

## Data and privacy
The app stores tasks, projects, memos, structured memories, and chat history in this browser's localStorage. Todoist snapshots are merged into this local data; local-only records are preserved. They are not uploaded to GitHub and are not automatically synchronized to another device. Confirmed structured memories are sent with chat requests only while the memory-context toggle is enabled; the Worker validates and limits this context. A separate, user-triggered memory-suggestion action sends only the most recent 12 chat messages to Workers AI to propose up to five candidates. Each candidate requires explicit approval before saving. This may use the included Workers AI Free allocation. Ordinary memos, tasks, and the full workspace are not automatically sent. Export a JSON backup before clearing browser data or switching devices. The repository is public, so do not commit personal notes, secrets, API keys, or private records.

## Not connected yet
Google Calendar uses Google Identity Services and the read-only Calendar API; configure a Google OAuth Web Client ID and authorize the app. The client ID and cached event summaries are stored locally; access tokens remain in memory only, so a fresh app session may require re-authorization. Apple Fitness / Health workouts can be imported from export.xml inside the Health app's Export All Health Data ZIP, or handed off locally from an iPhone Shortcut using the free Actions app's Find Workout action. Imports are parsed locally and never automatically sent to Workers AI. Todoist sync is read-only from Todoist into the PWA and requires the Worker secret `TODOIST_API_TOKEN`. Live AI chat requires deploying the optional Cloudflare Worker, configuring its Workers AI binding, and setting Worker Secrets for password authentication; see `docs/CHAT_API_SETUP.md`. The app is not an always-on background agent.

## Development
Static HTML/CSS/JavaScript. No build step required.

- Task-specific Claire rooms: every task automatically receives a persistent color, separate chat history, and dedicated room memory; switching rooms restores the matching context.
- Embedded task mini chat: chat directly below the task progress summary in a task detail view, sharing the same transcript as that task's full chat room; mobile input avoids iOS focus zoom.
- Task detail on touch devices supports a rightward swipe from the left screen edge to close.
- On touch devices, horizontal swipes navigate the main tabs in order (Overview, Tasks, Projects, Chat, Calendar, Memory); vertical scrolling and interactive controls are left alone.

- Main-tab changes settle with a 800 ms, slow and gentle directional ease-out transition after the swipe is released; the page does not track the finger horizontally.


### Apple Health / Fitness import format

For workout history, export all data from the iPhone Health app, save the ZIP to Files, extract it, then select export.xml in CLAIRE HOME. The XML parser reads the file incrementally and imports activity, date, duration, distance and active energy when present. Legacy JSON snapshots remain supported. Supported fields: `date` (YYYY-MM-DD), `steps`, `walkingDistanceKm`, `cyclingDistanceKm`, `sleepHours`, `activeEnergyKcal`, optional `commute[]`, and optional `workouts[]` entries with `type`, `name`, `startTime`, `distanceKm`, `durationMinutes`, `activeEnergyKcal`, `routeSummary`, and `source`. Apple Health XML workouts are imported directly from the export file. Raw GPS route GPX files are not currently rendered. Import from Claire’s Topics. The app retains up to 30 daily snapshots locally.


For the Apple Fitness / Health workflow, including the optional Shortcut handoff, see [docs/STRAVA_HEALTH_IMPORT.md](docs/STRAVA_HEALTH_IMPORT.md). The PWA does not access HealthKit directly; a Shortcut/Actions handoff is required. GPS route GPX files are not yet rendered.

### Google Calendar setup

Create an OAuth 2.0 Client ID of type **Web application** in Google Cloud Console. Add the published site origin (for example `https://rumshead.github.io`) to Authorized JavaScript origins, enable the Google Calendar API, and use the client ID in the Calendar view. The requested scope is `calendar.readonly`; the app does not write calendar data. Google access tokens are memory-only; after a fresh PWA launch, re-authorization may be needed to fetch live events. Cached event summaries remain visible.

### Health and commute privacy

The daily briefing is generated locally from available records and does not call Workers AI. Health samples are not sent to Google, Cloudflare, or the chat endpoint by this feature. The app imports the Apple Health export.xml selected by the user, plus the legacy optional JSON format. Automatic background transfer from Apple Health is not available to a static PWA.
