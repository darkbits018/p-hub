import { useState } from 'react';
import { Layers, Lock, User } from 'lucide-react';
import { toast } from 'sonner';
import type { AuthUser } from '../types';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      toast.success(mode === 'login' ? `Welcome back, @${data.user.username}` : `Account @${data.user.username} created`);
      onAuthenticated(data.user);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070605] text-white flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div
        className="hero-glow pointer-events-none absolute w-[480px] h-[480px] rounded-full blur-3xl opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(139,92,246,0.12) 55%, transparent 100%)',
        }}
      />

      <div className="relative w-full max-w-md bento-card p-7 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#10B981]">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Grimm's Hub</h1>
            <p className="font-mono-tech text-[11px] text-[#A39A92]">
              ISOLATED WORKSPACES · MCP SYNC
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError('');
              }}
              className={`pressable flex-1 py-2 rounded-full text-xs font-semibold transition-colors ${
                mode === m ? 'bg-white text-black' : 'text-[#CFC7C0] hover:text-white'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#A39A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. abhay"
                className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#A39A92] outline-none focus:border-white/35"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#A39A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#A39A92] outline-none focus:border-white/35"
              />
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="pressable cta-sheen w-full py-3 rounded-full bg-[#10B981] text-black font-bold text-sm disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="text-[11px] text-[#A39A92] leading-relaxed">
          Each user gets an isolated project/task/log workspace and a personal MCP API token for
          Antigravity, Claude Code, and Codex.
        </p>
      </div>
    </div>
  );
}
