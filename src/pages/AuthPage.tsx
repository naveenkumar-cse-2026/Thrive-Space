import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { ThriveLogo } from '../components/ThriveLogo';
import { useAuth } from '../contexts/AuthContext';

type AuthMode = 'login' | 'signup' | 'forgot' | 'new-password';

/**
 * Page 2 – Login and Signup
 * Glassmorphism card on pastel lavender-to-mint watercolor backdrop.
 */
export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    user,
    isConfigured,
    isPasswordRecovery,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    updatePassword,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('thrive_remember_email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isPasswordRecovery || searchParams.get('reset') === 'true') {
      setMode('new-password');
    }
  }, [isPasswordRecovery, searchParams]);

  useEffect(() => {
    if (user && mode !== 'new-password' && !isPasswordRecovery) {
      navigate('/home', { replace: true });
    }
  }, [user, mode, isPasswordRecovery, navigate]);

  const resetMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const validateEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const nameError =
    mode === 'signup' && touched.fullName && fullName.trim().length < 2
      ? 'Full name must be at least 2 characters.'
      : null;
  const emailError =
    mode !== 'new-password' && touched.email && !validateEmail(email)
      ? 'Please enter a valid email address.'
      : null;
  const passwordError =
    (mode === 'login' || mode === 'signup' || mode === 'new-password') &&
    touched.password &&
    password.length < 6
      ? 'Password must be at least 6 characters.'
      : null;
  const confirmError =
    (mode === 'signup' || mode === 'new-password') &&
    touched.confirmPassword &&
    confirmPassword !== password
      ? 'Passwords do not match.'
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (mode === 'new-password') {
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const { error } = await updatePassword(password);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else {
        setSuccessMsg('Your password has been updated! Redirecting to your space...');
        setTimeout(() => navigate('/home', { replace: true }), 1200);
      }
      return;
    }

    if (!validateEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      const { error } = await sendPasswordReset(email);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else {
        setSuccessMsg('Password reset instructions have been sent to your email.');
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const { error } = await signUpWithEmail(fullName, email, password);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else {
        setSuccessMsg('Account created! Entering your space...');
        navigate('/home', { replace: true });
      }
      return;
    }

    // Login
    setSubmitting(true);
    const { error } = await signInWithEmail(email, password, rememberMe);
    setSubmitting(false);
    if (error) {
      setErrorMsg(error);
    } else {
      navigate('/home', { replace: true });
    }
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleLoading(false);
      setErrorMsg(error);
    }
  };

  return (
    <div className="thrive-auth-bg relative min-h-dvh w-full flex flex-col items-center justify-center px-4 py-8 overflow-hidden">
      {/* Subtle botanical & sparkle accents */}
      <div className="pointer-events-none absolute top-10 left-8 text-purple-300/60">
        <Sparkles className="h-5 w-5" />
      </div>
      <div className="pointer-events-none absolute bottom-16 right-10 text-emerald-300/60">
        <Sparkles className="h-6 w-6" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md flex flex-col items-center"
      >
        <ThriveLogo size={96} className="drop-shadow-lg" />

        <div className="mt-4 text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#252734]">
            {mode === 'login' && 'Welcome Back'}
            {mode === 'signup' && 'Create Account'}
            {mode === 'forgot' && 'Reset Password'}
            {mode === 'new-password' && 'Set New Password'}
          </h1>
          <p className="mt-1 text-sm text-[#6E7185]">
            {mode === 'login' && 'Sign in to continue your journey'}
            {mode === 'signup' && 'Begin your peaceful wellness journey'}
            {mode === 'forgot' && 'We will send a recovery link to your inbox'}
            {mode === 'new-password' && 'Choose a new password for your account'}
          </p>
        </div>

        {!isConfigured && (
          <div className="mt-4 w-full rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">Supabase Setup Required</p>
              <p className="mt-0.5 text-amber-800">
                Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to your <code className="font-mono">.env</code>{' '}
                file to enable live authentication and database persistence.
              </p>
            </div>
          </div>
        )}

        {/* Glassmorphism Auth Card */}
        <div className="glass-auth-card mt-6 w-full rounded-3xl p-6 sm:p-7">
          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode('login');
              }}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#7B69B5] hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Log In
            </button>
          )}

          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-4 flex items-start gap-2 rounded-2xl bg-rose-50/95 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </motion.div>
            )}
            {successMsg && (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-4 flex items-start gap-2 rounded-2xl bg-emerald-50/95 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#474A5E] mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9396AA]" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                    placeholder="Your name"
                    autoComplete="name"
                    required
                    className="w-full rounded-2xl bg-white/85 border border-white/90 pl-10 pr-4 py-3 text-sm text-[#252734] placeholder:text-[#A3A6B8] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/60 transition"
                  />
                </div>
                {nameError && <p className="mt-1 text-[11px] text-rose-600">{nameError}</p>}
              </div>
            )}

            {mode !== 'new-password' && (
              <div>
                <label className="block text-xs font-semibold text-[#474A5E] mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9396AA]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className="w-full rounded-2xl bg-white/85 border border-white/90 pl-10 pr-4 py-3 text-sm text-[#252734] placeholder:text-[#A3A6B8] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/60 transition"
                  />
                </div>
                {emailError && <p className="mt-1 text-[11px] text-rose-600">{emailError}</p>}
              </div>
            )}

            {(mode === 'login' || mode === 'signup' || mode === 'new-password') && (
              <div>
                <label className="block text-xs font-semibold text-[#474A5E] mb-1.5">
                  {mode === 'new-password' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9396AA]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                    placeholder="••••••••"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    className="w-full rounded-2xl bg-white/85 border border-white/90 pl-10 pr-11 py-3 text-sm text-[#252734] placeholder:text-[#A3A6B8] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/60 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9396AA] hover:text-[#5B5E73] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {passwordError && <p className="mt-1 text-[11px] text-rose-600">{passwordError}</p>}
              </div>
            )}

            {(mode === 'signup' || mode === 'new-password') && (
              <div>
                <label className="block text-xs font-semibold text-[#474A5E] mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9396AA]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, confirmPassword: true }))}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    required
                    className="w-full rounded-2xl bg-white/85 border border-white/90 pl-10 pr-4 py-3 text-sm text-[#252734] placeholder:text-[#A3A6B8] focus:outline-none focus:ring-2 focus:ring-[#B59CE2]/60 transition"
                  />
                </div>
                {confirmError && <p className="mt-1 text-[11px] text-rose-600">{confirmError}</p>}
              </div>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rememberMe}
                    onClick={() => setRememberMe((v) => !v)}
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors cursor-pointer ${
                      rememberMe ? 'bg-[#A491DF]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                        rememberMe ? 'translate-x-4.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  <span className="text-xs text-[#5E6175]">Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setMode('forgot');
                  }}
                  className="text-xs font-medium text-[#7B69B5] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-thrive-gradient w-full rounded-full py-3.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' && 'Log In'}
              {mode === 'signup' && 'Create Account'}
              {mode === 'forgot' && 'Send Reset Link'}
              {mode === 'new-password' && 'Update Password'}
            </button>
          </form>

          {(mode === 'login' || mode === 'signup') && (
            <>
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-300/60" />
                <span className="text-xs text-[#7D8093]">or</span>
                <div className="h-px flex-1 bg-slate-300/60" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full rounded-full bg-white/95 hover:bg-white border border-white py-3 text-sm font-semibold text-[#252734] shadow-sm flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-60"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#7B69B5]" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                Continue with Google
              </button>
            </>
          )}
        </div>

        {(mode === 'login' || mode === 'signup') && (
          <p className="mt-6 text-xs text-[#6E7185]">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                resetMessages();
                setMode(mode === 'login' ? 'signup' : 'login');
              }}
              className="font-semibold text-[#7B69B5] hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </p>
        )}
      </motion.div>
    </div>
  );
};
