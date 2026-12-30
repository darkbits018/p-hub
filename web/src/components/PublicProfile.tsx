import { useEffect, useState } from 'react';
import { Globe, Layers } from 'lucide-react';
import type { LogEntry, Project } from '../types';
import { PILLAR_META } from '../types';

interface PublicProfileProps {
  username: string;
}

export function PublicProfile({ username }: PublicProfileProps) {
  const [data, setData] = useState<{
    username: string;
    projects: Project[];
    logs: LogEntry[];
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/public/${encodeURIComponent(username)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('Profile not found');
        return r.json();
      })
      .then((d) => setData(d))
      .catch(() => setError('Public profile not found.'));
  }, [username]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#070605] text-white flex items-center justify-center p-6">
        <div className="bento-card p-8 text-center space-y-2 max-w-md">
          <div className="font-mono-tech text-xs text-[#A39A92]">404</div>
          <h1 className="text-xl font-bold">{error}</h1>
          <a href="/" className="inline-block text-xs text-[#10B981] hover:underline mt-2">
            Go to Grimm's Hub
          </a>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#070605] flex items-center justify-center font-mono-tech text-xs text-[#A39A92]">
        LOADING PUBLIC DEVLOG...
      </div>
    );
  }

  const projectMap = new Map(data.projects.map((p) => [p.id, p]));

  return (
    <div className="min-h-screen bg-[#070605] text-white pb-16">
      <header className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        <div className="bento-card p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981]">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold">@{data.username}</h1>
                <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                  <Globe className="w-3 h-3" /> BUILD IN PUBLIC
                </span>
              </div>
              <p className="font-mono-tech text-[11px] text-[#A39A92] mt-0.5">
                {data.projects.length} PUBLIC PROJECT{data.projects.length === 1 ? '' : 'S'} ·{' '}
                {data.logs.length} DEVLOG{data.logs.length === 1 ? '' : 'S'}
              </p>
            </div>
          </div>
          <a
            href="/"
            className="pressable px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
          >
            Open App
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {data.projects.length === 0 ? (
          <div className="bento-card p-8 text-center text-sm text-[#A39A92]">
            No public projects shared yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.projects.map((p) => {
              const meta = PILLAR_META[p.pillar];
              return (
                <div key={p.id} className="bento-card p-6 space-y-3">
                  <div className="flex items-center justify-between">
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
                      {p.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white">{p.name}</h2>
                  <p className="text-xs text-[#CFC7C0] leading-relaxed">{p.summary}</p>
                  <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${p.stats.percent}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {data.logs.length > 0 && (
          <div className="bento-card p-6 space-y-3">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#A39A92]">
              PUBLIC DEVLOG
            </span>
            <div className="space-y-2.5">
              {data.logs.map((l) => {
                const proj = projectMap.get(l.projectId);
                const meta = proj ? PILLAR_META[proj.pillar] : PILLAR_META.engineering;
                return (
                  <div key={l.id} className="bento-inner p-3.5 space-y-1">
                    <div className="flex items-center justify-between font-mono-tech text-[10px]">
                      <div className="flex items-center gap-2">
                        <span style={{ color: meta.color }}>{proj?.name}</span>
                        <span className="text-[#A39A92] uppercase">· {l.type}</span>
                      </div>
                      <span className="text-[#A39A92]">
                        {new Date(l.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#CFC7C0] leading-relaxed">{l.message}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
