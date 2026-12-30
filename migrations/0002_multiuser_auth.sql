CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  api_token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

-- Recreate projects so slug is unique per-user (user_id, slug) instead of globally unique
CREATE TABLE IF NOT EXISTS projects_v2 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT 'user_default',
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  pillar TEXT NOT NULL DEFAULT 'engineering',
  status TEXT NOT NULL DEFAULT 'active',
  summary TEXT NOT NULL DEFAULT '',
  repo_or_path TEXT NOT NULL DEFAULT '',
  conversation_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, slug)
);

INSERT INTO projects_v2 (id, user_id, name, slug, pillar, status, summary, repo_or_path, conversation_id, created_at, updated_at)
SELECT id, 'user_default', name, slug, pillar, status, summary, repo_or_path, conversation_id, created_at, updated_at FROM projects;

DROP TABLE projects;
ALTER TABLE projects_v2 RENAME TO projects;

ALTER TABLE tasks ADD COLUMN user_id TEXT NOT NULL DEFAULT 'user_default';
ALTER TABLE logs ADD COLUMN user_id TEXT NOT NULL DEFAULT 'user_default';

CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_user ON logs(user_id);
