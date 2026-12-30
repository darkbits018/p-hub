CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  pillar TEXT NOT NULL DEFAULT 'engineering',
  status TEXT NOT NULL DEFAULT 'active',
  summary TEXT NOT NULL DEFAULT '',
  repo_or_path TEXT NOT NULL DEFAULT '',
  conversation_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'todo',
  priority TEXT NOT NULL DEFAULT 'medium',
  created_at TEXT NOT NULL,
  completed_at TEXT,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS logs (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  task_id TEXT,
  source TEXT NOT NULL DEFAULT 'web',
  type TEXT NOT NULL DEFAULT 'update',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_logs_project ON logs(project_id);
CREATE INDEX IF NOT EXISTS idx_logs_created ON logs(created_at DESC);

INSERT OR IGNORE INTO projects (id, name, slug, pillar, status, summary, repo_or_path, conversation_id, created_at, updated_at) VALUES
('proj_maint_os', 'Maintenance OS', 'maintenance-os', 'engineering', 'active', 'Personal productivity, habits, resolutions, savings, meals, and AI assistant across web/desktop, FastAPI backend, and Android (Nova Glance widgets).', 'W:\learning-account\maintainance-os', '986de518-8fff-40d1-8a39-116783470a43', '2026-12-28T20:08:12Z', '2026-12-29T12:17:47Z'),
('proj_grimms_res', 'Grimm''s Resolution Blog', 'grimms-resolution', 'content', 'completed', 'Personal tech blog on Cloudflare Pages with private visual CMS and GitHub Actions auto-cross-posting to Dev.to and Hashnode.', 'w:\tech-blog', '5fd9ca25-5de8-42d6-a826-543308e77899', '2026-12-14T05:54:32Z', '2026-12-30T11:02:09Z'),
('proj_live2d_studio', 'Haori Lite & Live2D Studio', 'langcore-live2d-studio', 'creative', 'active', 'Layer-split Live2D model with removable haori using Nano Banana 3 and lightweight haori-lite OBS streaming server.', 'W:\learning-account\langcore-live2d-studio', '00c910e0-4189-4221-9ec4-a59747e0cf96', '2026-12-27T15:20:27Z', '2026-12-28T12:07:54Z'),
('proj_vtuber_face', 'Personal VTuber Model', 'vtuber-model', 'creative', 'paused', 'Anime-style symmetrical A-pose Live2D VTuber model based on face reference with 4 cyberpunk/gamer outfit prompts.', 'W:\learning-account\assets', '181143d3-7aec-4e5b-b691-37bb79ada2cb', '2026-12-15T10:22:41Z', '2026-12-27T14:53:34Z'),
('proj_aiml_shorts', 'AI/ML Shorts & Roadmap 2k27', 'aiml-shorts-2k27', 'content', 'active', '2027 AI/ML Engineer roadmap + automated faceless YouTube Shorts pipeline with HyperFrames, PNGTuber chibi, and Chatterbox voice cloning.', 'W:\learning-account\aiml-content', '25d7b8f2-d637-4c46-a1e6-c9b09aefa423', '2026-12-13T20:03:41Z', '2026-12-24T11:33:19Z'),
('proj_grimms_term', 'Grimm''s Terminal Branding', 'grimms-terminal', 'content', 'completed', 'Channel identity (@GrimmsTerminal), circular logo, chibi PNGTuber rig, YouTube banner, and YouTube/Instagram customization settings.', 'W:\learning-account\mascot\grimms-terminal', 'd31618b6-54b0-4a60-aafd-896ef6841730', '2026-12-13T19:15:34Z', '2026-12-14T16:35:16Z'),
('proj_virtualperson', 'VirtualPerson Companion', 'virtualperson', 'engineering', 'handed_off', 'Personalized AI companion onboarding (gender, Japanese animal personality types, memory/evolution) wired into FastAPI + Expo frontend.', 'W:\virtualperson', '1825fdea-c7fd-4b08-b49d-4ca5c4d39917', '2026-12-25T07:26:45Z', '2026-12-25T09:56:11Z'),
('proj_devlog_hw', 'Hardware & AI DevLogs', 'hardware-devlogs', 'hardware', 'active', 'Dev-log series covering JVC GC-A33 photo extractor (camread) and upcoming ESP32 round-screen custom bike dashboard (bike-face).', 'W:\learning-account\devlog-content-plan-2k27.md', '3d16ca9a-03d2-4fe2-9bbe-02668a6ba465', '2026-12-14T05:50:38Z', '2026-12-14T05:52:30Z'),
('proj_jp_n5', 'Japanese JLPT N5 Plan', 'japanese-n5', 'learning', 'active', 'Daily 1-short practice-log video + study loop targeting July/Dec 2027 JLPT N5 exam without pretending to teach.', 'W:\learning-account\japanese-n5-plan-2k27.md', '2a567959-77c6-4610-ba24-8fc9a374fcc9', '2026-12-14T05:22:22Z', '2026-12-14T05:42:59Z');

INSERT OR IGNORE INTO tasks (id, project_id, title, status, priority, created_at, completed_at) VALUES
('task_01', 'proj_maint_os', 'Rebuild 4 Nova Launcher Glance widgets with radial ring bitmaps', 'done', 'high', '2026-12-29T10:00:00Z', '2026-12-29T12:17:47Z'),
('task_02', 'proj_maint_os', 'Verify Android Glance widgets on physical device', 'in_progress', 'high', '2026-12-29T12:18:00Z', NULL),
('task_03', 'proj_grimms_res', 'Set up GitHub Actions auto-cross-post to Dev.to and Hashnode', 'done', 'high', '2026-12-30T10:00:00Z', '2026-12-30T11:02:09Z'),
('task_04', 'proj_grimms_res', 'Publish first weekly technical article via Pages CMS', 'todo', 'medium', '2026-12-30T11:02:30Z', NULL),
('task_05', 'proj_aiml_shorts', 'Render Days 07-13 AI/ML Shorts with Chatterbox voiceover', 'done', 'high', '2026-12-24T09:00:00Z', '2026-12-24T11:33:19Z'),
('task_06', 'proj_aiml_shorts', 'Upload and schedule Days 07-13 on YouTube Shorts', 'todo', 'high', '2026-12-24T11:35:00Z', NULL),
('task_07', 'proj_live2d_studio', 'Fix EADDRINUSE port 5180 conflict in haori-lite server', 'done', 'medium', '2026-12-28T11:30:00Z', '2026-12-28T12:07:54Z'),
('task_08', 'proj_live2d_studio', 'Test haori-lite browser source in OBS with game capture', 'todo', 'medium', '2026-12-28T12:10:00Z', NULL),
('task_09', 'proj_vtuber_face', 'Generate 4 cyberpunk outfit variants in Gemini using prompts', 'todo', 'low', '2026-12-27T14:53:34Z', NULL),
('task_10', 'proj_jp_n5', 'Save Japanese N5 practice-log plan to markdown and film Day 1', 'todo', 'medium', '2026-12-14T05:42:59Z', NULL),
('task_11', 'proj_devlog_hw', 'Record JVC GC-A33 camread extraction devlog pilot', 'todo', 'medium', '2026-12-14T05:52:30Z', NULL),
('task_12', 'proj_virtualperson', 'Continue feature work in W:\virtualperson workspace', 'in_progress', 'medium', '2026-12-25T09:56:11Z', NULL);

INSERT OR IGNORE INTO logs (id, project_id, task_id, source, type, message, created_at) VALUES
('log_01', 'proj_grimms_res', 'task_03', 'antigravity', 'shipped', 'Pushed crosspost.yml (commit 9004c04) for automatic Dev.to & Hashnode cross-posting after Cloudflare Pages deploys.', '2026-12-30T11:02:09Z'),
('log_02', 'proj_maint_os', 'task_01', 'antigravity', 'shipped', 'Rebuilt all 4 Nova Launcher Glance widgets with anti-aliased radial rings; testDebugUnitTest + assembleDebug passed and merged to develop.', '2026-12-29T12:17:47Z'),
('log_03', 'proj_live2d_studio', 'task_07', 'antigravity', 'update', 'Stopped stale background daemon on port 5180 and added clean EADDRINUSE error handling in haori-lite/server.mjs.', '2026-12-28T12:07:54Z'),
('log_04', 'proj_vtuber_face', NULL, 'antigravity', 'decision', 'Prepared symmetrical A-pose base image and 4 Gemini prompts (starting with Cyber Techwear / Neo-Ninja).', '2026-12-27T14:53:34Z'),
('log_05', 'proj_virtualperson', NULL, 'antigravity', 'update', 'Completed onboarding flow in FastAPI + Expo and generated handoff context for W:\virtualperson.', '2026-12-25T09:56:11Z'),
('log_06', 'proj_aiml_shorts', 'task_05', 'antigravity', 'shipped', 'Rendered Days 07-13 (1080x1920) with Chatterbox cloned voiceover (-14 LUFS), 500x500 PNGTuber chibi, Style 3 captions, and thumbnails.', '2026-12-24T11:33:19Z'),
('log_07', 'proj_grimms_term', NULL, 'antigravity', 'shipped', 'Delivered Grimm''s Terminal logo, chibi PNGTuber rig, YouTube banner, and YouTube/Instagram settings.', '2026-12-14T16:35:16Z'),
('log_08', 'proj_devlog_hw', NULL, 'antigravity', 'update', 'Mapped JVC GC-A33 camread and ESP32 bike-face into devlog-content-plan-2k27.md.', '2026-12-14T05:52:30Z'),
('log_09', 'proj_jp_n5', NULL, 'antigravity', 'decision', 'Switched video format to 15-45s practice logs (documenting study, not teaching).', '2026-12-14T05:42:59Z');
