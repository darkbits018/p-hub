import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Cpu,
  Database,
  GitBranch,
  Globe,
  Layers,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: (mode: 'login' | 'register') => void;
}

const REPLAY_SCENES = [
  {
    id: 'antigravity',
    tab: '01 · Antigravity',
    accent: '#38BDF8',
    agent: 'Antigravity',
    cmd: 'antigravity> "Finish the Nova Glance widgets and log it"',
    mcp: 'MCP -> log_update({ project: "maintenance-os", type: "shipped", source: "antigravity" })',
    result: 'D1 updated · 4/4 Glance widgets marked shipped · Streak synced',
  },
  {
    id: 'github',
    tab: '02 · GitHub Push',
    accent: '#F472B6',
    agent: 'GitHub Webhook',
    cmd: 'git push origin main  # 3 commits pushed without an AI open',
    mcp: 'POST /api/webhooks/github -> matched git_remote "github.com/darkbits018/p-hub"',
    result: 'Auto-logged: "GitHub push to main (3 commits)" under p-hub',
  },
  {
    id: 'handoff',
    tab: '03 · Switch to Claude Code',
    accent: '#A78BFA',
    agent: 'Claude Code',
    cmd: 'claude> "Pick up Maintenance OS from where Antigravity left off"',
    mcp: 'MCP -> get_project("maintenance-os") -> loaded 4 open tasks + notes + last 5 logs',
    result: 'Zero re-explaining · Claude Code continues on the exact same project',
  },
] as const;

const MCP_TOOLS = [
  'upsert_project()',
  'log_update()',
  'add_task()',
  'update_task()',
  'update_project_notes()',
  'get_project()',
  'list_projects()',
  'get_dashboard_summary()',
];

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const [exploded, setExploded] = useState(true);
  const [activeLayer, setActiveLayer] = useState<0 | 1 | 2>(1);
  const [sceneIdx, setSceneIdx] = useState(0);
  const scene = REPLAY_SCENES[sceneIdx];

  return (
    <div className="min-h-screen bg-[#05070D] text-[#F8FAFC] overflow-x-hidden relative">
      {/* Subtle architectural dot grid + cosmic aurora */}
      <div
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div
        className="pointer-events-none fixed -top-48 left-1/2 -translate-x-1/2 w-[900px] h-[440px] rounded-full blur-[140px] opacity-35"
        style={{
          background:
            'linear-gradient(90deg, rgba(56,189,248,0.35) 0%, rgba(167,139,250,0.35) 50%, rgba(244,114,182,0.3) 100%)',
        }}
      />

      {/* Minimal Editorial Header */}
      <header className="relative z-20 max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#818CF8] flex items-center justify-center text-[#05070D] shadow-lg shadow-sky-500/20">
            <Layers className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight">Grimm's Hub</div>
            <div className="font-mono-tech text-[10px] tracking-widest text-slate-400 uppercase">
              Multi-Agent Project Memory
            </div>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-slate-300">
          <a href="#stack-3d" className="hover:text-white transition-colors">
            3D Architecture
          </a>
          <a href="#replay" className="hover:text-white transition-colors">
            Live Replay
          </a>
          <a href="#contrast" className="hover:text-white transition-colors">
            Why p-hub
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onGetStarted('login')}
            className="pressable px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
          >
            Sign In
          </button>
          <button
            onClick={() => onGetStarted('register')}
            className="pressable inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#05070D] text-xs font-bold hover:bg-sky-100 transition-colors"
          >
            Launch Hub
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-24 space-y-28">
        {/* HERO: Centered Editorial Statement + 3D Isometric Exploded Stack */}
        <section id="stack-3d" className="space-y-14">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/25 font-mono-tech text-[11px] text-sky-300"
            >
              <Sparkles className="w-3.5 h-3.5" />
              SHARED MEMORY FOR ANTIGRAVITY · CLAUDE CODE · CODEX
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.06] text-white"
            >
              Your AI agents code fast.{' '}
              <span className="bg-gradient-to-r from-[#38BDF8] via-[#A78BFA] to-[#F472B6] bg-clip-text text-transparent">
                Your project memory shouldn't vanish.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto"
            >
              Every conversation in Antigravity, Claude Code, or Codex starts from scratch unless
              they share one source of truth. Grimm's Hub gives every agent live MCP read/write
              access to your projects, tasks, notes, and devlogs on Cloudflare.
            </motion.p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onGetStarted('register')}
                className="pressable inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#818CF8] text-[#05070D] font-bold text-sm shadow-lg shadow-sky-500/25"
              >
                Create Free Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setExploded((v) => !v)}
                className="pressable inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold text-slate-200"
              >
                {exploded ? 'Collapse 3D Stack' : 'Explode 3D Stack'}
              </button>
            </div>
          </div>

          {/* 3D Isometric Exploded Architecture Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div
              className="lg:col-span-7 h-[360px] sm:h-[400px] flex items-center justify-center relative"
              style={{ perspective: 1400 }}
            >
              <div
                className="relative w-[300px] sm:w-[380px] h-[220px]"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: 'rotateX(54deg) rotateZ(-28deg)',
                }}
              >
                {/* Layer 2 (Bottom): Cloudflare D1 + Isolation */}
                <motion.div
                  onClick={() => setActiveLayer(2)}
                  animate={{
                    z: exploded ? -70 : 0,
                    scale: activeLayer === 2 ? 1.03 : 1,
                  }}
                  transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className={`absolute inset-0 rounded-2xl border p-5 cursor-pointer backdrop-blur-md transition-colors ${
                    activeLayer === 2
                      ? 'bg-[#0F172A]/95 border-[#F472B6] shadow-[0_20px_50px_rgba(244,114,182,0.25)]'
                      : 'bg-[#0F172A]/85 border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-bold text-[#F472B6] flex items-center gap-1.5">
                      <Database className="w-4 h-4" /> LAYER 03 · CLOUDFLARE D1
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-400">SQLITE EDGE</span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 font-mono-tech text-[10px]">
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                      projects
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                      tasks
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                      logs
                    </div>
                  </div>
                  <div className="mt-3 font-mono-tech text-[10px] text-slate-400">
                    WHERE user_id = ? · git_remote deduplication
                  </div>
                </motion.div>

                {/* Layer 1 (Middle): MCP Protocol & Deduplication */}
                <motion.div
                  onClick={() => setActiveLayer(1)}
                  animate={{
                    z: exploded ? 10 : 12,
                    scale: activeLayer === 1 ? 1.03 : 1,
                  }}
                  transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className={`absolute inset-0 rounded-2xl border p-5 cursor-pointer backdrop-blur-md transition-colors ${
                    activeLayer === 1
                      ? 'bg-[#111827]/95 border-[#A78BFA] shadow-[0_20px_50px_rgba(167,139,250,0.28)]'
                      : 'bg-[#111827]/85 border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-bold text-[#A78BFA] flex items-center gap-1.5">
                      <Cpu className="w-4 h-4" /> LAYER 02 · MCP + WEBHOOKS
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-400">POST /mcp</span>
                  </div>
                  <div className="mt-4 space-y-1.5 font-mono-tech text-[11px] text-slate-200">
                    <div className="px-2.5 py-1 rounded bg-violet-500/15 border border-violet-400/30">
                      upsert_project() · log_update()
                    </div>
                    <div className="px-2.5 py-1 rounded bg-white/5 border border-white/10">
                      POST /api/webhooks/github
                    </div>
                  </div>
                </motion.div>

                {/* Layer 0 (Top): AI Coding Agents */}
                <motion.div
                  onClick={() => setActiveLayer(0)}
                  animate={{
                    z: exploded ? 90 : 24,
                    scale: activeLayer === 0 ? 1.03 : 1,
                  }}
                  transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className={`absolute inset-0 rounded-2xl border p-5 cursor-pointer backdrop-blur-md transition-colors ${
                    activeLayer === 0
                      ? 'bg-[#0B1220]/95 border-[#38BDF8] shadow-[0_20px_50px_rgba(56,189,248,0.3)]'
                      : 'bg-[#0B1220]/85 border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-bold text-[#38BDF8] flex items-center gap-1.5">
                      <Bot className="w-4 h-4" /> LAYER 01 · YOUR AI AGENTS
                    </span>
                    <span className="font-mono-tech text-[10px] text-emerald-400">● SYNCED</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 font-mono-tech text-[10px]">
                    <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                      Antigravity
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                      Claude Code
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-400/30">
                      Codex
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/30">
                      GitHub
                    </span>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Right: Layer Inspector */}
            <div className="lg:col-span-5 space-y-3">
              {[
                {
                  idx: 0 as const,
                  color: '#38BDF8',
                  title: '01 · Multi-Agent Surface',
                  desc: 'Antigravity, Claude Code, and Codex all talk to the same MCP endpoint using your personal Bearer token—plus GitHub webhooks log pushes even when no AI is open.',
                },
                {
                  idx: 1 as const,
                  color: '#A78BFA',
                  title: '02 · Canonical Matching & MCP Core',
                  desc: '9 MCP tools normalize gitRemote and folder paths so two different agents never create duplicate projects for the same codebase.',
                },
                {
                  idx: 2 as const,
                  color: '#F472B6',
                  title: '03 · Per-User Isolated D1 Storage',
                  desc: 'Every account gets Gmail OTP recovery, isolated projects/tasks/notes/logs on Cloudflare D1, and an optional public /u/<username> devlog page.',
                },
              ].map((layer) => (
                <button
                  key={layer.idx}
                  type="button"
                  onClick={() => setActiveLayer(layer.idx)}
                  className={`pressable w-full text-left p-5 rounded-2xl border transition-all ${
                    activeLayer === layer.idx
                      ? 'bg-white/[0.07] border-white/25'
                      : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="font-mono-tech text-xs font-bold" style={{ color: layer.color }}>
                    {layer.title}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1.5">{layer.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Scrolling MCP Tool Marquee */}
        <section className="overflow-hidden border-y border-white/10 py-4">
          <motion.div
            className="flex gap-8 whitespace-nowrap font-mono-tech text-xs text-slate-400"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
          >
            {[...MCP_TOOLS, ...MCP_TOOLS].map((tool, i) => (
              <span key={`${tool}-${i}`} className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                {tool}
              </span>
            ))}
          </motion.div>
        </section>

        {/* Interactive Session Replay Theater */}
        <section id="replay" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-widest text-sky-400">
                INTERACTIVE WORKFLOW REPLAY
              </div>
              <h2 className="text-2xl sm:text-4xl font-bold mt-1">
                See How It Works in Practice
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {REPLAY_SCENES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setSceneIdx(idx)}
                  className={`pressable px-3.5 py-1.5 rounded-lg font-mono-tech text-xs border transition-colors ${
                    sceneIdx === idx
                      ? 'bg-white text-[#05070D] border-white font-bold'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {s.tab}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#0B101B] p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center gap-2 pb-3 border-b border-white/10">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              <span className="font-mono-tech text-[11px] text-slate-400 ml-2">
                {scene.agent} → p-hub MCP
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
              <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                <div className="font-mono-tech text-[10px] text-slate-400">1 · YOU / AGENT</div>
                <div className="font-mono-tech text-xs text-white">{scene.cmd}</div>
              </div>

              <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                <div className="font-mono-tech text-[10px]" style={{ color: scene.accent }}>
                  2 · EDGE MCP / WEBHOOK
                </div>
                <div className="font-mono-tech text-xs text-slate-200">{scene.mcp}</div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-1.5">
                <div className="font-mono-tech text-[10px] text-emerald-300">
                  3 · LIVE HUB STATE
                </div>
                <div className="font-mono-tech text-xs text-white">{scene.result}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Before vs After Comparison for AI-Driven Developers */}
        <section id="contrast" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-rose-500/20 bg-rose-950/10 p-7 space-y-4">
            <div className="font-mono-tech text-xs font-bold text-rose-400 uppercase">
              Without Grimm's Hub
            </div>
            <h3 className="text-xl font-bold text-white">Scattered across 10 conversations</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>• You forget what you shipped yesterday in Antigravity vs Codex.</li>
              <li>• Switching to Claude Code means re-explaining your repo, tasks, and decisions.</li>
              <li>• Side projects silently stall for weeks with no blocker radar.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/15 p-7 space-y-4">
            <div className="font-mono-tech text-xs font-bold text-emerald-400 uppercase">
              With Grimm's Hub
            </div>
            <h3 className="text-xl font-bold text-white">One living memory for every agent</h3>
            <ul className="space-y-2.5 text-sm text-slate-200">
              <li>• Agents auto-log shipped work, blockers, and Markdown notes via MCP.</li>
              <li>• 1-click Copy Handoff Prompt moves full context between any AI tool.</li>
              <li>• GitHub webhooks, Weekly Review digests, and /u/you public devlogs built in.</li>
            </ul>
          </div>
        </section>

        {/* Final CTA */}
        <section className="rounded-3xl border border-white/15 bg-gradient-to-br from-[#0F172A] via-[#0B101B] to-[#111827] p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-sky-300">
              <Zap className="w-3.5 h-3.5" /> READY IN 30 SECONDS
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Give your AI coding tools a shared brain.
            </h2>
            <p className="text-sm text-slate-300">
              Onboard existing local folders & past conversations with 3 copyable prompts.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              onClick={() => onGetStarted('register')}
              className="pressable inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#05070D] font-bold text-sm"
            >
              Start Free
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="/u/abhay"
              className="pressable inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold text-white"
            >
              <Globe className="w-4 h-4 text-sky-400" />
              Sample Devlog
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
