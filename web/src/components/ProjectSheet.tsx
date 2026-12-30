import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, FileText, FolderGit2, Globe, Lock, Plus, Send, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { LogEntry, LogType, Priority, Project, ProjectStatus, Task } from '../types';
import { PILLAR_META } from '../types';

interface ProjectSheetProps {
  project: Project | null;
  username: string;
  allProjects: Project[];
  tasks: Task[];
  logs: LogEntry[];
  onClose: () => void;
  onToggleTask: (task: Task) => void;
  onAddTask: (projectId: string, title: string, priority: Priority, dueDate?: string) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onAddLog: (projectId: string, message: string, type: LogType) => Promise<void>;
  onUpdateProject: (
    projectId: string,
    patch: { status?: ProjectStatus; notes?: string; isPublic?: boolean; gitRemote?: string }
  ) => Promise<void>;
  onMergeProject: (sourceId: string, targetId: string) => Promise<void>;
}

export function ProjectSheet({
  project,
  username,
  allProjects,
  tasks,
  logs,
  onClose,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onAddLog,
  onUpdateProject,
  onMergeProject,
}: ProjectSheetProps) {
  const [sheetTab, setSheetTab] = useState<'work' | 'notes' | 'settings'>('work');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');
  const [taskDue, setTaskDue] = useState('');
  const [logMessage, setLogMessage] = useState('');
  const [logType, setLogType] = useState<LogType>('update');
  const [notesDraft, setNotesDraft] = useState('');
  const [gitRemoteDraft, setGitRemoteDraft] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');

  useEffect(() => {
    if (project) {
      setNotesDraft(project.notes || '');
      setGitRemoteDraft(project.gitRemote || '');
      setSheetTab('work');
    }
  }, [project?.id]);

  const meta = project ? PILLAR_META[project.pillar] : null;

  const copyHandoff = async () => {
    if (!project) return;
    const openTasks = tasks.filter((t) => t.status !== 'done');
    const recentLogs = logs.slice(0, 5);
    const text = [
      `Continue work on "${project.name}" (slug: ${project.slug}, status: ${project.status})`,
      project.repoOrPath ? `Workspace/Path: ${project.repoOrPath}` : '',
      project.gitRemote ? `Git Remote: ${project.gitRemote}` : '',
      `Summary: ${project.summary}`,
      openTasks.length
        ? `\nOpen Tasks:\n${openTasks.map((t) => `- [${t.priority}] ${t.title}${t.dueDate ? ` (due ${t.dueDate})` : ''}`).join('\n')}`
        : '\nOpen Tasks: None',
      recentLogs.length
        ? `\nRecent Logs:\n${recentLogs.map((l) => `- [${l.source}/${l.type}] ${l.message}`).join('\n')}`
        : '',
      project.notes ? `\nNotes:\n${project.notes}` : '',
      `\nUse the learning-account-hub MCP tools to log updates and sync tasks as we progress.`,
    ]
      .filter(Boolean)
      .join('\n');

    await navigator.clipboard.writeText(text);
    toast.success('Copied handoff prompt for Antigravity / Claude Code / Codex');
  };

  const submitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !taskTitle.trim()) return;
    await onAddTask(project.id, taskTitle.trim(), taskPriority, taskDue || undefined);
    setTaskTitle('');
    setTaskDue('');
  };

  const submitLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !logMessage.trim()) return;
    await onAddLog(project.id, logMessage.trim(), logType);
    setLogMessage('');
  };

  return (
    <AnimatePresence>
      {project && meta && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.36 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-xl bg-[#0E0D0C] border-l border-white/15 overflow-y-auto p-6 md:p-7 space-y-5 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="font-mono-tech text-[11px] px-2.5 py-0.5 rounded-full border"
                    style={{
                      color: meta.color,
                      backgroundColor: meta.bgSoft,
                      borderColor: meta.borderSoft,
                    }}
                  >
                    {meta.label}
                  </span>
                  <select
                    value={project.status}
                    onChange={(e) =>
                      onUpdateProject(project.id, { status: e.target.value as ProjectStatus })
                    }
                    className="font-mono-tech text-[11px] px-2.5 py-0.5 rounded-full bg-white/5 border border-white/15 text-[#CFC7C0] outline-none cursor-pointer"
                  >
                    <option value="active" className="bg-[#141414]">active</option>
                    <option value="paused" className="bg-[#141414]">paused</option>
                    <option value="handed_off" className="bg-[#141414]">handed_off</option>
                    <option value="completed" className="bg-[#141414]">completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onUpdateProject(project.id, { isPublic: !project.isPublic })}
                    className={`pressable inline-flex items-center gap-1 font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full border ${
                      project.isPublic
                        ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                        : 'bg-white/5 border-white/15 text-[#A39A92]'
                    }`}
                  >
                    {project.isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {project.isPublic ? 'Public' : 'Private'}
                  </button>
                </div>
                <h2 className="text-2xl font-bold text-white">{project.name}</h2>
                <p className="text-sm text-[#CFC7C0] leading-relaxed">{project.summary}</p>
                {project.repoOrPath && (
                  <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#A39A92] bg-white/5 px-2.5 py-1 rounded-lg max-w-full">
                    <FolderGit2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{project.repoOrPath}</span>
                  </div>
                )}
              </div>
              <button
                onClick={onClose}
                className="pressable p-2 rounded-full bg-white/5 hover:bg-white/10 text-[#CFC7C0] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Action bar: Copy Handoff + Public Link */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyHandoff}
                className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/35 text-xs font-semibold text-[#C4B5FD]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Handoff Prompt
              </button>
              {project.isPublic && (
                <a
                  href={`/u/${username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-xs font-semibold text-[#10B981]"
                >
                  <Globe className="w-3.5 h-3.5" />
                  View /u/{username}
                </a>
              )}
            </div>

            {/* Sheet Tabs */}
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10">
              {(
                [
                  ['work', 'Tasks & Logs'],
                  ['notes', 'Notes'],
                  ['settings', 'Repo & Merge'],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSheetTab(t)}
                  className={`pressable flex-1 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    sheetTab === t ? 'bg-white text-black' : 'text-[#CFC7C0] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {sheetTab === 'work' && (
              <>
                {/* Progress bar */}
                <div className="bento-inner p-4 space-y-2">
                  <div className="flex items-center justify-between font-mono-tech text-xs">
                    <span className="text-[#A39A92]">COMPLETION</span>
                    <span className="text-white">
                      {project.stats.doneCount}/{project.stats.totalCount} tasks ({project.stats.percent}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: meta.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${project.stats.percent}%` }}
                      transition={{ type: 'spring', bounce: 0, duration: 0.45 }}
                    />
                  </div>
                </div>

                {/* Tasks */}
                <div className="space-y-3">
                  <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A39A92]">
                    TASKS ({tasks.length})
                  </h3>
                  <form onSubmit={submitTask} className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Add a task for this project..."
                        className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm text-white placeholder:text-[#A39A92] outline-none focus:border-white/30"
                      />
                      <button
                        type="submit"
                        className="pressable inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white text-black text-xs font-semibold shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value as Priority)}
                        className="bg-white/5 border border-white/10 rounded-full px-3 py-1.5 font-mono-tech text-[11px] text-[#CFC7C0] outline-none"
                      >
                        <option value="high" className="bg-[#141414]">high priority</option>
                        <option value="medium" className="bg-[#141414]">medium priority</option>
                        <option value="low" className="bg-[#141414]">low priority</option>
                      </select>
                      <input
                        type="date"
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-full px-3 py-1 font-mono-tech text-[11px] text-[#CFC7C0] outline-none"
                      />
                    </div>
                  </form>

                  <div className="space-y-2">
                    {tasks.length === 0 && (
                      <p className="text-xs text-[#A39A92] py-2">No tasks yet.</p>
                    )}
                    {tasks.map((t) => {
                      const isDone = t.status === 'done';
                      return (
                        <div
                          key={t.id}
                          className="bento-inner px-3.5 py-2.5 flex items-center justify-between gap-3 group"
                        >
                          <button
                            onClick={() => onToggleTask(t)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
                            <span
                              className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors"
                              style={{
                                borderColor: isDone ? meta.color : 'rgba(255,255,255,0.28)',
                                backgroundColor: isDone ? meta.color : 'transparent',
                              }}
                            >
                              {isDone && <Check className="w-3 h-3 text-black stroke-[3]" />}
                            </span>
                            <span
                              className={`text-sm truncate ${
                                isDone ? 'line-through text-[#A39A92]' : 'text-white'
                              }`}
                            >
                              {t.title}
                            </span>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {t.dueDate && (
                              <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-[#CFC7C0]">
                                {t.dueDate}
                              </span>
                            )}
                            <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-[#A39A92]">
                              {t.priority}
                            </span>
                            <button
                              onClick={() => onDeleteTask(t.id)}
                              title="Delete task"
                              className="opacity-0 group-hover:opacity-100 p-1 text-[#A39A92] hover:text-rose-400 transition-opacity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Update Log */}
                <div className="space-y-3">
                  <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A39A92]">
                    LOG UPDATES ({logs.length})
                  </h3>
                  <form onSubmit={submitLog} className="flex gap-2">
                    <select
                      value={logType}
                      onChange={(e) => setLogType(e.target.value as LogType)}
                      className="bg-white/5 border border-white/10 rounded-full px-3 py-2 font-mono-tech text-xs text-[#CFC7C0] outline-none"
                    >
                      <option value="update" className="bg-[#141414]">update</option>
                      <option value="shipped" className="bg-[#141414]">shipped</option>
                      <option value="decision" className="bg-[#141414]">decision</option>
                      <option value="blocker" className="bg-[#141414]">blocker</option>
                    </select>
                    <input
                      value={logMessage}
                      onChange={(e) => setLogMessage(e.target.value)}
                      placeholder="Log progress, decision, or blocker..."
                      className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm text-white placeholder:text-[#A39A92] outline-none focus:border-white/30"
                    />
                    <button
                      type="submit"
                      className="pressable inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#FF4D00] text-white text-xs font-semibold"
                    >
                      <Send className="w-3.5 h-3.5" /> Log
                    </button>
                  </form>

                  <div className="space-y-2">
                    {logs.map((l) => (
                      <div key={l.id} className="bento-inner p-3.5 space-y-1">
                        <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#A39A92]">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-white/10 text-white uppercase">
                              {l.source}
                            </span>
                            <span className="uppercase">{l.type}</span>
                          </div>
                          <span>{new Date(l.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-[#CFC7C0] leading-relaxed">{l.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {sheetTab === 'notes' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#A39A92]">
                    <FileText className="w-4 h-4" />
                    <span className="font-mono-tech text-xs uppercase tracking-wider">
                      PROJECT NOTES & DECISIONS (MCP-EDITABLE)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateProject(project.id, { notes: notesDraft })}
                    className="pressable px-4 py-1.5 rounded-full bg-[#10B981] text-black text-xs font-bold"
                  >
                    Save Notes
                  </button>
                </div>
                <textarea
                  rows={14}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Write architecture decisions, setup commands, links, or let agents append via update_project_notes..."
                  className="w-full bg-white/5 border border-white/12 rounded-2xl p-4 font-mono-tech text-xs text-[#CFC7C0] leading-relaxed outline-none focus:border-white/30"
                />
              </div>
            )}

            {sheetTab === 'settings' && (
              <div className="space-y-5">
                <div className="bento-inner p-4 space-y-2.5">
                  <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A39A92]">
                    GIT REMOTE (FOR GITHUB WEBHOOKS & DEDUPLICATION)
                  </span>
                  <div className="flex gap-2">
                    <input
                      value={gitRemoteDraft}
                      onChange={(e) => setGitRemoteDraft(e.target.value)}
                      placeholder="https://github.com/username/repo"
                      className="flex-1 bg-black/40 border border-white/10 rounded-full px-3.5 py-2 font-mono-tech text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateProject(project.id, { gitRemote: gitRemoteDraft })}
                      className="pressable px-4 py-2 rounded-full bg-white text-black text-xs font-semibold"
                    >
                      Save
                    </button>
                  </div>
                </div>

                {allProjects.filter((p) => p.id !== project.id).length > 0 && (
                  <div className="bento-inner p-4 space-y-2.5">
                    <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A39A92]">
                      MERGE DUPLICATE INTO ANOTHER PROJECT
                    </span>
                    <div className="flex gap-2">
                      <select
                        value={mergeTargetId}
                        onChange={(e) => setMergeTargetId(e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded-full px-3.5 py-2 text-xs text-[#CFC7C0] outline-none"
                      >
                        <option value="" className="bg-[#141414]">Select target project...</option>
                        {allProjects
                          .filter((p) => p.id !== project.id)
                          .map((p) => (
                            <option key={p.id} value={p.id} className="bg-[#141414]">
                              {p.name}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!mergeTargetId}
                        onClick={async () => {
                          if (!mergeTargetId) return;
                          await onMergeProject(project.id, mergeTargetId);
                          setMergeTargetId('');
                        }}
                        className="pressable px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold text-white"
                      >
                        Merge
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
