import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Check, Copy, Terminal, X } from 'lucide-react';
import { toast } from 'sonner';
import type { McpConfigs } from '../types';

interface McpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  configs: McpConfigs | null;
  onRotateToken?: () => Promise<void>;
}

const MCP_TOOLS = [
  ['get_dashboard_summary', 'Project counts, task completion %, and recent activity'],
  ['list_projects', 'Filter projects by status or pillar'],
  ['get_project', 'Read full project details, tasks, and logs'],
  ['upsert_project', 'Create or update a project from any coding agent'],
  ['add_task', 'Add a task under any project'],
  ['update_task', 'Mark a task todo / in_progress / done'],
  ['log_update', 'Append an update, decision, blocker, or shipped log'],
  ['get_activity_feed', 'Fetch latest cross-project updates'],
];

export function McpModal({ open, onOpenChange, configs, onRotateToken }: McpModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    toast.success(`Copied ${label} config`);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md transition-opacity" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-2xl max-h-[86vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 bento-card p-6 md:p-7 shadow-2xl">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 flex items-center justify-center text-[#10B981]">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <Dialog.Title className="text-lg font-bold text-white">
                  Connect MCP to Antigravity, Claude Code & Codex
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A39A92] mt-0.5">
                  All agents read and write the same local store in real time.
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close className="pressable p-2 rounded-full bg-white/5 hover:bg-white/10 text-[#CFC7C0]">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          {configs ? (
            <div className="space-y-5 mt-5">
              {configs.apiToken && (
                <div className="bento-inner p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A39A92]">
                      YOUR PERSONAL MCP TOKEN
                    </span>
                    <div className="font-mono-tech text-xs text-white truncate mt-0.5">
                      {configs.apiToken}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyText('tok', configs.apiToken!, 'MCP Token')}
                      className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
                    >
                      {copiedKey === 'tok' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'tok' ? 'Copied' : 'Copy'}
                    </button>
                    {onRotateToken && (
                      <button
                        onClick={onRotateToken}
                        className="pressable px-3 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs text-rose-300"
                      >
                        Rotate
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Antigravity / Claude Desktop */}
              <div className="bento-inner p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-semibold text-[#10B981]">
                    ANTIGRAVITY / CLAUDE DESKTOP (mcp_config.json)
                  </span>
                  <button
                    onClick={() =>
                      copyText('ag', configs.antigravityOrClaudeDesktop, 'Antigravity MCP')
                    }
                    className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
                  >
                    {copiedKey === 'ag' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'ag' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="font-mono-tech text-[11px] text-[#CFC7C0] overflow-x-auto bg-black/40 p-3 rounded-xl border border-white/5">
                  {configs.antigravityOrClaudeDesktop}
                </pre>
              </div>

              {/* Claude Code CLI */}
              <div className="bento-inner p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-semibold text-[#F59E0B]">
                    CLAUDE CODE CLI
                  </span>
                  <button
                    onClick={() => copyText('cc', configs.claudeCodeCli, 'Claude Code CLI')}
                    className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
                  >
                    {copiedKey === 'cc' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'cc' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="font-mono-tech text-[11px] text-[#CFC7C0] overflow-x-auto bg-black/40 p-3 rounded-xl border border-white/5">
                  {configs.claudeCodeCli}
                </pre>
              </div>

              {/* Codex CLI */}
              <div className="bento-inner p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-semibold text-[#8B5CF6]">
                    OPENAI CODEX (~/.codex/config.toml)
                  </span>
                  <button
                    onClick={() => copyText('codex', configs.codexToml, 'Codex TOML')}
                    className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
                  >
                    {copiedKey === 'codex' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'codex' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="font-mono-tech text-[11px] text-[#CFC7C0] overflow-x-auto bg-black/40 p-3 rounded-xl border border-white/5">
                  {configs.codexToml}
                </pre>
              </div>

              {configs.githubWebhookUrl && (
                <div className="bento-inner p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs font-semibold text-[#FB7185]">
                      GITHUB WEBHOOK URL (PUSH & MERGED PR AUTO-LOG)
                    </span>
                    <button
                      onClick={() => copyText('gh', configs.githubWebhookUrl!, 'GitHub Webhook URL')}
                      className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
                    >
                      {copiedKey === 'gh' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'gh' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="font-mono-tech text-[11px] text-[#CFC7C0] overflow-x-auto bg-black/40 p-3 rounded-xl border border-white/5">
                    {configs.githubWebhookUrl}
                  </pre>
                </div>
              )}

              {/* Exposed Tools */}
              <div className="space-y-2">
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A39A92]">
                  EXPOSED MCP TOOLS (8)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MCP_TOOLS.map(([name, desc]) => (
                    <div key={name} className="bento-inner px-3 py-2">
                      <div className="font-mono-tech text-xs text-white">{name}</div>
                      <div className="text-[11px] text-[#A39A92] mt-0.5">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-[#A39A92]">Loading MCP config...</div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
