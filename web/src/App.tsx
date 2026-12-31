import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Check,
  Command as CommandIcon,
  FolderKanban,
  Layers,
  LogOut,
  Plus,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  AuthUser,
  HubData,
  LogType,
  McpConfigs,
  Pillar,
  Priority,
  Project,
  ProjectStatus,
  Task,
} from './types';
import { PILLAR_META } from './types';
import { RadialRing } from './components/RadialRing';
import { ActivityHeatmap } from './components/ActivityHeatmap';
import { McpModal } from './components/McpModal';
import { CommandPalette } from './components/CommandPalette';
import { ProjectSheet } from './components/ProjectSheet';
import { QuickAddModal } from './components/QuickAddModal';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { ReviewView } from './components/ReviewView';
import { PublicProfile } from './components/PublicProfile';
import { LandingPage } from './components/LandingPage';

type Tab = 'overview' | 'projects' | 'tasks' | 'activity' | 'review';

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authViewMode, setAuthViewMode] = useState<'landing' | 'login' | 'register'>('landing');
  const [hub, setHub] = useState<HubData>({ projects: [], tasks: [], logs: [] });
  const [mcpConfigs, setMcpConfigs] = useState<McpConfigs | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [pillarFilter, setPillarFilter] = useState<Pillar | 'all'>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<'project' | 'task' | 'log'>('task');

  const fetchHub = useCallback(async () => {
    const res = await fetch('/api/hub', { credentials: 'include' });
    if (res.status === 401) {
      setAuthUser(null);
      return;
    }
    const data = (await res.json()) as HubData;
    setHub(data);
  }, []);

  const fetchMcpConfigs = useCallback(async () => {
    const res = await fetch('/api/mcp-configs', { credentials: 'include' });
    if (res.ok) {
      setMcpConfigs((await res.json()) as McpConfigs);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (r) => {
        if (r.ok) {
          const data = (await r.json()) as { user: AuthUser };
          setAuthUser(data.user);
        }
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!authUser) return;
    fetchHub();
    fetchMcpConfigs();
    const interval = setInterval(fetchHub, 8000);
    return () => clearInterval(interval);
  }, [authUser, fetchHub, fetchMcpConfigs]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setAuthUser(null);
    setHub({ projects: [], tasks: [], logs: [] });
    setSelectedProjectId(null);
    toast('Signed out');
  };

  const handleRotateToken = async () => {
    const res = await fetch('/api/auth/rotate-token', { method: 'POST', credentials: 'include' });
    if (res.ok) {
      const data = (await res.json()) as { user: AuthUser };
      setAuthUser(data.user);
      await fetchMcpConfigs();
      toast.success('Rotated MCP token — update your agent configs');
    }
  };

  const selectedProject = useMemo(
    () => hub.projects.find((p) => p.id === selectedProjectId) || null,
    [hub.projects, selectedProjectId]
  );

  const overallStats = useMemo(() => {
    const totalTasks = hub.tasks.length;
    const doneTasks = hub.tasks.filter((t) => t.status === 'done').length;
    const percent = totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);
    const activeProjects = hub.projects.filter((p) => p.status === 'active').length;
    const completedProjects = hub.projects.filter((p) => p.status === 'completed').length;
    return { totalTasks, doneTasks, percent, activeProjects, completedProjects };
  }, [hub]);

  const yearTelemetry = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
    const totalDays = now.getFullYear() % 4 === 0 ? 366 : 365;
    const yearPercent = Math.round((dayOfYear / totalDays) * 100);
    const dateLabel = now
      .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      .toUpperCase();
    return { dayOfYear, totalDays, yearPercent, dateLabel, year: now.getFullYear() };
  }, []);

  const filteredProjects = useMemo(() => {
    if (pillarFilter === 'all') return hub.projects;
    return hub.projects.filter((p) => p.pillar === pillarFilter);
  }, [hub.projects, pillarFilter]);

  const openTasks = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return hub.tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        const aDue = a.dueDate && a.dueDate <= todayStr ? 0 : a.dueDate ? 1 : 2;
        const bDue = b.dueDate && b.dueDate <= todayStr ? 0 : b.dueDate ? 1 : 2;
        if (aDue !== bDue) return aDue - bDue;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        const prioOrder = { high: 0, medium: 1, low: 2 };
        return prioOrder[a.priority] - prioOrder[b.priority];
      });
  }, [hub.tasks]);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of hub.projects) map.set(p.id, p);
    return map;
  }, [hub.projects]);

  const toggleTask = async (task: Task) => {
    const prevStatus = task.status;
    const nextStatus = prevStatus === 'done' ? 'todo' : 'done';
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    setHub(await res.json());

    toast(nextStatus === 'done' ? `Completed "${task.title}"` : `Reopened "${task.title}"`, {
      action: {
        label: 'Undo',
        onClick: async () => {
          const undoRes = await fetch(`/api/tasks/${task.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: prevStatus }),
          });
          setHub(await undoRes.json());
        },
      },
    });
  };

  const addTask = async (projectId: string, title: string, priority: Priority, dueDate?: string) => {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ projectId, title, priority, ...(dueDate ? { dueDate } : {}) }),
    });
    setHub(await res.json());
    toast.success('Task added');
  };

  const deleteTask = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
    setHub(await res.json());
    toast('Task deleted');
  };

  const addLog = async (projectId: string, message: string, type: LogType) => {
    const res = await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, message, type, source: 'web' }),
    });
    setHub(await res.json());
    toast.success('Update logged');
  };

  const createProject = async (payload: {
    name: string;
    pillar: Pillar;
    summary: string;
    repoOrPath: string;
  }) => {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setHub(await res.json());
    toast.success(`Created ${payload.name}`);
  };

  const updateProject = async (
    projectId: string,
    patch: { status?: ProjectStatus; notes?: string; isPublic?: boolean; gitRemote?: string }
  ) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(patch),
    });
    setHub(await res.json());
    toast.success('Project updated');
  };

  const mergeProject = async (sourceId: string, targetProjectId: string) => {
    const res = await fetch(`/api/projects/${sourceId}/merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ targetProjectId }),
    });
    if (res.ok) {
      setHub(await res.json());
      setSelectedProjectId(targetProjectId);
      toast.success('Merged duplicate project');
    }
  };

  const activeFocusProject = hub.projects.find((p) => p.status === 'active') || hub.projects[0];

  const publicMatch =
    typeof window !== 'undefined' ? window.location.pathname.match(/^\/u\/([a-zA-Z0-9_-]+)\/?$/) : null;
  if (publicMatch) {
    return <PublicProfile username={publicMatch[1]} />;
  }

  const isLandingRoute =
    typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/landing';
  if (isLandingRoute) {
    return (
      <LandingPage
        onGetStarted={(mode) => {
          window.history.pushState({}, '', '/');
          setAuthViewMode(mode);
        }}
      />
    );
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#070605] flex items-center justify-center font-mono-tech text-xs text-[#A39A92]">
        LOADING HUB...
      </div>
    );
  }

  if (!authUser) {
    if (authViewMode === 'landing') {
      return <LandingPage onGetStarted={(mode) => setAuthViewMode(mode)} />;
    }
    return (
      <AuthScreen
        initialMode={authViewMode}
        onBack={() => setAuthViewMode('landing')}
        onAuthenticated={(user) => setAuthUser(user)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#070605] text-white pb-16">
      {/* Floating Translucent Pill Top Navigation */}
      <header className="sticky top-3 z-30 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#141414]/80 backdrop-blur-xl border border-white/12 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981]">
              <Layers className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight text-white">Grimm's Hub</div>
              <div className="font-mono-tech text-[10px] text-[#A39A92]">MCP + LEARNING ACCOUNT</div>
            </div>
          </div>

          <nav className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/8 overflow-x-auto">
            {(
              [
                ['overview', 'Overview'],
                ['projects', 'Projects'],
                ['tasks', 'Tasks'],
                ['activity', 'Activity'],
                ['review', 'Review'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`pressable px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  tab === id
                    ? 'bg-white text-black'
                    : 'text-[#CFC7C0] hover:text-white hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCmdOpen(true)}
              className="pressable hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#CFC7C0]"
            >
              <CommandIcon className="w-3.5 h-3.5" />
              <span className="font-mono-tech text-[11px]">⌘K</span>
            </button>
            <button
              onClick={() => setOnboardingOpen(true)}
              className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/12 text-xs font-semibold text-[#CFC7C0]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
              Onboard
            </button>
            <button
              onClick={() => setMcpOpen(true)}
              className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-xs font-semibold text-[#C4B5FD]"
            >
              <Terminal className="w-3.5 h-3.5" />
              Connect MCP
            </button>
            <button
              onClick={() => {
                setQuickAddMode('task');
                setQuickAddOpen(true);
              }}
              className="pressable cta-sheen inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#10B981] text-black text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              Add
            </button>
            <button
              onClick={handleLogout}
              title={`Signed in as @${authUser.username} — Sign out`}
              className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#CFC7C0]"
            >
              <span className="font-mono-tech text-[11px]">@{authUser.username}</span>
              <LogOut className="w-3.5 h-3.5 text-[#A39A92]" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* Hero Telemetry + Primary Focus Row */}
        {tab === 'overview' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Hero Telemetry Card */}
            <div className="lg:col-span-8 bento-card relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div
                className="hero-glow pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(255,77,0,0.08) 60%, transparent 100%)',
                }}
              />

              <div className="relative flex flex-wrap items-center justify-between gap-6">
                <div className="space-y-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#A39A92]">
                    PROJECT TELEMETRY · {yearTelemetry.year}
                  </span>
                  <div className="flex items-baseline gap-4">
                    <h1 className="font-display text-6xl sm:text-7xl font-extrabold text-white">
                      {yearTelemetry.dateLabel}
                    </h1>
                    <span className="font-mono-tech text-xs text-[#10B981] px-2.5 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/30">
                      {overallStats.activeProjects} active · {overallStats.completedProjects} shipped
                    </span>
                  </div>
                  <p className="text-sm text-[#CFC7C0] max-w-xl">
                    Unified command center for your projects, tasks, and dev logs—synced over MCP
                    with Antigravity, Claude Code, and Codex.
                  </p>
                </div>

                <RadialRing
                  percent={overallStats.percent}
                  size={124}
                  strokeWidth={11}
                  color="#10B981"
                  label={`${overallStats.doneTasks}/${overallStats.totalTasks} TASKS`}
                />
              </div>

              {/* Year Progress Bar */}
              <div className="relative space-y-2 pt-2 border-t border-white/8">
                <div className="flex items-center justify-between font-mono-tech text-xs text-[#A39A92]">
                  <span>
                    Day {yearTelemetry.dayOfYear} of {yearTelemetry.totalDays}
                  </span>
                  <span>{yearTelemetry.yearPercent}% of {yearTelemetry.year}</span>
                </div>
                <div className="h-2 rounded-full bg-white/8 overflow-hidden relative">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#10B981] via-[#22D3EE] to-[#FF4D00] relative"
                    style={{ width: `${yearTelemetry.yearPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Active Focus Card with Conic Border Beam */}
            {activeFocusProject && (
              <div
                onClick={() => setSelectedProjectId(activeFocusProject.id)}
                className="lg:col-span-4 bento-card border-beam p-6 sm:p-7 flex flex-col justify-between gap-5 cursor-pointer hover:bg-[#171717] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#FF4D00]">
                      <Zap className="w-3.5 h-3.5" />
                      Primary Focus
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#A39A92]">
                      {activeFocusProject.stats.doneCount}/{activeFocusProject.stats.totalCount}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white">{activeFocusProject.name}</h2>
                  <p className="text-sm text-[#CFC7C0] line-clamp-3 leading-relaxed">
                    {activeFocusProject.summary}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#FF4D00]"
                      style={{ width: `${activeFocusProject.stats.percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#A39A92]">
                    <span>{PILLAR_META[activeFocusProject.pillar].label}</span>
                    <span className="text-white">Open Sheet</span>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Projects Grid */}
        {(tab === 'overview' || tab === 'projects') && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-[#A39A92]" />
                <h2 className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#A39A92]">
                  PROJECTS ({filteredProjects.length})
                </h2>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setPillarFilter('all')}
                  className={`pressable px-3 py-1 rounded-full font-mono-tech text-[11px] border ${
                    pillarFilter === 'all'
                      ? 'bg-white text-black border-white'
                      : 'bg-white/5 text-[#CFC7C0] border-white/10'
                  }`}
                >
                  All
                </button>
                {(Object.keys(PILLAR_META) as Pillar[]).map((p) => {
                  const meta = PILLAR_META[p];
                  const active = pillarFilter === p;
                  return (
                    <button
                      key={p}
                      onClick={() => setPillarFilter(p)}
                      className="pressable px-3 py-1 rounded-full font-mono-tech text-[11px] border transition-colors"
                      style={{
                        backgroundColor: active ? meta.bgSoft : 'rgba(255,255,255,0.04)',
                        borderColor: active ? meta.color : 'rgba(255,255,255,0.1)',
                        color: active ? meta.color : '#CFC7C0',
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProjects.map((project) => {
                const meta = PILLAR_META[project.pillar];
                return (
                  <motion.div
                    key={project.id}
                    layout
                    onClick={() => setSelectedProjectId(project.id)}
                    className="bento-card p-5 sm:p-6 cursor-pointer relative overflow-hidden group hover:border-white/25 transition-colors flex flex-col justify-between gap-4"
                  >
                    <div
                      className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full blur-2xl opacity-60 group-hover:opacity-90 transition-opacity"
                      style={{ background: meta.glow }}
                    />
                    <div className="relative space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full border"
                          style={{
                            color: meta.color,
                            backgroundColor: meta.bgSoft,
                            borderColor: meta.borderSoft,
                          }}
                        >
                          {meta.label}
                        </span>
                        <span className="font-mono-tech text-[10px] uppercase text-[#A39A92]">
                          {project.status.replace('_', ' ')}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{project.name}</h3>
                      <p className="text-xs text-[#CFC7C0] line-clamp-2 leading-relaxed">
                        {project.summary}
                      </p>
                    </div>

                    <div className="relative space-y-2 pt-2 border-t border-white/8">
                      <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#A39A92]">
                        <span>
                          {project.stats.doneCount}/{project.stats.totalCount} tasks
                        </span>
                        <span className="text-white">{project.stats.percent}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${project.stats.percent}%`,
                            backgroundColor: meta.color,
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'review' && (
          <ReviewView
            projects={hub.projects}
            tasks={hub.tasks}
            logs={hub.logs}
            onSelectProject={(p) => setSelectedProjectId(p.id)}
          />
        )}

        {/* Bottom Asymmetric Bento: Tasks + Activity Feed + Heatmap */}
        {(tab === 'overview' || tab === 'tasks' || tab === 'activity') && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Open Tasks Checklist */}
            {(tab === 'overview' || tab === 'tasks') && (
              <div
                className={`${
                  tab === 'tasks' ? 'lg:col-span-12' : 'lg:col-span-7'
                } bento-card p-6 space-y-4`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#A39A92]">
                      ACTION QUEUE
                    </span>
                    <h3 className="text-base font-semibold text-white mt-0.5">
                      Open Tasks ({openTasks.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => {
                      setQuickAddMode('task');
                      setQuickAddOpen(true);
                    }}
                    className="pressable font-mono-tech text-xs px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/14 text-white"
                  >
                    + New Task
                  </button>
                </div>

                <div className="space-y-2">
                  {(tab === 'overview' ? openTasks.slice(0, 7) : hub.tasks).map((task) => {
                    const proj = projectMap.get(task.projectId);
                    const meta = proj ? PILLAR_META[proj.pillar] : PILLAR_META.engineering;
                    const isDone = task.status === 'done';
                    return (
                      <div
                        key={task.id}
                        className="bento-inner px-4 py-3 flex items-center justify-between gap-3 hover:border-white/18 transition-colors"
                      >
                        <button
                          onClick={() => toggleTask(task)}
                          className="pressable flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <span
                            className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all"
                            style={{
                              borderColor: isDone ? meta.color : 'rgba(255,255,255,0.28)',
                              backgroundColor: isDone ? meta.color : 'transparent',
                            }}
                          >
                            {isDone && <Check className="w-3 h-3 text-black stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-sm truncate ${
                                isDone ? 'line-through text-[#A39A92]' : 'text-white'
                              }`}
                            >
                              {task.title}
                            </div>
                            {proj && (
                              <div className="font-mono-tech text-[10px] text-[#A39A92] mt-0.5">
                                {proj.name}
                              </div>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {task.dueDate && (
                            <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-[#CFC7C0]">
                              {task.dueDate}
                            </span>
                          )}
                          <span
                            className="font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full"
                            style={{
                              color: meta.color,
                              backgroundColor: meta.bgSoft,
                            }}
                          >
                            {task.priority}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Right Column: Heatmap + Live MCP/Update Feed */}
            {(tab === 'overview' || tab === 'activity') && (
              <div
                className={`${
                  tab === 'activity' ? 'lg:col-span-12' : 'lg:col-span-5'
                } space-y-5`}
              >
                <ActivityHeatmap logs={hub.logs} tasks={hub.tasks} />

                <div className="bento-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#FF4D00]" />
                      <div>
                        <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#A39A92]">
                          LIVE MCP & DEVLOG FEED
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setQuickAddMode('log');
                        setQuickAddOpen(true);
                      }}
                      className="pressable font-mono-tech text-xs px-3 py-1.5 rounded-full bg-[#FF4D00]/15 text-[#FF6A26] border border-[#FF4D00]/30"
                    >
                      + Log
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {(tab === 'overview' ? hub.logs.slice(0, 5) : hub.logs).map((log) => {
                      const proj = projectMap.get(log.projectId);
                      const meta = proj ? PILLAR_META[proj.pillar] : PILLAR_META.engineering;
                      return (
                        <div key={log.id} className="bento-inner p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white uppercase">
                                {log.source}
                              </span>
                              <span style={{ color: meta.color }}>{proj?.name || log.projectId}</span>
                              <span className="text-[#A39A92] uppercase">· {log.type}</span>
                            </div>
                            <span className="text-[#A39A92] shrink-0">
                              {new Date(log.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs text-[#CFC7C0] leading-relaxed">{log.message}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Modals, Sheets & Command Palette */}
      <ProjectSheet
        project={selectedProject}
        username={authUser.username}
        allProjects={hub.projects}
        tasks={hub.tasks.filter((t) => t.projectId === selectedProject?.id)}
        logs={hub.logs.filter((l) => l.projectId === selectedProject?.id)}
        onClose={() => setSelectedProjectId(null)}
        onToggleTask={toggleTask}
        onAddTask={addTask}
        onDeleteTask={deleteTask}
        onAddLog={addLog}
        onUpdateProject={updateProject}
        onMergeProject={mergeProject}
      />

      <OnboardingModal
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        configs={mcpConfigs}
      />

      <McpModal
        open={mcpOpen}
        onOpenChange={setMcpOpen}
        configs={mcpConfigs}
        onRotateToken={handleRotateToken}
      />

      <QuickAddModal
        open={quickAddOpen}
        initialMode={quickAddMode}
        projects={hub.projects}
        onOpenChange={setQuickAddOpen}
        onCreateProject={createProject}
        onCreateTask={addTask}
        onCreateLog={addLog}
      />

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        projects={hub.projects}
        onSelectProject={(p) => setSelectedProjectId(p.id)}
        onOpenMcp={() => setMcpOpen(true)}
        onOpenQuickAdd={(mode) => {
          setQuickAddMode(mode);
          setQuickAddOpen(true);
        }}
      />
    </div>
  );
}
