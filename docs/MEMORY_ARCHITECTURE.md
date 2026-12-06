# CLAIRE HOME — Memory System

> **Current status (2026-12-06):** The visible PWA uses user-curated local memories plus explicit authenticated Cloudflare D1 synchronization. The owner has confirmed a successful sync after provisioning D1, applying the SQL migration, and binding the database as `DB` on the Worker. There is no visible in-app chat, no automatic transcript extraction, and no background sync.

## Current architecture
- The static PWA is hosted on GitHub Pages.
- Local memories are stored in browser localStorage and shown in the Memory view.
- The Cloudflare Worker authenticates the owner with a password and a signed 12-hour session.
- The Worker accesses the D1 database through the server-side `DB` binding. Browser JavaScript never connects directly to D1.
- Sync begins with read-only checks of D1 health and active memory records. A confirmation preview shows local/cloud counts, uploads, updates, downloads, remote-newer records, and pending archives.
- Only after explicit confirmation does the PWA upload, download, or archive records.
- The current sync covers structured `memories` records only. It does not sync ordinary memos, projects, tasks, health records, or Gourmet Log entries.
- Sync is manual and device-local changes remain local until the user runs it.

## Memory record model
The D1 table `knowledge_items` stores:
- `id`: stable identifier shared between local and cloud copies
- `type`: `memory`, `project`, `decision`, `idea`, `note`, or `reference`
- `category`: profile, project, preference, workflow, or another short category
- `title` and `content`: concise human-readable fact or decision
- `project_id`: optional project association
- `importance`: integer 1–5
- `source`: user, assistant suggestion, import, or assistant
- `confirmed`: whether the user reviewed the record
- `status`: active or archived
- timestamps and version number

The `knowledge_revisions` table stores snapshots before updates and archive operations. Archive is a soft delete; it does not erase revision history.

## Conflict handling
- New local records are uploaded.
- A local record with a newer timestamp is uploaded as an update.
- A cloud record with a newer timestamp replaces the local copy after the user confirms the sync preview.
- Records present only in D1 are downloaded.
- Locally queued deletions are sent as cloud archive operations after confirmation.
- Equal timestamps leave the existing copies unchanged.
- The current API returns at most 500 active records per request. The app must stop rather than silently treat a truncated result as a complete database.

## Privacy and Free-plan guardrails
- Do not put personal profile facts, credentials, tokens, D1 IDs, or personal records in the public GitHub repository.
- Do not store passwords, API tokens, session tokens, payment details, or other secrets as memories.
- Health and Gourmet Log records remain local and are not sent to D1 or Workers AI by this feature.
- Keep Cloudflare on the Free plan. No paid AI fallback, paid database, vector store, billing change, or background agent is part of this design.
- If a Free-plan limit is reached, stop and wait for reset rather than enabling billing.

## Backup boundaries
- The PWA JSON export/merge-restore covers local browser data only.
- It is not a D1 export and cannot restore cloud records.
- D1 revision snapshots are not a complete database backup. Use an available Cloudflare D1 backup/export method before risky schema or bulk operations, and verify the current Free-plan availability first.

## Historical design notes
Earlier chat-first architecture and task-room experiments are retained in Git history and older documentation for engineering context only. They are not part of the current visible Life Edition workflow and must not be reintroduced without the user's explicit request.
