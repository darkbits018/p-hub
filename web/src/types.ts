export type Pillar = 'engineering' | 'content' | 'creative' | 'learning' | 'hardware';
export type ProjectStatus = 'active' | 'paused' | 'handed_off' | 'completed';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type Priority = 'high' | 'medium' | 'low';
export type LogType = 'update' | 'decision' | 'blocker' | 'shipped';
export type LogSource = 'web' | 'antigravity' | 'codex' | 'claude-code' | 'mcp' | 'github';

export interface ProjectStats {
  totalCount: number;
  doneCount: number;
  percent: number;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  pillar: Pillar;
  status: ProjectStatus;
  summary: string;
  repoOrPath: string;
  gitRemote?: string;
  conversationId: string;
  notes?: string;
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
  stats: ProjectStats;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string;
  createdAt: string;
  completedAt?: string;
}

export interface LogEntry {
  id: string;
  projectId: string;
  taskId?: string;
  source: LogSource;
  type: LogType;
  message: string;
  createdAt: string;
}

export interface HubData {
  projects: Project[];
  tasks: Task[];
  logs: LogEntry[];
}

export interface AuthUser {
  id: string;
  username: string;
  email?: string | null;
  apiToken: string;
}

export interface McpConfigs {
  serverPath: string;
  apiToken?: string;
  githubWebhookUrl?: string;
  antigravityOrClaudeDesktop: string;
  claudeCodeCli: string;
  codexToml: string;
}

export const PILLAR_META: Record<
  Pillar,
  { label: string; color: string; glow: string; bgSoft: string; borderSoft: string }
> = {
  engineering: {
    label: 'Engineering & OS',
    color: '#10B981',
    glow: 'rgba(16, 185, 129, 0.16)',
    bgSoft: 'rgba(16, 185, 129, 0.12)',
    borderSoft: 'rgba(16, 185, 129, 0.35)',
  },
  content: {
    label: 'Content & Channels',
    color: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.16)',
    bgSoft: 'rgba(245, 158, 11, 0.12)',
    borderSoft: 'rgba(245, 158, 11, 0.35)',
  },
  creative: {
    label: 'VTuber & Live2D',
    color: '#8B5CF6',
    glow: 'rgba(139, 92, 246, 0.18)',
    bgSoft: 'rgba(139, 92, 246, 0.12)',
    borderSoft: 'rgba(139, 92, 246, 0.35)',
  },
  learning: {
    label: 'Japanese & Study',
    color: '#FB7185',
    glow: 'rgba(251, 113, 133, 0.16)',
    bgSoft: 'rgba(251, 113, 133, 0.12)',
    borderSoft: 'rgba(251, 113, 133, 0.35)',
  },
  hardware: {
    label: 'Hardware & DevLog',
    color: '#FF4D00',
    glow: 'rgba(255, 77, 0, 0.18)',
    bgSoft: 'rgba(255, 77, 0, 0.12)',
    borderSoft: 'rgba(255, 77, 0, 0.35)',
  },
};
