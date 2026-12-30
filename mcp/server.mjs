import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { readHub, writeHub, newId, nowIso, computeProjectStats } from '../shared/store.mjs';

const server = new McpServer({
  name: 'learning-account-hub',
  version: '1.0.0',
});

const PillarEnum = z.enum(['engineering', 'content', 'hardware', 'learning', 'creative']);
const ProjectStatusEnum = z.enum(['active', 'paused', 'handed_off', 'completed']);
const TaskStatusEnum = z.enum(['todo', 'in_progress', 'done']);
const PriorityEnum = z.enum(['high', 'medium', 'low']);
const LogTypeEnum = z.enum(['update', 'decision', 'blocker', 'shipped']);

function textResult(payload) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
  };
}

server.tool(
  'get_dashboard_summary',
  'Get overall project hub telemetry: active/completed project counts, task completion %, and recent updates.',
  {},
  async () => {
    const hub = readHub();
    const totalTasks = hub.tasks.length;
    const doneTasks = hub.tasks.filter((t) => t.status === 'done').length;
    const inProgressTasks = hub.tasks.filter((t) => t.status === 'in_progress').length;
    const projects = hub.projects.map((p) => ({
      ...p,
      stats: computeProjectStats(hub, p.id),
    }));
    return textResult({
      totalProjects: hub.projects.length,
      activeProjects: hub.projects.filter((p) => p.status === 'active').length,
      completedProjects: hub.projects.filter((p) => p.status === 'completed').length,
      totalTasks,
      doneTasks,
      inProgressTasks,
      completionPercent: totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100),
      projects,
      recentLogs: hub.logs.slice(0, 10),
    });
  }
);

server.tool(
  'list_projects',
  'List tracked projects, optionally filtered by status or pillar.',
  {
    status: ProjectStatusEnum.optional(),
    pillar: PillarEnum.optional(),
  },
  async ({ status, pillar }) => {
    const hub = readHub();
    let list = hub.projects;
    if (status) list = list.filter((p) => p.status === status);
    if (pillar) list = list.filter((p) => p.pillar === pillar);
    return textResult(
      list.map((p) => ({
        ...p,
        stats: computeProjectStats(hub, p.id),
      }))
    );
  }
);

server.tool(
  'get_project',
  'Get full details, tasks, and recent logs for a project by ID or slug.',
  {
    idOrSlug: z.string().min(1),
  },
  async ({ idOrSlug }) => {
    const hub = readHub();
    const project = hub.projects.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!project) {
      return textResult({ error: `Project not found: ${idOrSlug}` });
    }
    const tasks = hub.tasks.filter((t) => t.projectId === project.id);
    const logs = hub.logs.filter((l) => l.projectId === project.id);
    return textResult({
      project,
      stats: computeProjectStats(hub, project.id),
      tasks,
      logs,
    });
  }
);

server.tool(
  'upsert_project',
  'Create a new project or update an existing one by id or slug.',
  {
    id: z.string().optional(),
    name: z.string().min(1),
    slug: z.string().optional(),
    pillar: PillarEnum.default('engineering'),
    status: ProjectStatusEnum.default('active'),
    summary: z.string().default(''),
    repoOrPath: z.string().optional(),
    conversationId: z.string().optional(),
  },
  async ({ id, name, slug, pillar, status, summary, repoOrPath, conversationId }) => {
    const hub = readHub();
    const resolvedSlug =
      slug ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const now = nowIso();
    const existingIdx = hub.projects.findIndex(
      (p) => (id && p.id === id) || p.slug === resolvedSlug
    );
    if (existingIdx >= 0) {
      const updated = {
        ...hub.projects[existingIdx],
        name,
        slug: resolvedSlug,
        pillar,
        status,
        summary: summary || hub.projects[existingIdx].summary,
        repoOrPath: repoOrPath ?? hub.projects[existingIdx].repoOrPath,
        conversationId: conversationId ?? hub.projects[existingIdx].conversationId,
        updatedAt: now,
      };
      hub.projects[existingIdx] = updated;
      writeHub(hub);
      return textResult({ updated: true, project: updated });
    }
    const created = {
      id: id || newId('proj'),
      name,
      slug: resolvedSlug,
      pillar,
      status,
      summary,
      repoOrPath: repoOrPath || '',
      conversationId: conversationId || '',
      createdAt: now,
      updatedAt: now,
    };
    hub.projects.unshift(created);
    writeHub(hub);
    return textResult({ created: true, project: created });
  }
);

server.tool(
  'add_task',
  'Add a new task under a project (by project ID or slug).',
  {
    projectIdOrSlug: z.string().min(1),
    title: z.string().min(1),
    priority: PriorityEnum.default('medium'),
    status: TaskStatusEnum.default('todo'),
  },
  async ({ projectIdOrSlug, title, priority, status }) => {
    const hub = readHub();
    const project = hub.projects.find(
      (p) => p.id === projectIdOrSlug || p.slug === projectIdOrSlug
    );
    if (!project) {
      return textResult({ error: `Project not found: ${projectIdOrSlug}` });
    }
    const now = nowIso();
    const task = {
      id: newId('task'),
      projectId: project.id,
      title,
      status,
      priority,
      createdAt: now,
      ...(status === 'done' ? { completedAt: now } : {}),
    };
    hub.tasks.unshift(task);
    project.updatedAt = now;
    writeHub(hub);
    return textResult({ created: true, task });
  }
);

server.tool(
  'update_task',
  'Update a task status, title, or priority.',
  {
    taskId: z.string().min(1),
    status: TaskStatusEnum.optional(),
    title: z.string().optional(),
    priority: PriorityEnum.optional(),
  },
  async ({ taskId, status, title, priority }) => {
    const hub = readHub();
    const idx = hub.tasks.findIndex((t) => t.id === taskId);
    if (idx < 0) {
      return textResult({ error: `Task not found: ${taskId}` });
    }
    const now = nowIso();
    const prev = hub.tasks[idx];
    const nextStatus = status ?? prev.status;
    const updated = {
      ...prev,
      title: title ?? prev.title,
      priority: priority ?? prev.priority,
      status: nextStatus,
      completedAt: nextStatus === 'done' ? prev.completedAt || now : undefined,
    };
    hub.tasks[idx] = updated;
    const proj = hub.projects.find((p) => p.id === updated.projectId);
    if (proj) proj.updatedAt = now;
    writeHub(hub);
    return textResult({ updated: true, task: updated });
  }
);

server.tool(
  'log_update',
  'Log a progress update, decision, blocker, or shipped milestone for a project.',
  {
    projectIdOrSlug: z.string().min(1),
    message: z.string().min(1),
    source: z.enum(['antigravity', 'codex', 'claude-code', 'mcp', 'web']).default('mcp'),
    type: LogTypeEnum.default('update'),
    taskId: z.string().optional(),
  },
  async ({ projectIdOrSlug, message, source, type, taskId }) => {
    const hub = readHub();
    const project = hub.projects.find(
      (p) => p.id === projectIdOrSlug || p.slug === projectIdOrSlug
    );
    if (!project) {
      return textResult({ error: `Project not found: ${projectIdOrSlug}` });
    }
    const now = nowIso();
    const log = {
      id: newId('log'),
      projectId: project.id,
      ...(taskId ? { taskId } : {}),
      source,
      type,
      message,
      createdAt: now,
    };
    hub.logs.unshift(log);
    project.updatedAt = now;
    writeHub(hub);
    return textResult({ created: true, log });
  }
);

server.tool(
  'get_activity_feed',
  'Get recent update logs across all projects.',
  {
    limit: z.number().int().min(1).max(100).default(20),
    projectIdOrSlug: z.string().optional(),
  },
  async ({ limit, projectIdOrSlug }) => {
    const hub = readHub();
    let logs = hub.logs;
    if (projectIdOrSlug) {
      const project = hub.projects.find(
        (p) => p.id === projectIdOrSlug || p.slug === projectIdOrSlug
      );
      if (project) {
        logs = logs.filter((l) => l.projectId === project.id);
      }
    }
    return textResult(logs.slice(0, limit));
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
