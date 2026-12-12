-- CLAIRE HOME private health records and scoped iPhone Shortcut tokens.
-- Apply to the existing claire-home-memory D1 database.
-- Health records are never added to knowledge_items and are not sent to Workers AI.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS health_snapshots (
  date TEXT PRIMARY KEY CHECK (length(date) = 10),
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_health_snapshots_updated
  ON health_snapshots(updated_at DESC);

CREATE TABLE IF NOT EXISTS health_devices (
  token_hash TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'iPhone Shortcuts',
  created_at TEXT NOT NULL,
  last_used_at TEXT,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_health_devices_active
  ON health_devices(revoked_at, created_at DESC);
