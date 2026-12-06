# CLAIRE HOME — Chat implementation plan

> **Retired (2026-12-06):** This plan is historical. The Life Edition does not include an in-app chat interface. Do not reintroduce a chat tab, composer, task mini-chat, or transcript-based memory flow unless the user explicitly requests a new chat feature. The legacy Worker route is compatibility-only.


## Goal
Make the in-app Claire conversation the primary interaction surface for the personal assistant, not a decorative mock chat.

## Current state
- A dedicated CHAT tab and honest disconnected-state screen are present.
- The composer is intentionally disabled until a real backend exists; no fake assistant replies are shown.
- The static GitHub Pages frontend must never contain provider API keys or long-lived credentials.

## Target architecture
1. PWA chat client sends a user message to an authenticated HTTPS backend.
2. Backend authenticates the user and applies rate limits and request-size limits.
3. Backend calls the selected AI provider using a server-side secret.
4. Backend returns a normalized assistant response and safe action suggestions.
5. Frontend renders the exchange and only executes app actions after explicit user intent/confirmation where appropriate.

## Conversation and privacy design
- Decide whether chat history is device-local, encrypted server-side, or not retained.
- Provide clear controls to export and delete conversations.
- Do not silently include calendar, Todoist, memo, project data in prompts. Use explicit context selection and least-privilege retrieval.
- Keep system instructions and provider credentials server-side.
- Never let model output directly execute destructive or external actions.

## Build sequence
1. Choose backend host and establish private environment secrets.
2. Implement authenticated chat API endpoint and provider adapter.
3. Add loading, error, retry, streaming (if supported), and message rendering.
4. Add conversation persistence with user-controlled retention and deletion.
5. Add explicit tool/action layer for tasks, projects, and calendar after chat reliability is proven.

## Decision gate
Before deploying a live AI endpoint, choose the backend host and AI provider, and confirm the account/authentication approach. No paid service or external account is created automatically.
