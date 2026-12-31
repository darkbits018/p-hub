import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  GitBranch,
  Globe,
  Layers,
  Lock,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: (mode: 'login' | 'register') => void;
}

const FLOW_SOURCES = [
  {
    id: 'antigravity',
    label: 'Antigravity',
    color: '#10B981',
    event: 'log_update({ source: "antigravity", type: "shipped", message: "Merged Glance widgets" })',
    desc: 'Reads project tasks at start & logs shipped milestones automatically.',
  },
  {
    id: 'claude',
    label: 'Claude Code',
    color: '#F59E0B',
    event: 'update_task({ taskId: "task_02", status: "done" })',
    desc: 'Syncs terminal refactors and updates task status in real time.',
  },
  {
    id: 'codex',
    label: 'Codex',
    color: '#8B5CF6',
    event: 'upsert_project({ name: "Maintenance OS", gitRemote: "github.com/..." })',
    desc: 'Deduplicates by gitRemote & repo path so agents never split your project.',
  },
  {
    id: 'github',
    label: 'GitHub Webhook',
    color: '#FB7185',
    event: 'POST /api/webhooks/github -> "GitHub push to main (3 commits)"',
    desc: 'Auto-logs every git push & merged PR even when coding without an AI agent.',
  },
] as const;

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [activeSource, setActiveSource] = useState<(typeof FLOW_SOURCES)[number]>(FLOW_SOURCES[0]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), {
    stiffness: 180,
    damping: 22,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div className="min-h-screen bg-[#070605] text-white overflow-x-hidden pb-20">
      {/* Ambient background glows */}
      <div
        className="hero-glow pointer-events-none fixed -top-32 left-1/4 w-[520px] h-[520px] rounded-full blur-[120px] opacity-35"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.28), transparent 70%)' }}
      />
      <div
        className="pointer-events-none fixed top-1/3 -right-32 w-[460px] h-[460px] rounded-full blur-[120px] opacity-25"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.3), transparent 70%)' }}
      />

      {/* Floating Pill Nav */}
      <header className="sticky top-3 z-30 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#141414]/80 backdrop-blur-xl border border-white/12 shadow-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981]">
              <Layers className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-tight">Grimm's Hub</span>
            <span className="hidden sm:inline-block font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#A39A92]">
              MCP + D1
            </span>
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs text-[#CFC7C0]">
            <a href="#architecture" className="hover:text-white transition-colors">
              Architecture
            </a>
            <a href="#ai-workflow" className="hover:text-white transition-colors">
              For AI Developers
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onGetStarted('login')}
              className="pressable px-4 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/12 text-xs font-semibold text-[#CFC7C0]"
            >
              Sign In
            </button>
            <button
              onClick={() => onGetStarted('register')}
              className="pressable cta-sheen inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#10B981] text-black text-xs font-bold"
            >
              Start Free
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 sm:mt-14 space-y-20">
        {/* Hero Section with Interactive 3D Stage */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/12 font-mono-tech text-[11px] text-[#10B981]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              ONE HUB FOR ANTIGRAVITY, CLAUDE CODE & CODEX
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.55, delay: 0.05 }}
              className="font-display text-6xl sm:text-7xl font-extrabold text-white"
            >
              NEVER LOSE PROJECT CONTEXT AGAIN.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.55, delay: 0.1 }}
              className="text-base text-[#CFC7C0] leading-relaxed max-w-xl"
            >
              Every AI coding session leaves scattered TODOs and forgotten decisions. Grimm's Hub
              connects all your coding agents and GitHub repos to one live, MCP-powered Bento
              dashboard on Cloudflare.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.55, delay: 0.15 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                onClick={() => onGetStarted('register')}
                className="pressable cta-sheen inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#10B981] text-black font-bold text-sm"
              >
                Create Isolated Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onGetStarted('login')}
                className="pressable inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold text-white"
              >
                Sign In to Hub
              </button>
            </motion.div>

            <div className="flex flex-wrap items-center gap-5 pt-2 font-mono-tech text-[11px] text-[#A39A92]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#10B981]" /> Per-User D1 Isolation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[#8B5CF6]" /> Streamable HTTP MCP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-[#FB7185]" /> GitHub Auto-Log
              </span>
            </div>
          </div>

          {/* 3D Interactive Perspective Stage */}
          <div
            ref={cardRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="lg:col-span-6 relative py-4"
            style={{ perspective: 1200 }}
          >
            <motion.div
              style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
              className="bento-card border-beam p-6 sm:p-7 space-y-5 shadow-2xl relative"
            >
              {/* Floating 3D Agent Pills (elevated in Z space) */}
              <div
                className="flex flex-wrap items-center justify-between gap-2"
                style={{ transform: 'translateZ(36px)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 font-mono-tech text-[10px] text-[#10B981]">
                    ● ANTIGRAVITY
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/40 font-mono-tech text-[10px] text-[#F59E0B]">
                    ● CLAUDE CODE
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/40 font-mono-tech text-[10px] text-[#8B5CF6]">
                    ● CODEX
                  </span>
                </div>
                <span className="font-mono-tech text-[10px] text-[#A39A92]">LIVE MCP SYNC</span>
              </div>

              {/* Center 3D Bento Telemetry Card */}
              <div
                className="bento-inner p-4 space-y-3 bg-black/50"
                style={{ transform: 'translateZ(24px)' }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono-tech text-[10px] text-[#A39A92]">ACTIVE WORKSPACE</div>
                    <div className="text-lg font-bold text-white">Maintenance OS</div>
                  </div>
                  <div className="font-display text-4xl font-extrabold text-[#10B981]">82%</div>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: '20%' }}
                    animate={{ width: '82%' }}
                    transition={{ type: 'spring', bounce: 0, duration: 1.1 }}
                    className="h-full rounded-full bg-gradient-to-r from-[#10B981] via-[#22D3EE] to-[#FF4D00]"
                  />
                </div>
              </div>

              {/* Floating Live Event Stream */}
              <div className="space-y-2" style={{ transform: 'translateZ(42px)' }}>
                {[
                  ['ANTIGRAVITY', 'SHIPPED', '#10B981', 'Rebuilt 4 Nova Glance widgets & merged'],
                  ['GITHUB', 'UPDATE', '#FB7185', 'Push to main: added D1 auth & OTP'],
                  ['CLAUDE CODE', 'DECISION', '#F59E0B', 'Scoped /mcp queries by user_id'],
                ].map(([src, type, color, msg]) => (
                  <div
                    key={msg}
                    className="bento-inner px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[#141414]/90"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                      />
                      <span className="text-xs text-[#CFC7C0] truncate">{msg}</span>
                    </div>
                    <span
                      className="font-mono-tech text-[9px] px-2 py-0.5 rounded-full shrink-0"
                      style={{ color, backgroundColor: `${color}1f` }}
                    >
                      {src} · {type}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Graphical Representation: Interactive Architecture Flow */}
        <section id="architecture" className="bento-card p-6 sm:p-9 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#22D3EE]">
                GRAPHICAL WORKFLOW
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                How Every Agent Stays in Sync
              </h2>
            </div>
            <span className="font-mono-tech text-xs text-[#A39A92]">
              Click a source node to inspect its live MCP/webhook payload
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Left: Interactive Source Nodes */}
            <div className="lg:col-span-4 space-y-2.5">
              {FLOW_SOURCES.map((src) => {
                const isSelected = activeSource.id === src.id;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setActiveSource(src)}
                    className={`pressable w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-white/10 border-white/30'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{
                          backgroundColor: src.color,
                          boxShadow: isSelected ? `0 0 12px ${src.color}` : 'none',
                        }}
                      />
                      <span className="text-sm font-semibold text-white">{src.label}</span>
                    </div>
                    <span className="font-mono-tech text-[10px] text-[#A39A92]">
                      {isSelected ? 'ACTIVE' : 'SELECT'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Center: Animated SVG Signal Bridge -> Edge + D1 */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center gap-4 py-2">
              <svg viewBox="0 0 260 110" className="w-full max-w-[260px] overflow-visible">
                <defs>
                  <linearGradient id="pulseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={activeSource.color} stopOpacity="0.15" />
                    <stop offset="50%" stopColor={activeSource.color} stopOpacity="1" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.2" />
                  </linearGradient>
                </defs>
                <path
                  d="M 10 55 C 80 55, 80 55, 130 55 C 180 55, 180 55, 250 55"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="2"
                />
                <motion.path
                  d="M 10 55 C 80 55, 80 55, 130 55 C 180 55, 180 55, 250 55"
                  fill="none"
                  stroke="url(#pulseGrad)"
                  strokeWidth="3"
                  strokeDasharray="24 140"
                  animate={{ strokeDashoffset: [164, 0] }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }}
                />
              </svg>

              <div className="bento-inner p-4 w-full text-center space-y-1.5 border-[#10B981]/30">
                <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#10B981]">
                  <Cpu className="w-4 h-4" /> CLOUDFLARE WORKER + D1
                </div>
                <p className="text-[11px] text-[#CFC7C0]">
                  Matches project by <code className="text-white">git_remote</code> &{' '}
                  <code className="text-white">path</code>, scopes to <code className="text-white">user_id</code>.
                </p>
              </div>
            </div>

            {/* Right: Live Payload & Output */}
            <div className="lg:col-span-4 bento-inner p-5 space-y-3 bg-black/40">
              <div className="flex items-center justify-between">
                <span
                  className="font-mono-tech text-[11px] font-semibold uppercase"
                  style={{ color: activeSource.color }}
                >
                  {activeSource.label}
                </span>
                <span className="font-mono-tech text-[10px] text-[#A39A92]">JSON-RPC / HTTP</span>
              </div>
              <pre className="font-mono-tech text-[11px] text-white bg-[#0B0807] p-3 rounded-xl border border-white/10 whitespace-pre-wrap">
                {activeSource.event}
              </pre>
              <p className="text-xs text-[#CFC7C0] leading-relaxed">{activeSource.desc}</p>
            </div>
          </div>
        </section>

        {/* How It Helps an AI-Driven Developer */}
        <section id="ai-workflow" className="space-y-6">
          <div>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#F59E0B]">
              BUILT FOR AI-DRIVEN DEVELOPERS
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Stop Being the Human Copy-Paste Layer
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Bot,
                color: '#10B981',
                title: '1-Click Cross-Agent Handoff',
                body: 'Hit "Copy Handoff Prompt" on any project to pack its repo path, notes, open tasks, and last 5 logs—switch from Antigravity to Claude Code or Codex in seconds.',
              },
              {
                icon: GitBranch,
                color: '#8B5CF6',
                title: 'Zero Duplicate Projects',
                body: 'Canonical matching by gitRemote + normalized folder path ensures Antigravity and Codex update the exact same project even across machines.',
              },
              {
                icon: Zap,
                color: '#FF4D00',
                title: 'Stale & Blocker Radar',
                body: 'The Weekly Review tab flags active projects untouched for 7+ days, surfaces blockers, and emails a digest straight to your Gmail.',
              },
              {
                icon: Terminal,
                color: '#F59E0B',
                title: '3-Prompt Onboarding',
                body: 'New users get copyable prompts to wire MCP, scan any local directory for repos, and import past AI conversations automatically.',
              },
              {
                icon: CheckCircle2,
                color: '#22D3EE',
                title: 'Due Dates & Action Queue',
                body: 'Overdue and due-today tasks bubble straight to the top of your Overview Action Queue, synced with one-tap Undo toasts.',
              },
              {
                icon: Globe,
                color: '#FB7185',
                title: 'Build in Public (/u/you)',
                body: 'Toggle any project to Public to publish a clean, read-only devlog page you can link from your blog or socials—keeping private tasks hidden.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  whileHover={{ y: -4 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
                  className="bento-card p-6 space-y-3"
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center border"
                    style={{
                      color: item.color,
                      backgroundColor: `${item.color}18`,
                      borderColor: `${item.color}40`,
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-[#CFC7C0] leading-relaxed">{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bento-card p-8 sm:p-10 text-center space-y-5 relative overflow-hidden">
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold text-white">
            READY TO UNIFY YOUR AI WORKSPACE?
          </h2>
          <p className="text-sm text-[#CFC7C0] max-w-lg mx-auto">
            Create an isolated account with Gmail OTP verification, connect your agents in 30
            seconds, and never lose track of a build again.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onGetStarted('register')}
              className="pressable cta-sheen inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#10B981] text-black font-bold text-sm"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onGetStarted('login')}
              className="pressable px-6 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-semibold text-white"
            >
              Sign In
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
