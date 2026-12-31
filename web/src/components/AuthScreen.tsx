import { useEffect, useState } from 'react';
import { KeyRound, Layers, Lock, Mail, User } from 'lucide-react';
import { toast } from 'sonner';
import type { AuthUser } from '../types';

interface AuthScreenProps {
  initialMode?: 'login' | 'register';
  onBack?: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthScreen({ initialMode = 'login', onBack, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const requestOtp = async () => {
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid Gmail/email address first.');
      return;
    }
    setSendingOtp(true);
    try {
      const purpose = mode === 'reset' ? 'reset' : 'register';
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), purpose }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Failed to send OTP.');
        return;
      }
      toast.success(data.message || `OTP sent to ${email.trim()}`);
      setCooldown(30);
    } catch {
      setError('Network error while sending OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let endpoint = '/api/auth/login';
      let payload: Record<string, string> = { username, password };

      if (mode === 'register') {
        endpoint = '/api/auth/register';
        payload = { username, email, otp, password };
      } else if (mode === 'reset') {
        endpoint = '/api/auth/reset-password';
        payload = { email, otp, newPassword: password };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      if (mode === 'login') toast.success(`Welcome back, @${data.user.username}`);
      else if (mode === 'register') toast.success(`Account @${data.user.username} verified & created`);
      else toast.success('Password reset & signed in');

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
        <div className="flex items-center justify-between gap-3">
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
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="pressable font-mono-tech text-[11px] px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 text-[#CFC7C0]"
            >
              ← Back
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10">
          {(
            [
              ['login', 'Sign In'],
              ['register', 'Create Account'],
              ['reset', 'Reset'],
            ] as const
          ).map(([m, label]) => (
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
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                {mode === 'login' ? 'Username or Gmail' : 'Username'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#A39A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  required
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={mode === 'login' ? 'abhay or you@gmail.com' : 'e.g. abhay'}
                  className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#A39A92] outline-none focus:border-white/35"
                />
              </div>
            </div>
          )}

          {mode !== 'login' && (
            <>
              <div className="space-y-1.5">
                <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                  Gmail / Email
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-[#A39A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-[#A39A92] outline-none focus:border-white/35"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={sendingOtp || cooldown > 0}
                    onClick={requestOtp}
                    className="pressable shrink-0 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 font-mono-tech text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {sendingOtp ? 'Sending...' : cooldown > 0 ? `${cooldown}s` : 'Send OTP'}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                  6-Digit OTP Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#A39A92] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 font-mono-tech text-sm tracking-widest text-white placeholder:text-[#A39A92] outline-none focus:border-white/35"
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-mono-tech text-[11px] uppercase text-[#A39A92]">
                {mode === 'reset' ? 'New Password' : 'Password'}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setError('');
                  }}
                  className="font-mono-tech text-[11px] text-[#10B981] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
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
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Verify & Create Account'
              : 'Reset Password'}
          </button>
        </form>

        <p className="text-[11px] text-[#A39A92] leading-relaxed">
          Each user gets an isolated workspace, Gmail OTP recovery, and a personal MCP API token.
        </p>
      </div>
    </div>
  );
}
