import { useEffect } from 'react';
import { Command } from 'cmdk';
import { FolderKanban, Plus, Search, Terminal, CheckSquare } from 'lucide-react';
import type { Project } from '../types';
import { PILLAR_META } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  onSelectProject: (project: Project) => void;
  onOpenMcp: () => void;
  onOpenQuickAdd: (mode: 'project' | 'task' | 'log') => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  projects,
  onSelectProject,
  onOpenMcp,
  onOpenQuickAdd,
}: CommandPaletteProps) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-start justify-center pt-[14vh] px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl bento-card overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="w-full text-white">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
            <Search className="w-4 h-4 text-[#A39A92]" />
            <Command.Input
              autoFocus
              placeholder="Jump to project, add task, or open MCP setup..."
              className="w-full bg-transparent text-sm text-white placeholder:text-[#A39A92] outline-none"
            />
            <kbd className="font-mono-tech text-[10px] px-2 py-0.5 rounded bg-white/10 text-[#A39A92]">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-1">
            <Command.Empty className="py-8 text-center text-xs text-[#A39A92]">
              No matching project or action.
            </Command.Empty>

            <Command.Group heading="Quick Actions" className="px-2 py-1 text-[10px] font-mono-tech uppercase tracking-wider text-[#A39A92]">
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onOpenQuickAdd('task');
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[#CFC7C0] aria-selected:bg-white/10 aria-selected:text-white cursor-pointer"
              >
                <CheckSquare className="w-4 h-4 text-[#10B981]" />
                Add new task
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onOpenQuickAdd('log');
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[#CFC7C0] aria-selected:bg-white/10 aria-selected:text-white cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#FF4D00]" />
                Log an update
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onOpenQuickAdd('project');
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[#CFC7C0] aria-selected:bg-white/10 aria-selected:text-white cursor-pointer"
              >
                <FolderKanban className="w-4 h-4 text-[#F59E0B]" />
                Create new project
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onOpenChange(false);
                  onOpenMcp();
                }}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[#CFC7C0] aria-selected:bg-white/10 aria-selected:text-white cursor-pointer"
              >
                <Terminal className="w-4 h-4 text-[#8B5CF6]" />
                Connect MCP (Antigravity / Claude Code / Codex)
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Projects" className="px-2 py-1 text-[10px] font-mono-tech uppercase tracking-wider text-[#A39A92]">
              {projects.map((p) => {
                const meta = PILLAR_META[p.pillar];
                return (
                  <Command.Item
                    key={p.id}
                    value={`${p.name} ${p.pillar} ${p.status}`}
                    onSelect={() => {
                      onOpenChange(false);
                      onSelectProject(p);
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm text-[#CFC7C0] aria-selected:bg-white/10 aria-selected:text-white cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="truncate">{p.name}</span>
                    </div>
                    <span className="font-mono-tech text-[11px] text-[#A39A92] shrink-0">
                      {p.stats.doneCount}/{p.stats.totalCount}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
