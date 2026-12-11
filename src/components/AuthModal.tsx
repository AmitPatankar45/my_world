import { useState } from 'react';
import { Lock, LogOut, ShieldCheck, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  userEmail?: string;
  onClose: () => void;
  requireAuth?: boolean;
}

export function AuthModal({
  isOpen,
  userEmail,
  onClose,
  requireAuth = false,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        onClose();
      } else {
        const { error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        setMessage('Sanctuary account created. Check your inbox if email confirmation is enabled.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/90 px-6 backdrop-blur-xl">
      <div className="animate-fade-up glass-surface relative w-full max-w-md rounded-3xl p-8 sm:p-10 space-y-6">
        {!requireAuth && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-6 top-6 text-sand/70 hover:text-parchment"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amberGlow/40 bg-amberGlow/10">
            <Lock className="h-5 w-5 text-amberGlow" />
          </div>
          <h2 className="font-serif text-3xl font-light text-parchment">Private Sanctuary</h2>
          <p className="text-xs font-light leading-relaxed text-sand/80">
            Your travel memories are private by default and visible only to you unless you
            intentionally share a link.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="space-y-4 rounded-2xl border border-parchment/10 bg-obsidian/60 p-5 text-sm font-light text-sand/90">
            <div className="flex items-center gap-2 text-amberGlow text-xs uppercase tracking-[0.2em]">
              <ShieldCheck className="h-4 w-4" />
              Local Device Sanctuary Active
            </div>
            <p className="leading-relaxed">
              All trips, uploaded photos, and videos are stored persistently in this browser&apos;s
              local vault. Add your Supabase keys in <code className="text-parchment">.env</code>{' '}
              anytime to enable private cloud sync and account login across devices.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full border border-amberGlow/50 bg-amberGlow/15 py-3 text-xs uppercase tracking-[0.2em] text-parchment hover:bg-amberGlow/25"
            >
              Continue to My World
            </button>
          </div>
        ) : userEmail ? (
          <div className="space-y-5 text-center">
            <div className="rounded-2xl border border-amberGlow/25 bg-obsidian/60 px-4 py-4">
              <p className="text-[10px] uppercase tracking-[0.22em] text-amberGlow">
                Signed In As
              </p>
              <p className="mt-1 text-sm text-parchment">{userEmail}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-parchment/20 py-3 text-xs uppercase tracking-[0.2em] text-sand hover:border-amberGlow/50 hover:text-parchment"
            >
              <LogOut className="h-4 w-4" />
              Lock & Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-xl border border-amberGlow/40 bg-amberGlow/10 px-4 py-2.5 text-xs text-goldSoft">
                {message}
              </p>
            )}

            <div>
              <label className="block text-[11px] uppercase tracking-[0.18em] text-sand/80 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.18em] text-sand/80 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full border border-amberGlow/60 bg-amberGlow/20 py-3.5 text-xs uppercase tracking-[0.22em] text-parchment hover:bg-amberGlow/30 disabled:opacity-50"
            >
              {loading
                ? 'Unlocking…'
                : mode === 'signin'
                ? 'Enter Private Sanctuary'
                : 'Create Sanctuary Account'}
            </button>

            <button
              type="button"
              onClick={() => setMode((m) => (m === 'signin' ? 'signup' : 'signin'))}
              className="w-full pt-1 text-center text-xs font-light text-sand/75 hover:text-amberGlow"
            >
              {mode === 'signin'
                ? 'First time here? Create your private account'
                : 'Already have a sanctuary? Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
