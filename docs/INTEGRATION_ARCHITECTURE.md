# CLAIRE HOME — Integration Architecture

Updated: 2026-12-06

> **Current status:** The PWA is hosted on GitHub Pages and uses an authenticated Cloudflare Worker with a D1 binding for explicit memory sync. Other workspace data remains local to the browser. The architecture notes below include historical proposals; do not treat old phase descriptions as proof that an integration is currently active.

## Current baseline

CLAIRE HOME MK2 is a static PWA hosted on GitHub Pages. Tasks, projects, memos, health records, Gourmet Log entries, and locally curated memories are stored in the current browser's localStorage. The Cloudflare Worker issues short-lived password-authenticated sessions and provides the private D1 knowledge API. Only structured memories are manually synchronized to D1 after a read-only preview and explicit confirmation. No visible chat UI or background synchronization is active.

## Non-negotiable security rules

- Never put Google OAuth client secrets, refresh tokens, API keys, or service-account private keys in this public repository or browser JavaScript.
- Do not treat ChatGPT connector access as credentials that the standalone PWA can reuse.
- Request the narrowest Google permissions possible. Calendar read-only access is the initial target.
- Keep personal calendar data out of GitHub commits, issue descriptions, screenshots, and public logs.
- Every external write (creating, editing, or deleting events) must require a clear user action and confirmation.
- Provide a disconnect/revoke path and explain where cached data is stored.

## Recommended connection shape

Use a small server-side integration layer between the PWA and Google APIs.

```
iPhone / Safari PWA
       |
       | HTTPS, short-lived app session
       v
Backend integration endpoint
       |
       | OAuth 2.0 access token held server-side
       v
Google Calendar API (read-only first)
```

The public GitHub Pages app must never call Google APIs with a client secret or long-lived refresh token. The backend owns OAuth callback handling, token refresh, scope enforcement, and response shaping.

A managed backend such as Supabase or a small Cloudflare Worker can host this layer. Choose one only after the user has created/selected the account and approved the deployment route. Do not create hidden paid dependencies.

## Phase 1 — Calendar read-only

### User experience
- Add a Calendar view to the app.
- Show today's events and the next seven days.
- Show calendar name, local start/end time, title, and location when present.
- Show clear states: Not connected, Connecting, Connected, and Error.
- Offer manual refresh and last-updated time.
- Do not silently create or modify events.

### API contract (backend to PWA)

```json
{
  "connected": true,
  "timezone": "Asia/Tokyo",
  "fetchedAt": "2026-12-02T09:00:00+09:00",
  "events": [
    {
      "id": "opaque-event-id",
      "calendarName": "職場",
      "title": "予定タイトル",
      "start": "2026-12-02T18:00:00+09:00",
      "end": "2026-12-02T19:00:00+09:00",
      "location": ""
    }
  ]
}
```

The example is a schema illustration, not real user calendar data. The backend should return only fields needed by the UI and should not expose Google access or refresh tokens.

## Phase 2 — Todoist

- Use a separate server-side integration and least-privilege scopes.
- Start with reading tasks and project names.
- Define a conflict policy before enabling writes.
- Keep local-only tasks distinguishable from Todoist-sourced tasks.
- Require confirmation for destructive or bulk changes.

## Phase 3 — Sync and resilience

- Add explicit sync status and timestamps.
- Handle expired sessions, revoked permissions, rate limits, and offline mode.
- Avoid duplicate imports using stable external IDs.
- Add export/restore tests before migrating local data.
- Document recovery and disconnect procedures.

## Decisions still requiring user approval

1. Backend provider and account (including any paid plan).
2. Google OAuth consent screen and redirect URI setup.
3. Whether the first release is read-only (recommended).
4. Whether any calendar event details may be cached on the device.

## Immediate next implementation tasks

1. Add a Calendar navigation/view with honest disconnected-state messaging.
2. Add a backend adapter boundary; no credentials in frontend code.
3. Add a test fixture clearly marked as sample data, never presented as live calendar data.
4. Implement the backend only after provider/account setup is approved.


## Phase 2A — Todoist shared task source (implemented foundation)

Todoist is the shared task source for ChatGPT and CLAIRE HOME. ChatGPT uses its connected Todoist integration; the PWA uses a Cloudflare Worker endpoint. The Worker reads the Todoist API v1 using the server-side `TODOIST_API_TOKEN` secret. The PWA authenticates to the Worker with a dedicated passphrase. The Worker issues a signed 12-hour bearer session; the PWA never receives the Todoist token. Cloudflare Zero Trust / Access is not required.

The first milestone is intentionally read-only from Todoist into the PWA:
- Fetch active tasks and projects.
- Merge by stable Todoist IDs and preserve local-only records.
- Never infer completion or deletion from an item missing from an active-task response.
- Show sync status and last-sync time.
- No write-back, deletion, or conflict resolution until a separate implementation is tested.

The shared-key UI has been removed: a static public PWA cannot safely hold a shared secret, and the ChatGPT Todoist integration does not use the PWA's Worker credentials.
