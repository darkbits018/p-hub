ALTER TABLE projects ADD COLUMN notes TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0;

ALTER TABLE tasks ADD COLUMN due_date TEXT;

CREATE INDEX IF NOT EXISTS idx_projects_public ON projects(user_id, is_public);
