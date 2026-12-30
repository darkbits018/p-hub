import { useState } from 'react';
import { AlertTriangle, Clock, Mail, Rocket, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import type { LogEntry, Project, Task } from '../types';
import { PILLAR_META } from '../types';

interface ReviewViewProps {
  projects: Project[];
  tasks: Task[];
  logs: LogEntry[];
  onSelectProject: (project: Project) => void;
}

export function ReviewView({ projects, tasks, logs, onSelectProject }: ReviewViewProps) {
  const [sending, setSending] = useState(false);

  const now = Date.now();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const todayStr = new Date().toISOString().slice(0, 10);

  const blockers = logs.filter((l) => l.type === 'blocker').slice(0, 8);
  const shippedLast7d = logs.filter(
    (l) => l.type === 'shipped' && now - new Date(l.createdAt).getTime() <= sevenDaysMs
  );
  const staleProjects = projects.filter(
    (p) => p.status === 'active' && now - new Date(p.updatedAt).getTime() >= sevenDaysMs
  );
  const dueTasks = tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate <= todayStr);
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const sendDigest = async () => {
    setSending(true);
    try {
      const res = await fetch('/api/review/send-digest', {
        method: 'POST',
        credentials: 'include',
      });
      const data = (await res.json()) as { ok?: boolean; sentTo?: string; error?: string };
      if (!res.ok) {
        toast.error(data.error || 'Failed to send digest');
        return;
      }
      toast.success(`Weekly digest sent to ${data.sentTo}`);
    } catch {
      toast.error('Network error sending digest');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="bento-card border-beam p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#FF4D00]">
            WEEKLY REVIEW & RADAR
          </span>
          <h2 className="text-2xl font-bold text-white mt-1">
            {shippedLast7d.length} Shipped · {blockers.length} Blockers · {staleProjects.length} Stale
          </h2>
          <p className="text-xs text-[#A39A92] mt-1">
            Spots stalled active projects (7+ days idle), active blockers, and due tasks.
          </p>
        </div>
        <button
          onClick={sendDigest}
          disabled={sending}
          className="pressable cta-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF4D00] text-white text-xs font-bold disabled:opacity-60"
        >
          <Mail className="w-4 h-4" />
          {sending ? 'Sending...' : 'Send Digest to Gmail'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Blockers */}
        <div className="bento-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="w-4 h-4" />
            <h3 className="font-mono-tech text-xs uppercase tracking-wider">
              BLOCKERS ({blockers.length})
            </h3>
          </div>
          {blockers.length === 0 ? (
            <p className="text-xs text-[#A39A92] py-2">No blockers logged.</p>
          ) : (
            <div className="space-y-2">
              {blockers.map((b) => {
                const proj = projectMap.get(b.projectId);
                return (
                  <div
                    key={b.id}
                    onClick={() => proj && onSelectProject(proj)}
                    className="bento-inner p-3.5 cursor-pointer hover:border-white/20 space-y-1"
                  >
                    <div className="font-mono-tech text-[10px] text-rose-300">
                      {proj?.name || b.projectId}
                    </div>
                    <p className="text-xs text-[#CFC7C0]">{b.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Stale Projects */}
        <div className="bento-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#F59E0B]">
            <Clock className="w-4 h-4" />
            <h3 className="font-mono-tech text-xs uppercase tracking-wider">
              STALE ACTIVE PROJECTS (7D+ IDLE · {staleProjects.length})
            </h3>
          </div>
          {staleProjects.length === 0 ? (
            <p className="text-xs text-[#A39A92] py-2">All active projects updated recently.</p>
          ) : (
            <div className="space-y-2">
              {staleProjects.map((p) => {
                const meta = PILLAR_META[p.pillar];
                return (
                  <div
                    key={p.id}
                    onClick={() => onSelectProject(p)}
                    className="bento-inner p-3.5 cursor-pointer hover:border-white/20 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{p.name}</div>
                      <div className="font-mono-tech text-[10px]" style={{ color: meta.color }}>
                        Last updated {new Date(p.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="font-mono-tech text-xs text-[#A39A92]">
                      {p.stats.doneCount}/{p.stats.totalCount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Due / Overdue Tasks */}
        <div className="bento-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#22D3EE]">
            <CheckCircle2 className="w-4 h-4" />
            <h3 className="font-mono-tech text-xs uppercase tracking-wider">
              DUE / OVERDUE TASKS ({dueTasks.length})
            </h3>
          </div>
          {dueTasks.length === 0 ? (
            <p className="text-xs text-[#A39A92] py-2">No tasks due today or overdue.</p>
          ) : (
            <div className="space-y-2">
              {dueTasks.map((t) => {
                const proj = projectMap.get(t.projectId);
                return (
                  <div
                    key={t.id}
                    onClick={() => proj && onSelectProject(proj)}
                    className="bento-inner p-3.5 cursor-pointer hover:border-white/20 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-white truncate">{t.title}</div>
                      <div className="font-mono-tech text-[10px] text-[#A39A92]">{proj?.name}</div>
                    </div>
                    <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 shrink-0">
                      {t.dueDate}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Shipped Last 7 Days */}
        <div className="bento-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#10B981]">
            <Rocket className="w-4 h-4" />
            <h3 className="font-mono-tech text-xs uppercase tracking-wider">
              SHIPPED LAST 7 DAYS ({shippedLast7d.length})
            </h3>
          </div>
          {shippedLast7d.length === 0 ? (
            <p className="text-xs text-[#A39A92] py-2">Nothing marked shipped in the last 7 days.</p>
          ) : (
            <div className="space-y-2">
              {shippedLast7d.map((l) => {
                const proj = projectMap.get(l.projectId);
                return (
                  <div key={l.id} className="bento-inner p-3.5 space-y-1">
                    <div className="font-mono-tech text-[10px] text-[#10B981]">{proj?.name}</div>
                    <p className="text-xs text-[#CFC7C0]">{l.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
