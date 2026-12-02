# CLAIRE HOME — Memory System Design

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
- The Worker validates size and shape, then inserts the selected memory context as a clearly delimited untrusted context message. It must never be treated as system instructions.
- The model must distinguish remembered facts from the current request and must say when a memory is absent or uncertain.
- Never send all memos, all tasks, or the full transcript by default.
- Show the user that memory context is being shared with the AI service. Provide a setting to disable memory context injection.

## Privacy and safety

- Initial storage remains local to the browser. It will not sync between devices unless a separately reviewed sync design is implemented.
- Never store passwords, API tokens, session tokens, payment details, or other secrets in memory.
- Do not add analytics, telemetry, or third-party storage.
- Chat requests remain protected by the existing short-lived Worker session.
- Enforce request size limits and per-record length limits.
- User edits and deletions must take effect immediately in the next chat request.

## Rollout plan

### Phase 1 — Curated local memory
- Add a dedicated memory record collection without changing existing memo records.
- Add create, edit, delete, category filter, and confirmed/unconfirmed status.
- Add explicit memory-context on/off control.
- Add only confirmed, relevant records to chat requests.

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
