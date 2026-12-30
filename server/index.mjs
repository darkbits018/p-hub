import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readHub, writeHub, newId, nowIso, computeProjectStats } from '../shared/store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4321);

app.use(cors());
app.use(express.json());

function buildHubResponse() {
  const hub = readHub();
  const projects = hub.projects.map((p) => ({
    ...p,
    stats: computeProjectStats(hub, p.id),
  }));
  return {
    projects,
    tasks: hub.tasks,
    logs: hub.logs,
  };
}

app.get('/api/hub', (_req, res) => {
  res.json(buildHubResponse());
});

app.post('/api/projects', (req, res) => {
  const { name, pillar = 'engineering', status = 'active', summary = '', repoOrPath = '', conversationId = '' } = req.body || {};
  if (!name?.trim()) {
    return res.status(400).json({ error: 'Project name is required' });
  }
  const hub = readHub();
  const now = nowIso();
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const project = {
    id: newId('proj'),
    name: name.trim(),
    slug,
    pillar,
    status,
    summary: summary.trim(),
    repoOrPath: repoOrPath.trim(),
    conversationId: conversationId.trim(),
    createdAt: now,
    updatedAt: now,
  };
  hub.projects.unshift(project);
  hub.logs.unshift({
    id: newId('log'),
    projectId: project.id,
    source: 'web',
    type: 'update',
    message: `Created project "${project.name}".`,
    createdAt: now,
  });
  writeHub(hub);
  res.status(201).json(buildHubResponse());
});

app.patch('/api/projects/:id', (req, res) => {
  const hub = readHub();
  const idx = hub.projects.findIndex((p) => p.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Project not found' });
  const now = nowIso();
  hub.projects[idx] = {
    ...hub.projects[idx],
    ...req.body,
    id: hub.projects[idx].id,
    updatedAt: now,
  };
  writeHub(hub);
  res.json(buildHubResponse());
});

app.delete('/api/projects/:id', (req, res) => {
  const hub = readHub();
  hub.projects = hub.projects.filter((p) => p.id !== req.params.id);
  hub.tasks = hub.tasks.filter((t) => t.projectId !== req.params.id);
  hub.logs = hub.logs.filter((l) => l.projectId !== req.params.id);
  writeHub(hub);
  res.json(buildHubResponse());
});

app.post('/api/tasks', (req, res) => {
  const { projectId, title, priority = 'medium', status = 'todo' } = req.body || {};
  if (!projectId || !title?.trim()) {
    return res.status(400).json({ error: 'projectId and title are required' });
  }
  const hub = readHub();
  const project = hub.projects.find((p) => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  const now = nowIso();
  const task = {
    id: newId('task'),
    projectId,
    title: title.trim(),
    status,
    priority,
    createdAt: now,
    ...(status === 'done' ? { completedAt: now } : {}),
  };
  hub.tasks.unshift(task);
  project.updatedAt = now;
  writeHub(hub);
  res.status(201).json(buildHubResponse());
});

app.patch('/api/tasks/:id', (req, res) => {
  const hub = readHub();
  const idx = hub.tasks.findIndex((t) => t.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Task not found' });
  const now = nowIso();
  const prev = hub.tasks[idx];
  const nextStatus = req.body?.status ?? prev.status;
  hub.tasks[idx] = {
    ...prev,
    ...req.body,
    id: prev.id,
    status: nextStatus,
    completedAt: nextStatus === 'done' ? prev.completedAt || now : undefined,
  };
  const proj = hub.projects.find((p) => p.id === prev.projectId);
  if (proj) proj.updatedAt = now;
  writeHub(hub);
  res.json(buildHubResponse());
});

app.delete('/api/tasks/:id', (req, res) => {
  const hub = readHub();
  hub.tasks = hub.tasks.filter((t) => t.id !== req.params.id);
  writeHub(hub);
  res.json(buildHubResponse());
});

app.post('/api/logs', (req, res) => {
  const { projectId, message, source = 'web', type = 'update', taskId } = req.body || {};
  if (!projectId || !message?.trim()) {
    return res.status(400).json({ error: 'projectId and message are required' });
  }
  const hub = readHub();
  const project = hub.projects.find((p) => p.id === projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  const now = nowIso();
  hub.logs.unshift({
    id: newId('log'),
    projectId,
    ...(taskId ? { taskId } : {}),
    source,
    type,
    message: message.trim(),
    createdAt: now,
  });
  project.updatedAt = now;
  writeHub(hub);
  res.status(201).json(buildHubResponse());
});

app.get('/api/mcp-configs', (_req, res) => {
  const mcpEntry = path.resolve(__dirname, '../mcp/server.mjs');
  const mcpEntryJson = mcpEntry.replace(/\\/g, '\\\\');
  res.json({
    serverPath: mcpEntry,
    antigravityOrClaudeDesktop: JSON.stringify(
      {
        mcpServers: {
          'learning-account-hub': {
            command: 'node',
            args: [mcpEntry],
          },
        },
      },
      null,
      2
    ),
    claudeCodeCli: `claude mcp add learning-account-hub -- node "${mcpEntry}"`,
    codexToml: `[mcp_servers.learning-account-hub]\ncommand = "node"\nargs = ["${mcpEntryJson}"]`,
  });
});

const distDir = path.resolve(__dirname, '../web/dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Project Hub API listening on http://127.0.0.1:${PORT}`);
});
