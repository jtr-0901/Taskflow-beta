import React, { useState } from 'react';
import {
  CheckSquare,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { isSupabaseConfigured } from '../../services/supabase';
import { validateEmail, validatePassword } from '../../utils/taskLogic';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthScreen() {
  const {
    login,
    register,
    sendPasswordReset,
    changePassword,
    isPasswordRecovery,
    clearPasswordRecovery,
    enterPreviewMode,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handlePasswordRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const passErr = validatePassword(password);
    if (passErr) {
      setErrorMessage(passErr);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(password);
      toast.success('Password updated successfully.');
      clearPasswordRecovery();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (mode === 'register' && !name.trim()) {
      setErrorMessage('Full name is required.');
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMessage(emailErr);
      return;
    }

    if (mode !== 'forgot') {
      if (mode === 'register') {
        const passErr = validatePassword(password);
        if (passErr) {
          setErrorMessage(passErr);
          return;
        }
      } else if (!password) {
        setErrorMessage('Password is required.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        toast.success('Welcome back to TaskFlow.');
      } else if (mode === 'register') {
        const { needsEmailVerification } = await register(name, email, password);
        if (needsEmailVerification) {
          setInfoMessage(
            'Account created! Please check your email inbox and click the verification link before signing in.'
          );
          setMode('login');
          setPassword('');
        } else {
          toast.success('Account created. Welcome to TaskFlow!');
        }
      } else {
        await sendPasswordReset(email);
        setInfoMessage(
          'If an account exists for that email address, a password reset link has been sent.'
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isPasswordRecovery) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <CheckSquare className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight font-display text-slate-900 dark:text-white">
              TaskFlow
            </span>
          </div>

          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white mb-1">
            Set a new password
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Choose a strong password with at least 8 characters, including a letter and a number.
          </p>

          <form onSubmit={handlePasswordRecoverySubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="recovery-password">New password</Label>
              <div className="relative">
                <Input
                  id="recovery-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="recovery-confirm">Confirm password</Label>
              <Input
                id="recovery-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300"
              >
                {errorMessage}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left Brand & Value Column */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-12 text-slate-100 border-r border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <CheckSquare className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight font-display">TaskFlow</span>
        </div>

        <div className="max-w-lg space-y-6">
          <h1 className="text-4xl font-semibold tracking-tight leading-tight text-white [text-wrap:balance]">
            Structured clarity for every deadline, sprint, and daily priority.
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Organize tasks by category and priority, inspect upcoming deadlines on monthly and weekly calendars, and track real completion analytics backed by Supabase PostgreSQL.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
            <div>
              <p className="text-sm font-semibold text-white">Row-Level Security</p>
              <p className="text-xs text-slate-400 mt-1">
                Every task, category, and notification is isolated to your authenticated user ID.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Cross-Device Sync</p>
              <p className="text-xs text-slate-400 mt-1">
                Sessions, preferences, and analytics persist cleanly across browsers and devices.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          TaskFlow Workspace · Powered by Supabase Auth &amp; PostgreSQL
        </p>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <CheckSquare className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight font-display text-slate-900 dark:text-white">
              TaskFlow
            </span>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="font-medium">
                    Supabase keys not configured in <code className="font-mono-nums text-xs">.env</code>
                  </p>
                  <p className="text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed">
                    Add <code className="font-mono-nums">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono-nums">VITE_SUPABASE_ANON_KEY</code> to connect live authentication and PostgreSQL persistence, or launch the Interactive Preview below.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => enterPreviewMode()}
                    className="mt-1"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Launch Interactive Preview
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                {mode === 'login' && 'Sign in to TaskFlow'}
                {mode === 'register' && 'Create your account'}
                {mode === 'forgot' && 'Reset your password'}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {mode === 'login' && 'Enter your credentials to access your workspace.'}
                {mode === 'register' && 'Start organizing tasks with your personal Supabase workspace.'}
                {mode === 'forgot' && 'Enter your email and we will send a password reset link.'}
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            {mode !== 'forgot' && (
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 mb-6 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`rounded-md py-2 text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`rounded-md py-2 text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-name">Full name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Elena Vance"
                      autoComplete="name"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auth-password">Password</Label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'register'
                          ? 'Min. 8 chars, letter + number'
                          : 'Enter your password'
                      }
                      autoComplete={
                        mode === 'register' ? 'new-password' : 'current-password'
                      }
                      className="pl-9 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                >
                  {errorMessage}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  {infoMessage}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'login' && 'Sign In'}
                {mode === 'register' && 'Create Account'}
                {mode === 'forgot' && 'Send Reset Link'}
              </Button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full text-center text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white pt-1 cursor-pointer"
                >
                  Back to Sign In
                </button>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
