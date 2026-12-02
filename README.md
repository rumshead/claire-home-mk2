# CLAIRE HOME MK2

Personal command-center PWA prototype.

## Included
- Responsive dark navy / champagne-gold dashboard
- Task detail workspace: descriptions, due dates, priority, project assignment, next actions, notes, step checklists, and automatic progress percentages
- Consistent completion state: finishing every step completes the task; reopening a task resets its unfinished steps
- Task cards show project labels, importance, status, progress, and the next action at a glance
- Project detail workspace: editable project goals, linked tasks, and completion progress
- Local task management (add, complete, filter, delete)
- Project list management
- Personal memo storage
- JSON backup and non-destructive merge import (existing tasks and memos are preserved)
- Claire chat UI with local conversation history and a secure Cloudflare Workers AI adapter
- Universal settings center opened from the persistent top-right gear button\n- Password-authenticated, short-lived Worker sessions for PWA-to-Worker requests
- Todoist read-only snapshot sync into the PWA without deleting local-only data\n- In-app manual update check and reload control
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
The app stores tasks, projects, memos, and chat history in this browser's localStorage. Todoist snapshots are merged into this local data; local-only records are preserved. They are not uploaded to GitHub and are not automatically synchronized to another device. Export a JSON backup before clearing browser data or switching devices. The repository is public, so do not commit personal notes, secrets, API keys, or private records.

## Not connected yet
Google Calendar is not integrated yet. Todoist sync is read-only from Todoist into the PWA and requires the Worker secret `TODOIST_API_TOKEN`. Live AI chat requires deploying the optional Cloudflare Worker, configuring its Workers AI binding, and setting Worker Secrets for password authentication; see `docs/CHAT_API_SETUP.md`. The app is not an always-on background agent.

## Development
Static HTML/CSS/JavaScript. No build step required.
