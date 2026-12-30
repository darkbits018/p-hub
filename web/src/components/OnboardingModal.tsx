import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Check, Copy, FolderSearch, MessageSquareCode, Sparkles, Terminal, X } from 'lucide-react';
import { toast } from 'sonner';
import type { McpConfigs } from '../types';

interface OnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  configs: McpConfigs | null;
}

export function OnboardingModal({ open, onOpenChange, configs }: OnboardingModalProps) {
  const [scanDir, setScanDir] = useState('W:\\');
  const [agentKind, setAgentKind] = useState<'antigravity' | 'claude' | 'codex'>('antigravity');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://p-hub.workers.dev';
  const token = configs?.apiToken || '<YOUR_MCP_TOKEN>';
  const mcpUrl = `${origin}/mcp`;

  const prompt1Mcp =
    agentKind === 'claude'
      ? `Connect the learning-account-hub MCP server to Claude Code by running:\nclaude mcp add --transport http --header "Authorization: Bearer ${token}" learning-account-hub "${mcpUrl}"\n\nThen verify the connection by calling get_dashboard_summary.`
      : agentKind === 'codex'
      ? `Add this MCP server to ~/.codex/config.toml:\n\n${configs?.codexToml || ''}\n\nThen verify the connection by calling get_dashboard_summary.`
      : `Add this MCP server to my Antigravity MCP config:\n\n${configs?.antigravityOrClaudeDesktop || ''}\n\nAlso remember to always call list_projects before upsert_project, pass gitRemote + repoOrPath when available, and automatically call log_update / update_task whenever we ship work or make decisions. Verify by calling get_dashboard_summary.`;

  const prompt2ScanDir = `Scan the directory "${scanDir}" (top-level folders only; ignore node_modules, .venv, dist, .git, and temp folders).
1. Show me the list of candidate project folders and ask me to confirm which ones are real projects.
2. First call list_projects on learning-account-hub so we don't create duplicates.
3. For each folder I confirm, inspect its README.md, package.json / pyproject.toml, git remote get-url origin, and recent git log (git log -n 5).
4. Call upsert_project (including name, pillar, status, summary, repoOrPath, and gitRemote), add_task for any clear next steps/TODOs, and log_update with the current status.`;

  const prompt3Conversations =
    agentKind === 'claude'
      ? `Scan my recent Claude Code sessions (in ~/.claude/projects/) for ongoing projects and work.
1. Call list_projects on learning-account-hub first to match existing projects by gitRemote, repoOrPath, or slug.
2. Summarize what I was trying to do in each session and its current status, and ask me which ones to import.
3. For the ones I confirm, call upsert_project, add_task for unfinished steps, and log_update with source "claude-code".`
      : agentKind === 'codex'
      ? `Scan my recent Codex sessions (in ~/.codex/sessions/) for ongoing projects and work.
1. Call list_projects on learning-account-hub first to match existing projects by gitRemote, repoOrPath, or slug.
2. Summarize what I was trying to do in each session and its current status, and ask me which ones to import.
3. For the ones I confirm, call upsert_project, add_task for unfinished steps, and log_update with source "codex".`
      : `Inspect my past Antigravity conversations in this workspace/project (using ListConversations and transcript.jsonl).
1. Call list_projects on learning-account-hub first so we reuse existing projects (matching by gitRemote, repoOrPath, or slug).
2. Summarize what I was trying to do in each conversation and its current status, and ask me which ones to import.
3. For the ones I confirm, call upsert_project (including conversationId, repoOrPath, gitRemote), add_task for open next steps, and log_update with source "antigravity".`;

  const copyPrompt = async (key: string, text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`Copied ${label}`);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-2xl max-h-[88vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 bento-card p-6 md:p-7 shadow-2xl space-y-5">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 flex items-center justify-center text-[#10B981]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <Dialog.Title className="text-lg font-bold text-white">
                  Onboard Your Workspace in 3 Prompts
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[#A39A92] mt-0.5">
                  Copy these prompts into Antigravity, Claude Code, or Codex to connect MCP and import your projects.
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close className="pressable p-2 rounded-full bg-white/5 hover:bg-white/10 text-[#CFC7C0]">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          {/* Agent selector */}
          <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-full border border-white/10">
            {(
              [
                ['antigravity', 'Antigravity'],
                ['claude', 'Claude Code'],
                ['codex', 'Codex'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAgentKind(id)}
                className={`pressable flex-1 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  agentKind === id ? 'bg-white text-black' : 'text-[#CFC7C0] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Step 1: MCP Setup */}
          <div className="bento-inner p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#8B5CF6]" />
                <span className="font-mono-tech text-xs font-semibold text-white">
                  1. SET UP MCP CONNECTION
                </span>
              </div>
              <button
                onClick={() => copyPrompt('p1', prompt1Mcp, 'MCP Setup Prompt')}
                className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
              >
                {copiedKey === 'p1' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'p1' ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
            <pre className="font-mono-tech text-[11px] text-[#CFC7C0] whitespace-pre-wrap bg-black/40 p-3 rounded-xl border border-white/5 max-h-40 overflow-y-auto">
              {prompt1Mcp}
            </pre>
          </div>

          {/* Step 2: Scan Directory */}
          <div className="bento-inner p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderSearch className="w-4 h-4 text-[#10B981]" />
                <span className="font-mono-tech text-xs font-semibold text-white">
                  2. SCAN A DIRECTORY FOR PROJECTS
                </span>
              </div>
              <button
                onClick={() => copyPrompt('p2', prompt2ScanDir, 'Directory Scan Prompt')}
                className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
              >
                {copiedKey === 'p2' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'p2' ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-[11px] text-[#A39A92]">Folder:</span>
              <input
                value={scanDir}
                onChange={(e) => setScanDir(e.target.value)}
                className="flex-1 bg-black/40 border border-white/10 rounded-full px-3 py-1 font-mono-tech text-xs text-white outline-none focus:border-white/30"
              />
            </div>
            <pre className="font-mono-tech text-[11px] text-[#CFC7C0] whitespace-pre-wrap bg-black/40 p-3 rounded-xl border border-white/5 max-h-40 overflow-y-auto">
              {prompt2ScanDir}
            </pre>
          </div>

          {/* Step 3: Scan Conversations */}
          <div className="bento-inner p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareCode className="w-4 h-4 text-[#F59E0B]" />
                <span className="font-mono-tech text-xs font-semibold text-white">
                  3. IMPORT PAST CONVERSATIONS
                </span>
              </div>
              <button
                onClick={() => copyPrompt('p3', prompt3Conversations, 'Conversation Import Prompt')}
                className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
              >
                {copiedKey === 'p3' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'p3' ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
            <pre className="font-mono-tech text-[11px] text-[#CFC7C0] whitespace-pre-wrap bg-black/40 p-3 rounded-xl border border-white/5 max-h-40 overflow-y-auto">
              {prompt3Conversations}
            </pre>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
