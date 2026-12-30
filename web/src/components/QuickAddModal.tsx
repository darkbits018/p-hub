import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { LogType, Pillar, Priority, Project } from '../types';

interface QuickAddModalProps {
  open: boolean;
  initialMode: 'project' | 'task' | 'log';
  projects: Project[];
  onOpenChange: (open: boolean) => void;
  onCreateProject: (payload: {
    name: string;
    pillar: Pillar;
    summary: string;
    repoOrPath: string;
  }) => Promise<void>;
  onCreateTask: (projectId: string, title: string, priority: Priority, dueDate?: string) => Promise<void>;
  onCreateLog: (projectId: string, message: string, type: LogType) => Promise<void>;
}

export function QuickAddModal({
  open,
  initialMode,
  projects,
  onOpenChange,
  onCreateProject,
  onCreateTask,
  onCreateLog,
}: QuickAddModalProps) {
  const [mode, setMode] = useState<'project' | 'task' | 'log'>(initialMode);
  const [projectId, setProjectId] = useState(projects[0]?.id || '');

  // Project fields
  const [name, setName] = useState('');
  const [pillar, setPillar] = useState<Pillar>('engineering');
  const [summary, setSummary] = useState('');
  const [repoOrPath, setRepoOrPath] = useState('');

  // Task fields
  const [taskTitle, setTaskTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState('');

  // Log fields
  const [logMsg, setLogMsg] = useState('');
  const [logType, setLogType] = useState<LogType>('update');

  const resolvedProjectId = projectId || projects[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'project') {
      if (!name.trim()) return;
      await onCreateProject({ name, pillar, summary, repoOrPath });
      setName('');
      setSummary('');
      setRepoOrPath('');
    } else if (mode === 'task') {
      if (!resolvedProjectId || !taskTitle.trim()) return;
      await onCreateTask(resolvedProjectId, taskTitle, priority, dueDate || undefined);
      setTaskTitle('');
      setDueDate('');
    } else {
      if (!resolvedProjectId || !logMsg.trim()) return;
      await onCreateLog(resolvedProjectId, logMsg, logType);
      setLogMsg('');
    }
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 bento-card p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-full border border-white/10">
              {(['task', 'log', 'project'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                    mode === m ? 'bg-white text-black' : 'text-[#CFC7C0] hover:text-white'
                  }`}
                >
                  {m === 'log' ? 'Log Update' : `New ${m}`}
                </button>
              ))}
            </div>
            <Dialog.Close className="pressable p-2 rounded-full bg-white/5 hover:bg-white/10 text-[#CFC7C0]">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode !== 'project' && (
              <div className="space-y-1.5">
                <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                  Project
                </label>
                <select
                  value={resolvedProjectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#141414]">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode === 'project' && (
              <>
                <div className="space-y-1.5">
                  <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                    Project Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. ESP32 Bike Face"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white outline-none focus:border-white/35"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                      Pillar
                    </label>
                    <select
                      value={pillar}
                      onChange={(e) => setPillar(e.target.value as Pillar)}
                      className="w-full bg-white/5 border border-white/15 rounded-2xl px-3.5 py-2.5 text-sm text-white outline-none"
                    >
                      <option value="engineering" className="bg-[#141414]">Engineering & OS</option>
                      <option value="content" className="bg-[#141414]">Content & Channels</option>
                      <option value="creative" className="bg-[#141414]">VTuber & Live2D</option>
                      <option value="learning" className="bg-[#141414]">Japanese & Study</option>
                      <option value="hardware" className="bg-[#141414]">Hardware & DevLog</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                      Workspace / Repo
                    </label>
                    <input
                      value={repoOrPath}
                      onChange={(e) => setRepoOrPath(e.target.value)}
                      placeholder="W:\bike-face"
                      className="w-full bg-white/5 border border-white/15 rounded-2xl px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                    Summary
                  </label>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="What is this project trying to achieve?"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white outline-none"
                  />
                </div>
              </>
            )}

            {mode === 'task' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                      Task Title
                    </label>
                    <input
                      required
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="e.g. Ship MCP config to Claude Code"
                      className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white outline-none focus:border-white/35"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as Priority)}
                      className="w-full bg-white/5 border border-white/15 rounded-2xl px-3.5 py-2.5 text-sm text-white outline-none"
                    >
                      <option value="high" className="bg-[#141414]">High</option>
                      <option value="medium" className="bg-[#141414]">Medium</option>
                      <option value="low" className="bg-[#141414]">Low</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                    Due Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>
            )}

            {mode === 'log' && (
              <>
                <div className="space-y-1.5">
                  <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                    Update Type
                  </label>
                  <select
                    value={logType}
                    onChange={(e) => setLogType(e.target.value as LogType)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white outline-none"
                  >
                    <option value="update" className="bg-[#141414]">Update</option>
                    <option value="shipped" className="bg-[#141414]">Shipped</option>
                    <option value="decision" className="bg-[#141414]">Decision</option>
                    <option value="blocker" className="bg-[#141414]">Blocker</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                    Message
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={logMsg}
                    onChange={(e) => setLogMsg(e.target.value)}
                    placeholder="What changed, shipped, or got blocked?"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-sm text-white outline-none"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="pressable cta-sheen w-full py-3 rounded-full bg-[#10B981] text-black font-semibold text-sm"
            >
              Save
            </button>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
