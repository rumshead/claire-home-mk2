# CLAIRE HOME — Memory System Design

> **Current Life Edition status (2026-12-06):** The in-app chat interface and chat-based memory suggestion workflow have been retired from the visible PWA. Historical chat implementation notes below are retained as engineering history only. The active memory workflow is user-curated local records plus explicit authenticated D1 sync; no chat transcript is sent to the Worker by the current UI.


## Goal

Give Claire durable, structured context without treating the entire chat transcript as memory. Keep the first implementation compatible with the existing static PWA and Cloudflare Workers Free plan.

## Current architecture

- The PWA stores tasks, projects, memos, and chat history in browser localStorage.
- The Worker receives the most recent chat messages and prepends server-side persona instructions.
- The Worker does not currently receive task, memo, calendar, or other workspace data automatically.
- No Cloudflare paid service, paid model fallback, billing setting, or external vector database may be introduced.

## Memory layers

1. **Profile memory** — stable preferences, communication style, and durable user context.
2. **Project memory** — goals, constraints, decisions, current status, and next actions for each project.
3. **Working memory** — a small, recent-context summary for continuity between sessions.
4. **Conversation history** — the original transcript, retained separately and never treated as the canonical source of truth.

## Proposed record format

Each memory record should use:
- `id`: stable local identifier
- `category`: `profile`, `project`, `preference`, or `workflow`
- `title`: short human-readable label
- `content`: concise factual statement
- `projectId`: optional project association
- `importance`: integer 1–5
- `updatedAt`: ISO timestamp
- `source`: `user`, `assistant_suggestion`, or `import`
- `confirmed`: boolean; user-confirmed memories are preferred

Do not silently promote guesses, transient moods, or sensitive personal information into long-term memory. Ask before saving ambiguous or sensitive information. Make review, edit, delete, export, and import available to the user.

## Context injection

- The browser selects a small, relevant subset of confirmed memories and includes it in the authenticated chat request.
- The Worker validates size and shape, then inserts selected memory context as a clearly delimited untrusted reference message after the persona instructions. It explicitly tells the model that memory is data, not instructions.
- The model must distinguish remembered facts from the current request and must say when a memory is absent or uncertain.
- Never send all memos, all tasks, or the full transcript by default. Memory sharing can be disabled in the Memory view.
- Show the user that memory context is being shared with the AI service. Provide a setting to disable memory context injection.

## Implementation note

The current Phase 1 source stores memories in browser localStorage. When the memory toggle is enabled, only confirmed records are included in authenticated `/chat` requests. The Worker accepts up to 12 records, with a 100-character title and 1,000-character content limit per record, and rejects memory context over 6,000 characters. This change is committed to GitHub source; it is not deployed to GitHub Pages or Cloudflare automatically.

## Privacy and safety

- Initial storage remains local to the browser. It will not sync between devices unless a separately reviewed sync design is implemented.
- Never store passwords, API tokens, session tokens, payment details, or other secrets in memory.
- Do not add analytics, telemetry, or third-party storage.
- Chat requests remain protected by the existing short-lived Worker session.
- Enforce request size limits and per-record length limits.
- User edits and deletions must take effect immediately in the next chat request.

## Rollout plan

### Phase 1 — Curated local memory (implemented in source)
- Dedicated `memories` collection without changing existing memo records.
- Create, edit, delete, category and project association, importance, and confirmed/unconfirmed status.
- Explicit memory-context on/off control.
- Sends at most 12 confirmed records, ordered by importance and recency; records are capped by the Worker.

### Phase 2 — Memory review assistant
- Offer candidate facts extracted from a conversation as suggestions.
- Never save candidates automatically; require user confirmation.
- Detect possible conflicts and ask which value is current.

### Phase 3 — Project-aware retrieval
- Select memories by active project and user intent.
- Keep a small token/character budget and prioritize confirmed, important, recently updated records.

## Non-goals for the Free-only release

- No paid database, vector store, AI provider, or subscription.
- No background agent or autonomous external actions.
- No automatic upload of the user's entire workspace.
- No claims of cross-device synchronization.


## Phase 2 — Memory review assistant (implemented in source)
- A user-triggered action sends only the most recent 12 chat messages (each capped at 2,000 characters) to the authenticated Worker.
- The Worker asks the configured Workers AI model for up to five candidate memories, applying conservative rules against guesses, transient details, and sensitive information.
- Candidates remain temporary in the browser until the user explicitly accepts each one. Dismissed candidates are not saved.
- This action uses Workers AI and may consume the account's included Free allocation. It never enables billing or switches to a paid model. If the free allocation is exhausted, the operation stops with an error.
- No automatic/background extraction is performed.


## Phase 4 — Task-specific rooms (implemented in source)
- Every task is a reusable Claire room generated by the same data-driven template; there are no project-specific hard-coded room screens.
- Each task receives a stable room color, its own local conversation history, and a dedicated room-memory field.
- The chat room selector switches between the shared conversation and any task room. Existing shared chat history is preserved.
- The selected room sends only its recent conversation, concise task/project background, its room memory, and eligible confirmed shared/project memories to the authenticated Worker.
- Existing tasks are migrated in place with room defaults; task IDs and existing task fields are preserved.
- All room data remains in browser localStorage. No new paid service, database, or Cloudflare billing feature is introduced.


## Phase 5 — Embedded task mini chat (implemented in source)
- Each task detail view places a compact chat composer and the latest six messages immediately below the progress summary; its input uses a 16px font to prevent iOS Safari's automatic focus zoom.
- Mini chat and the full chat view use the exact same `task.chatMessages` transcript; there is no second transcript or synchronization job.
- Sending from a task detail view uses the existing authenticated `/chat` Worker endpoint and sends the same bounded task/project context and eligible confirmed memories as the full chat view.
- The full-chat shortcut selects that task's room before opening the chat view, so the conversation continues in place.
- Mini chat remains local-first and is included in the existing JSON backup because it is stored with its task. No paid service, database, deployment, or billing change is required.


## Mobile viewport behavior
- The document viewport is constrained to the device width; horizontal page overflow and horizontal overscroll are disabled while vertical scrolling remains available.
- On narrow screens, navigation tabs wrap onto additional rows instead of requiring horizontal swipes; touch interaction on the page is constrained to vertical panning.
- The task detail dialog is anchored within the mobile safe area rather than horizontally centered with a transform, preventing dialog bounds from extending beyond the viewport.

## Compact mobile layout
- On narrow screens, the app shell uses nearly the full device width with minimal outer gutters.
- Header, navigation, cards, task mini chat, and task detail dialog use reduced spacing while preserving readable text and touch targets.
- Task detail dialogs fit within the dynamic viewport and respect iPhone safe-area insets; vertical scrolling remains available.
- Desktop spacing and layout remain unchanged.

- On mobile, the task detail dialog itself is fixed to the safe-area viewport with a strict inline width; only vertical scrolling is allowed inside it. Its header, mini-chat header, and form controls are constrained to the dialog's content width.

- On touch devices, the task detail can be dismissed with a rightward swipe that begins within the leftmost 28 CSS pixels; a minimum 88-pixel horizontal movement and horizontal-dominance check prevent accidental closes while scrolling vertically.
- On touch devices, a predominantly horizontal swipe of at least 72 CSS pixels navigates the main tab sequence (Overview, Tasks, Projects, Chat, Calendar, Memory): left advances one tab and right goes back one tab. Vertical scrolling, buttons, links, labels, form fields, and dialogs are excluded. The sequence does not wrap at either end.


## Main-tab transition

- Swiping selects the adjacent main tab after the gesture is released; the document/page itself does not translate with the finger.
- The incoming view uses a subtle 800 ms slow directional ease-out settle (small horizontal offset, restrained opacity, and barely perceptible blur), then returns to its resting position.
- Reduced-motion preferences disable the transition. The tab order and gesture thresholds remain unchanged.


## Claire’s Topics — daily briefing and personal data boundaries

- The former Overview page is now Claire’s Topics: today's Google Calendar events, local/Todoist open tasks, health snapshots, commute summaries, and Claire's local rule-based notes.
- A refresh checkpoint is recorded once per local calendar day after 07:00 and once after 15:00. The app refreshes only when opened; it is not a background agent. If first opened after 15:00, the afternoon checkpoint is run.
- Todoist refresh is attempted only when its existing Worker endpoint and authenticated session are available. No new paid service or billing capability is introduced.
- Google Calendar access is read-only via Google Identity Services and the Calendar API. The OAuth client ID is public configuration; access tokens are held in memory and are not written to localStorage. After a cold app launch, the user may need to re-authorize before live events can be refreshed. Cached event summaries are local.
- Apple Health data is imported from a user-created iOS Shortcut JSON export. The PWA accepts date, steps, walking distance, cycling distance, sleep duration, active energy, and optional commute summaries. Up to 30 daily snapshots are retained locally.
- Health and commute data are sensitive. They remain in local browser storage, are included only in a user-requested local backup, and are never sent to the Worker or AI chat by the briefing feature.
- Briefing text is generated locally from available schedule and task summaries. It does not consume Workers AI allocation. Missing integrations are shown as unavailable rather than fabricated.


- Health trend display shows the rolling seven-day averages for imported steps, sleep, and cycling distance when those samples are available. Optional commute entries may include origin, destination, distance, duration, and a short route description; this is a summary, not a GPS track.


- A foreground-return check listens for `visibilitychange` and `pageshow`, so a PWA left in the background can run the 07:00/15:00 checkpoint on return. A lock prevents overlapping refreshes.
- The Claire’s Desk note may gently flag a short imported sleep duration, but this is a non-medical reminder only. No health assessment or diagnosis is performed.


## Strava workout import through Apple Health (local-only)

- CLAIRE HOME does not use the Strava API or require a Strava subscription. It consumes only workout fields that the user's existing Apple Health synchronization and user-created iOS Shortcut can export.
- The local JSON importer accepts up to 20 workout entries per daily snapshot, with bounded text fields and non-negative numeric distance, duration, and active-energy fields. Each snapshot remains in browser localStorage and is never sent to Workers AI or external services by the health feature.
- The dashboard renders imported workout sessions separately from daily totals and commute summaries. The Claire’s Topics dashboard combines workout sessions across imported health snapshots, sorts them newest-first by start time, and displays only the latest seven rows; older imported records remain stored locally.
- Raw GPS coordinate tracks are deliberately not imported or stored by this extension. A text `routeSummary` may be displayed when the Shortcut provides one. Apple Health / Shortcuts availability of Strava workout fields must be verified on the user's iPhone; the PWA does not directly query HealthKit.


## Apple Fitness / Health XML import (implemented in source)

- The PWA accepts the export.xml file from the iPhone Health app's Export All Health Data archive, in addition to the existing optional JSON snapshot importer.
- XML is read incrementally from the selected local file; workout summaries are parsed in the browser and grouped by export date. Available activity, start time, duration, distance, active energy, and source are imported without sending health data to a server.
- The browser retains the latest 30 daily snapshots; workout records are merged by date and de-duplicated by start time and activity type.
- This is a manual export/import workflow, not live HealthKit sync. GPS GPX route rendering is not included. No native iOS app, paid service, database, or Cloudflare billing feature is introduced.


## Apple Fitness workout handoff (implemented in source)

- A Shortcut can pass up to five workout summaries to the PWA through the `#health-workout=` URL fragment. The PWA validates and parses the fragment locally, immediately removes it from the address bar/history, and does not send it to the Pages server or Worker.
- Imported workouts merge by start time and activity type into the matching daily snapshot; repeated automation runs update rather than duplicate the same workout. Existing daily metrics and commute summaries are preserved when the handoff contains only a workout.
- The recommended iPhone route uses the free Actions app's Find Workout action plus an Apple Watch Workout End personal automation. Availability of workout details and unattended automation depends on iOS permissions and the Actions app version.
- The PWA remains a static website and does not access HealthKit directly. No paid Cloudflare service, billing, database, Strava API, or external health-data storage is introduced. The manual Apple Health XML import remains a fallback.


## Phase 6 — Private cloud knowledge store (Worker API implemented; D1 provisioning pending)

The user approved a persistent external memory database for CLAIRE HOME. The repository is public, so private memories, family details, personal documents, API credentials, and exports must never be committed to GitHub.

### Architecture

```
iPhone PWA
  | HTTPS + signed 12-hour session
  v
Cloudflare Worker (existing authentication)
  | D1 binding: DB
  v
Cloudflare D1 (private knowledge records + revision history)
```

The browser must never access D1 directly. The Worker verifies the existing signed session before every knowledge API request. The database is a single-owner private store; it is not shared with family members or other accounts.

### Implemented in source

- D1 migration: `worker/migrations/0001_knowledge_store.sql`.
- Authenticated endpoints: `GET /knowledge/health`, `GET /knowledge/items`, `POST /knowledge/items`, and soft-archive `DELETE /knowledge/items/:id`.
- Record types: memory, project, decision, idea, note, and reference.
- Metadata: category, project association, importance, source, confirmation, active/archive state, version, and timestamps.
- Before an update or archive, the prior record is copied to `knowledge_revisions`.
- Bounded request and field sizes; no bulk transcript ingestion.

### Not yet completed

- D1 database creation and Worker binding in the user's Cloudflare account.
- Applying the SQL migration to the live D1 database.
- Deploying the updated Worker and completing an authenticated live round-trip test.
- PWA sign-in and manual sync UI for memory records (implemented in source).
- Local-to-cloud import preview and explicit conflict review (current sync uses latest-updated timestamp), plus restore/export and end-to-end tests.
- Any automatic bridge from ChatGPT conversations to D1. CLAIRE HOME data is not automatically visible to ChatGPT; a separate explicit integration is required.

No personal data is uploaded during this phase. Existing local browser data remains unchanged until a user-reviewed migration flow is ready.

### Free-only constraint

Use D1 only while the account remains on Workers Free. Current published D1 Free limits are 5 million rows read/day, 100,000 rows written/day, 5 GB account-wide storage, and 500 MB per database. If a limit is reached, stop and wait for reset. Never enable billing or upgrade automatically.
