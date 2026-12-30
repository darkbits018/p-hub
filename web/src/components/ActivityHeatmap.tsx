import { useMemo } from 'react';
import type { LogEntry, Task } from '../types';

interface ActivityHeatmapProps {
  logs: LogEntry[];
  tasks: Task[];
}

export function ActivityHeatmap({ logs, tasks }: ActivityHeatmapProps) {
  const days = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of logs) {
      const d = l.createdAt.slice(0, 10);
      counts.set(d, (counts.get(d) || 0) + 1);
    }
    for (const t of tasks) {
      if (t.completedAt) {
        const d = t.completedAt.slice(0, 10);
        counts.set(d, (counts.get(d) || 0) + 1);
      }
    }

    const result: { date: string; count: number }[] = [];
    const today = new Date();
    // 14 weeks = 98 days
    for (let i = 97; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const key = dt.toISOString().slice(0, 10);
      result.push({ date: key, count: counts.get(key) || 0 });
    }
    return result;
  }, [logs, tasks]);

  const getColor = (count: number) => {
    if (count === 0) return 'rgba(255,255,255,0.05)';
    if (count === 1) return 'rgba(16, 185, 129, 0.35)';
    if (count === 2) return 'rgba(16, 185, 129, 0.65)';
    return '#10B981';
  };

  return (
    <div className="bento-card p-6 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#A39A92]">
            ACTIVITY TELEMETRY
          </span>
          <h3 className="text-base font-semibold text-white mt-0.5">Last 98 Days</h3>
        </div>
        <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-[#A39A92]">
          <span>Less</span>
          {[0, 1, 2, 3].map((lvl) => (
            <span
              key={lvl}
              className="w-2.5 h-2.5 rounded-[3px] inline-block border border-white/10"
              style={{ backgroundColor: getColor(lvl) }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="grid grid-cols-14 gap-1.5">
        {days.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count} update${d.count === 1 ? '' : 's'}`}
            className="aspect-square rounded-[4px] border border-white/5 transition-transform duration-150 hover:scale-125"
            style={{ backgroundColor: getColor(d.count) }}
          />
        ))}
      </div>

      <p className="font-mono-tech text-[11px] text-[#A39A92]">
        Each square is a day. Brighter means more shipped logs & completed tasks.
      </p>
    </div>
  );
}
