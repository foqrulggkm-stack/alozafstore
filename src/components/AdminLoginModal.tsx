import { Lock, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { fetchAdminStatus, loginAdmin, setupInitialAdmin } from '../services/storeApi';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, username: string) => void;
}

export function AdminLoginModal({
  isOpen,
  onClose,
  onAuthenticated,
}: AdminLoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setUsername('');
    setPassword('');
    setErrorMsg('');
    setCheckingStatus(true);

    fetchAdminStatus(null)
      .then((status) => {
        setIsConfigured(status.isConfigured);
      })
      .catch(() => {
        setIsConfigured(true);
      })
      .finally(() => setCheckingStatus(false));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const result = isConfigured
        ? await loginAdmin(username.trim(), password)
        : await setupInitialAdmin(username.trim(), password);
      onAuthenticated(result.token, result.username);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm border border-white/12 rounded-2xl p-6 sm:p-7 shadow-2xl text-zinc-100"
        style={{ backgroundColor: 'var(--store-card)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 id="admin-login-title" className="font-display text-lg font-bold text-white">
                {isConfigured ? 'Admin Login' : 'Initial Admin Setup'}
              </h2>
              <p className="text-xs text-zinc-400">
                {isConfigured
                  ? 'Enter your username and password'
                  : 'Create your admin username and password'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close login"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-300 leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-semibold text-zinc-300 mb-1.5"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-black/40 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-zinc-300 mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete={isConfigured ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-black/40 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || checkingStatus}
            style={{ backgroundColor: 'var(--accent-primary)' }}
            className="w-full h-11 inline-flex items-center justify-center px-4 rounded-lg text-white text-sm font-semibold hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
          >
            {submitting
              ? 'Verifying...'
              : isConfigured
                ? 'Sign In'
                : 'Save Credentials & Enter'}
          </button>
        </form>
      </div>
    </div>
  );
}
