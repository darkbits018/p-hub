ALTER TABLE projects ADD COLUMN git_remote TEXT NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN normalized_path TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_projects_user_remote ON projects(user_id, git_remote);
CREATE INDEX IF NOT EXISTS idx_projects_user_path ON projects(user_id, normalized_path);
