import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser or preview iframe. Try Email/Password or tap Continue as Guest.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before finishing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup is already open.';
    case 'auth/unauthorized-domain':
      return 'This preview domain is not allowlisted in Firebase Auth yet. Add it under Authentication → Settings → Authorized domains, or tap Continue as Guest.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Double-check your credentials or create an account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in your Firebase project yet. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Auth. Check your connection and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment before trying again.';
    default:
      return (err as { message?: string })?.message || 'Unable to sign in right now. Please try again.';
  }
}

function GoogleGlyph() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.9z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.5-1.8.9-3.3.9-2.5 0-4.7-1.7-5.4-4l-3.2 2.5c1.5 3.1 4.8 5.3 8.6 5.3z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 2.9-4.1 2.9-7.8z"
      />
    </svg>
  );
}

interface AuthModalProps {
  open: boolean;
  onContinueAsGuest: () => void;
  onClose?: () => void;
  onAuthSuccess?: (displayName: string) => void;
}

export function AuthModal({
  open,
  onContinueAsGuest,
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyProvider, setBusyProvider] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusyProvider(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onClose) onClose();
        else onContinueAsGuest();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose, onContinueAsGuest]);

  const handleGoogleSignIn = async () => {
    if (busyProvider) return;
    setError(null);
    setBusyProvider('google');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      onAuthSuccess?.(cred.user.displayName || cred.user.email?.split('@')[0] || 'Explorer');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyProvider) return;

    const cleanEmail = email.trim();
    const cleanName = name.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    if (tab === 'signup') {
      if (cleanName.length < 2) {
        setError('Please enter your display name (at least 2 characters).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
    }

    setError(null);
    setBusyProvider('email');
    try {
      if (tab === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await cred.user.reload();
        onAuthSuccess?.(cleanName);
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        onAuthSuccess?.(
          cred.user.displayName || cleanEmail.split('@')[0] || 'Explorer',
        );
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to AETHER"
        >
          {/* Deep cosmic backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => (onClose ? onClose() : onContinueAsGuest())}
            className="fixed inset-0 bg-[#050507]/85 backdrop-blur-2xl"
            aria-hidden="true"
          />

          {/* Ambient glowing mesh behind card */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.22)_0%,rgba(245,158,11,0.1)_42%,transparent_72%)] blur-3xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="aether-glass-strong relative z-10 w-full max-w-[420px] overflow-hidden rounded-[30px] border border-white/[0.15] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.96)]"
          >
            {/* Subtle top luminous gradient wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-emerald-500/[0.14] via-amber-400/[0.04] to-transparent"
            />

            {/* Close Button */}
            <button
              type="button"
              onClick={() => (onClose ? onClose() : onContinueAsGuest())}
              aria-label="Close sign in"
              className="absolute right-4 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.1] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="relative z-10 p-6 sm:p-7">
              {/* Orbiting Brand Mark */}
              <div className="flex flex-col items-center text-center">
                <span
                  aria-hidden="true"
                  className="relative flex h-12 w-12 items-center justify-center"
                >
                  <span
                    className="animate-orbit-slow absolute inset-0 rounded-full"
                    style={{
                      background:
                        'conic-gradient(from 0deg, #10B981, #F59E0B, rgba(255,255,255,0.15), #10B981)',
                    }}
                  />
                  <span className="relative h-9 w-9 rounded-full bg-[#09090B]" />
                  <span className="absolute h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.9)]" />
                </span>

                <p className="mt-3 font-display text-sm font-semibold tracking-[0.26em] text-white">
                  AETHER
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-white [text-wrap:balance]">
                  {tab === 'login' ? 'Step into your orbit' : 'Create your frequency'}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400 max-w-[300px]">
                  Sync posts, Sparks, Warp Chats, Pods, and Dhaka hangout plans in real time across devices.
                </p>
              </div>

              {/* Segmented Mode Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mt-5 grid grid-cols-2 gap-1 rounded-2xl border border-white/[0.08] bg-black/45 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  onClick={() => {
                    setTab('login');
                    setError(null);
                  }}
                  className={`h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    tab === 'login'
                      ? 'bg-white text-[#09090B] shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signup'}
                  onClick={() => {
                    setTab('signup');
                    setError(null);
                  }}
                  className={`h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    tab === 'signup'
                      ? 'bg-white text-[#09090B] shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busyProvider !== null}
                className="mt-4 flex h-11 w-full items-center justify-center gap-2.5 rounded-2xl border border-white/[0.14] bg-white/[0.07] px-4 text-xs font-semibold text-white hover:bg-white/[0.13] hover:border-white/[0.24] disabled:opacity-55 transition-all cursor-pointer"
              >
                {busyProvider === 'google' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-300" aria-hidden="true" />
                ) : (
                  <GoogleGlyph />
                )}
                <span>
                  {busyProvider === 'google'
                    ? 'Connecting with Google...'
                    : 'Continue with Google'}
                </span>
              </button>

              {/* Divider */}
              <div className="my-4 flex items-center gap-3 text-[10.5px] text-zinc-500">
                <span className="h-px flex-1 bg-white/[0.08]" />
                <span className="font-mono uppercase tracking-[0.14em]">or email</span>
                <span className="h-px flex-1 bg-white/[0.08]" />
              </div>

              {/* Email / Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {tab === 'signup' && (
                  <div className="relative">
                    <UserIcon
                      className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <label htmlFor="auth-name" className="sr-only">
                      Display name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      maxLength={48}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name or handle"
                      className="h-10 w-full rounded-xl border border-white/[0.09] bg-black/45 pl-10 pr-3.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                  </div>
                )}

                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                    aria-hidden="true"
                  />
                  <label htmlFor="auth-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-xl border border-white/[0.09] bg-black/45 pl-10 pr-3.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                    aria-hidden="true"
                  />
                  <label htmlFor="auth-password" className="sr-only">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'signup' ? 'Create password (min 6 chars)' : 'Password'}
                    className="h-10 w-full rounded-xl border border-white/[0.09] bg-black/45 pl-10 pr-10 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-[11px] leading-relaxed text-rose-200"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busyProvider !== null}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 disabled:opacity-55 transition-colors cursor-pointer"
                >
                  {busyProvider === 'email' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <>
                      <span>{tab === 'login' ? 'Sign In' : 'Create Account'}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              {/* Guest Preview Option */}
              <div className="mt-4 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] px-4 text-xs font-medium text-zinc-200 hover:border-amber-400/35 hover:bg-amber-400/[0.08] hover:text-amber-100 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Continue as Guest (Demo Mode)</span>
                </button>
                <p className="mt-2 text-center text-[10.5px] text-zinc-500">
                  Ideal for instant preview — sign in anytime to save permanently.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
