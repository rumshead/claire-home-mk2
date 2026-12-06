-- CLAIRE HOME private knowledge store
-- Apply once to the D1 database created in the Cloudflare dashboard.
-- This database is separate from the public GitHub repository.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS knowledge_items (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('memory','project','decision','idea','note','reference')),
  category TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  project_id TEXT,
  importance INTEGER NOT NULL DEFAULT 3 CHECK (importance BETWEEN 1 AND 5),
  source TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','assistant_suggestion','import','assistant')),
  confirmed INTEGER NOT NULL DEFAULT 0 CHECK (confirmed IN (0,1)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_knowledge_items_status_updated
  ON knowledge_items(status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_knowledge_items_type_status
  ON knowledge_items(type, status, importance DESC);

CREATE INDEX IF NOT EXISTS idx_knowledge_items_project
  ON knowledge_items(project_id, status);

CREATE TABLE IF NOT EXISTS knowledge_revisions (
  revision_id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  changed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_knowledge_revisions_item
  ON knowledge_revisions(item_id, version DESC);
