import { Hono } from 'hono';
import { cors } from 'hono/cors';

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  HUB_API_TOKEN?: string;
}

interface ProjectRow {
  id: string;
  name: string;
  slug: string;
  pillar: string;
  status: string;
  summary: string;
  repo_or_path: string;
  conversation_id: string;
  created_at: string;
  updated_at: string;
}

interface TaskRow {
  id: string;
  project_id: string;
  title: string;
  status: string;
  priority: string;
  created_at: string;
  completed_at: string | null;
}

interface LogRow {
  id: string;
  project_id: string;
  task_id: string | null;
  source: string;
  type: string;
  message: string;
  created_at: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', cors());
app.use('/mcp', cors());

// Optional bearer token check when HUB_API_TOKEN secret is configured
app.use('/mcp', async (c, next) => {
  const token = c.env.HUB_API_TOKEN;
  if (!token) return next();
  const auth = c.req.header('authorization') || '';
  const apiKey = c.req.header('x-api-key') || '';
  if (auth === `Bearer ${token}` || apiKey === token) return next();
  return c.json({ error: 'Unauthorized' }, 401);
});

function newId(prefix: string): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function toCamelProject(row: ProjectRow, tasks: TaskRow[]) {
  const pTasks = tasks.filter((t) => t.project_id === row.id);
  const doneCount = pTasks.filter((t) => t.status === 'done').length;
  const totalCount = pTasks.length;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    pillar: row.pillar,
    status: row.status,
    summary: row.summary,
    repoOrPath: row.repo_or_path,
    conversationId: row.conversation_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    stats: {
      totalCount,
      doneCount,
      percent: totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100),
    },
  };
}

function toCamelTask(row: TaskRow) {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    createdAt: row.created_at,
    ...(row.completed_at ? { completedAt: row.completed_at } : {}),
  };
}

function toCamelLog(row: LogRow) {
  return {
    id: row.id,
    projectId: row.project_id,
    ...(row.task_id ? { taskId: row.task_id } : {}),
    source: row.source,
    type: row.type,
    message: row.message,
    createdAt: row.created_at,
  };
}

async function buildHubResponse(db: D1Database) {
  const [projRes, taskRes, logRes] = await Promise.all([
    db.prepare('SELECT * FROM projects ORDER BY updated_at DESC').all<ProjectRow>(),
    db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all<TaskRow>(),
    db.prepare('SELECT * FROM logs ORDER BY created_at DESC LIMIT 200').all<LogRow>(),
  ]);

  const projectRows = projRes.results || [];
  const taskRows = taskRes.results || [];
  const logRows = logRes.results || [];

  return {
    projects: projectRows.map((p) => toCamelProject(p, taskRows)),
    tasks: taskRows.map(toCamelTask),
    logs: logRows.map(toCamelLog),
  };
}

// REST API
app.get('/api/hub', async (c) => {
  return c.json(await buildHubResponse(c.env.DB));
});

app.post('/api/projects', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const name = (body.name || '').trim();
  if (!name) return c.json({ error: 'Project name is required' }, 400);

  const now = nowIso();
  const id = newId('proj');
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  await c.env.DB.prepare(
    `INSERT INTO projects (id, name, slug, pillar, status, summary, repo_or_path, conversation_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      name,
      slug,
      body.pillar || 'engineering',
      body.status || 'active',
      (body.summary || '').trim(),
      (body.repoOrPath || '').trim(),
      (body.conversationId || '').trim(),
      now,
      now
    )
    .run();

  await c.env.DB.prepare(
    `INSERT INTO logs (id, project_id, source, type, message, created_at)
     VALUES (?, ?, 'web', 'update', ?, ?)`
  )
    .bind(newId('log'), id, `Created project "${name}".`, now)
    .run();

  return c.json(await buildHubResponse(c.env.DB), 201);
});

app.patch('/api/projects/:id', async (c) => {
  const id = c.req.param('id');
  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?')
    .bind(id)
    .first<ProjectRow>();
  if (!existing) return c.json({ error: 'Project not found' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const now = nowIso();

  await c.env.DB.prepare(
    `UPDATE projects SET name = ?, pillar = ?, status = ?, summary = ?, repo_or_path = ?, updated_at = ? WHERE id = ?`
  )
    .bind(
      body.name ?? existing.name,
      body.pillar ?? existing.pillar,
      body.status ?? existing.status,
      body.summary ?? existing.summary,
      body.repoOrPath ?? existing.repo_or_path,
      now,
      id
    )
    .run();

  return c.json(await buildHubResponse(c.env.DB));
});

app.delete('/api/projects/:id', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM logs WHERE project_id = ?').bind(id).run();
  await c.env.DB.prepare('DELETE FROM tasks WHERE project_id = ?').bind(id).run();
  await c.env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
  return c.json(await buildHubResponse(c.env.DB));
});

app.post('/api/tasks', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const projectId = body.projectId;
  const title = (body.title || '').trim();
  if (!projectId || !title) {
    return c.json({ error: 'projectId and title are required' }, 400);
  }
  const now = nowIso();
  const status = body.status || 'todo';
  await c.env.DB.prepare(
    `INSERT INTO tasks (id, project_id, title, status, priority, created_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(newId('task'), projectId, title, status, body.priority || 'medium', now, status === 'done' ? now : null)
    .run();

  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(now, projectId).run();
  return c.json(await buildHubResponse(c.env.DB), 201);
});

app.patch('/api/tasks/:id', async (c) => {
  const id = c.req.param('id');
  const existing = await c.env.DB.prepare('SELECT * FROM tasks WHERE id = ?')
    .bind(id)
    .first<TaskRow>();
  if (!existing) return c.json({ error: 'Task not found' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const now = nowIso();
  const nextStatus = body.status ?? existing.status;
  const completedAt = nextStatus === 'done' ? existing.completed_at || now : null;

  await c.env.DB.prepare(
    `UPDATE tasks SET title = ?, status = ?, priority = ?, completed_at = ? WHERE id = ?`
  )
    .bind(body.title ?? existing.title, nextStatus, body.priority ?? existing.priority, completedAt, id)
    .run();

  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ?')
    .bind(now, existing.project_id)
    .run();

  return c.json(await buildHubResponse(c.env.DB));
});

app.delete('/api/tasks/:id', async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM tasks WHERE id = ?').bind(id).run();
  return c.json(await buildHubResponse(c.env.DB));
});

app.post('/api/logs', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const projectId = body.projectId;
  const message = (body.message || '').trim();
  if (!projectId || !message) {
    return c.json({ error: 'projectId and message are required' }, 400);
  }
  const now = nowIso();
  await c.env.DB.prepare(
    `INSERT INTO logs (id, project_id, task_id, source, type, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(newId('log'), projectId, body.taskId || null, body.source || 'web', body.type || 'update', message, now)
    .run();

  await c.env.DB.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(now, projectId).run();
  return c.json(await buildHubResponse(c.env.DB), 201);
});

app.get('/api/mcp-configs', (c) => {
  const origin = new URL(c.req.url).origin;
  const mcpUrl = `${origin}/mcp`;
  return c.json({
    serverPath: mcpUrl,
    antigravityOrClaudeDesktop: JSON.stringify(
      {
        mcpServers: {
          'learning-account-hub': {
            command: 'node',
            args: ['W:\\learning-account\\project-hub\\mcp\\server.mjs'],
            env: {
              HUB_API_URL: origin,
            },
          },
        },
      },
      null,
      2
    ),
    claudeCodeCli: `claude mcp add --transport http learning-account-hub "${mcpUrl}"`,
    codexToml: `[mcp_servers.learning-account-hub]\ncommand = "node"\nargs = ["W:\\\\learning-account\\\\project-hub\\\\mcp\\\\server.mjs"]\n\n[mcp_servers.learning-account-hub.env]\nHUB_API_URL = "${origin}"`,
  });
});

// Remote MCP JSON-RPC 2.0 endpoint (Streamable HTTP)
const MCP_TOOLS_DEF = [
  {
    name: 'get_dashboard_summary',
    description: 'Get overall project hub telemetry: active/completed project counts, task completion %, and recent updates.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_projects',
    description: 'List tracked projects, optionally filtered by status or pillar.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['active', 'paused', 'handed_off', 'completed'] },
        pillar: { type: 'string', enum: ['engineering', 'content', 'hardware', 'learning', 'creative'] },
      },
    },
  },
  {
    name: 'get_project',
    description: 'Get full details, tasks, and recent logs for a project by ID or slug.',
    inputSchema: {
      type: 'object',
      properties: { idOrSlug: { type: 'string' } },
      required: ['idOrSlug'],
    },
  },
  {
    name: 'upsert_project',
    description: 'Create a new project or update an existing one by id or slug.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        slug: { type: 'string' },
        pillar: { type: 'string', enum: ['engineering', 'content', 'hardware', 'learning', 'creative'] },
        status: { type: 'string', enum: ['active', 'paused', 'handed_off', 'completed'] },
        summary: { type: 'string' },
        repoOrPath: { type: 'string' },
        conversationId: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    name: 'add_task',
    description: 'Add a new task under a project (by project ID or slug).',
    inputSchema: {
      type: 'object',
      properties: {
        projectIdOrSlug: { type: 'string' },
        title: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'medium', 'low'] },
        status: { type: 'string', enum: ['todo', 'in_progress', 'done'] },
      },
      required: ['projectIdOrSlug', 'title'],
    },
  },
  {
    name: 'update_task',
    description: 'Update a task status, title, or priority.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        status: { type: 'string', enum: ['todo', 'in_progress', 'done'] },
        title: { type: 'string' },
        priority: { type: 'string', enum: ['high', 'medium', 'low'] },
      },
      required: ['taskId'],
    },
  },
  {
    name: 'log_update',
    description: 'Log a progress update, decision, blocker, or shipped milestone for a project.',
    inputSchema: {
      type: 'object',
      properties: {
        projectIdOrSlug: { type: 'string' },
        message: { type: 'string' },
        source: { type: 'string', enum: ['antigravity', 'codex', 'claude-code', 'mcp', 'web'] },
        type: { type: 'string', enum: ['update', 'decision', 'blocker', 'shipped'] },
        taskId: { type: 'string' },
      },
      required: ['projectIdOrSlug', 'message'],
    },
  },
  {
    name: 'get_activity_feed',
    description: 'Get recent update logs across all projects.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number' },
        projectIdOrSlug: { type: 'string' },
      },
    },
  },
];

async function findProject(db: D1Database, idOrSlug: string): Promise<ProjectRow | null> {
  return db
    .prepare('SELECT * FROM projects WHERE id = ? OR slug = ?')
    .bind(idOrSlug, idOrSlug)
    .first<ProjectRow>();
}

async function runMcpTool(db: D1Database, name: string, args: Record<string, unknown>) {
  if (name === 'get_dashboard_summary') {
    const hub = await buildHubResponse(db);
    const totalTasks = hub.tasks.length;
    const doneTasks = hub.tasks.filter((t) => t.status === 'done').length;
    const inProgressTasks = hub.tasks.filter((t) => t.status === 'in_progress').length;
    return {
      totalProjects: hub.projects.length,
      activeProjects: hub.projects.filter((p) => p.status === 'active').length,
      completedProjects: hub.projects.filter((p) => p.status === 'completed').length,
      totalTasks,
      doneTasks,
      inProgressTasks,
      completionPercent: totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100),
      projects: hub.projects,
      recentLogs: hub.logs.slice(0, 10),
    };
  }

  if (name === 'list_projects') {
    const hub = await buildHubResponse(db);
    let list = hub.projects;
    if (args.status) list = list.filter((p) => p.status === args.status);
    if (args.pillar) list = list.filter((p) => p.pillar === args.pillar);
    return list;
  }

  if (name === 'get_project') {
    const project = await findProject(db, String(args.idOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.idOrSlug}` };
    const hub = await buildHubResponse(db);
    const proj = hub.projects.find((p) => p.id === project.id);
    return {
      project: proj,
      stats: proj?.stats,
      tasks: hub.tasks.filter((t) => t.projectId === project.id),
      logs: hub.logs.filter((l) => l.projectId === project.id),
    };
  }

  if (name === 'upsert_project') {
    const pName = String(args.name || '').trim();
    const resolvedSlug =
      String(args.slug || '') ||
      pName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const now = nowIso();
    const existing = args.id
      ? await findProject(db, String(args.id))
      : await findProject(db, resolvedSlug);

    if (existing) {
      await db
        .prepare(
          `UPDATE projects SET name = ?, pillar = ?, status = ?, summary = ?, repo_or_path = ?, conversation_id = ?, updated_at = ? WHERE id = ?`
        )
        .bind(
          pName,
          String(args.pillar || existing.pillar),
          String(args.status || existing.status),
          String(args.summary || existing.summary),
          String(args.repoOrPath ?? existing.repo_or_path),
          String(args.conversationId ?? existing.conversation_id),
          now,
          existing.id
        )
        .run();
      return { updated: true, id: existing.id, slug: existing.slug };
    }

    const id = String(args.id || newId('proj'));
    await db
      .prepare(
        `INSERT INTO projects (id, name, slug, pillar, status, summary, repo_or_path, conversation_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        pName,
        resolvedSlug,
        String(args.pillar || 'engineering'),
        String(args.status || 'active'),
        String(args.summary || ''),
        String(args.repoOrPath || ''),
        String(args.conversationId || ''),
        now,
        now
      )
      .run();
    return { created: true, id, slug: resolvedSlug };
  }

  if (name === 'add_task') {
    const project = await findProject(db, String(args.projectIdOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.projectIdOrSlug}` };
    const now = nowIso();
    const id = newId('task');
    const status = String(args.status || 'todo');
    await db
      .prepare(
        `INSERT INTO tasks (id, project_id, title, status, priority, created_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        project.id,
        String(args.title || ''),
        status,
        String(args.priority || 'medium'),
        now,
        status === 'done' ? now : null
      )
      .run();
    await db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(now, project.id).run();
    return { created: true, id, projectId: project.id };
  }

  if (name === 'update_task') {
    const existing = await db
      .prepare('SELECT * FROM tasks WHERE id = ?')
      .bind(String(args.taskId || ''))
      .first<TaskRow>();
    if (!existing) return { error: `Task not found: ${args.taskId}` };
    const now = nowIso();
    const nextStatus = String(args.status ?? existing.status);
    const completedAt = nextStatus === 'done' ? existing.completed_at || now : null;
    await db
      .prepare(`UPDATE tasks SET title = ?, status = ?, priority = ?, completed_at = ? WHERE id = ?`)
      .bind(
        String(args.title ?? existing.title),
        nextStatus,
        String(args.priority ?? existing.priority),
        completedAt,
        existing.id
      )
      .run();
    await db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(now, existing.project_id).run();
    return { updated: true, id: existing.id, status: nextStatus };
  }

  if (name === 'log_update') {
    const project = await findProject(db, String(args.projectIdOrSlug || ''));
    if (!project) return { error: `Project not found: ${args.projectIdOrSlug}` };
    const now = nowIso();
    const id = newId('log');
    await db
      .prepare(
        `INSERT INTO logs (id, project_id, task_id, source, type, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        project.id,
        args.taskId ? String(args.taskId) : null,
        String(args.source || 'mcp'),
        String(args.type || 'update'),
        String(args.message || ''),
        now
      )
      .run();
    await db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').bind(now, project.id).run();
    return { created: true, id, projectId: project.id };
  }

  if (name === 'get_activity_feed') {
    const limit = Math.min(100, Math.max(1, Number(args.limit || 20)));
    const hub = await buildHubResponse(db);
    let logs = hub.logs;
    if (args.projectIdOrSlug) {
      const project = await findProject(db, String(args.projectIdOrSlug));
      if (project) logs = logs.filter((l) => l.projectId === project.id);
    }
    return logs.slice(0, limit);
  }

  throw new Error(`Unknown tool: ${name}`);
}

app.post('/mcp', async (c) => {
  const rpc = (await c.req.json().catch(() => null)) as {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  } | null;

  if (!rpc || !rpc.method) {
    return c.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } }, 400);
  }

  const id = rpc.id ?? null;

  if (rpc.method === 'initialize') {
    return c.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'learning-account-hub', version: '1.0.0' },
      },
    });
  }

  if (rpc.method === 'notifications/initialized') {
    return c.body(null, 202);
  }

  if (rpc.method === 'tools/list') {
    return c.json({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS_DEF } });
  }

  if (rpc.method === 'tools/call') {
    const params = rpc.params || {};
    const toolName = String(params.name || '');
    const args = (params.arguments || {}) as Record<string, unknown>;
    try {
      const result = await runMcpTool(c.env.DB, toolName, args);
      return c.json({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        },
      });
    } catch (err) {
      return c.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: err instanceof Error ? err.message : 'Internal error' },
      });
    }
  }

  return c.json({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } }, 404);
});

// Fallback to static SPA assets
app.all('*', (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
