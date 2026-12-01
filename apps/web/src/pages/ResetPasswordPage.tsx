import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { getSupabaseClient, useI18n } from '@smarthr/shared';

export const ResetPasswordPage: React.FC = () => {
  const { t } = useI18n();
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setHasSession(true);
      }
      setReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setHasSession(true);
        setReady(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setErrorMsg(t.auth.passwordsMismatch);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <div className="hr-card p-6 sm:p-8 space-y-5 text-start">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.auth.resetPasswordTitle}
          </h1>
        </div>

        {!ready ? (
          <div className="py-8 text-center">
            <Loader2 className="w-6 h-6 animate-spin mx-auto" style={{ color: 'var(--brand-primary)' }} />
          </div>
        ) : done ? (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2
              className="w-10 h-10 mx-auto"
              style={{ color: 'var(--status-success-text)' }}
            />
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t.auth.passwordUpdated}
            </p>
            <Link to="/" className="hr-btn-primary inline-flex px-5 py-2.5 text-sm">
              {t.web.navHome}
            </Link>
          </div>
        ) : !hasSession ? (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: 'var(--status-warning-text)' }}>
              {t.auth.invalidResetLink}
            </p>
            <Link to="/" className="hr-btn-secondary inline-flex px-4 py-2 text-xs">
              {t.web.navHome}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {t.auth.newPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="hr-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {t.auth.confirmPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="hr-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            {errorMsg && (
              <div
                className="px-3.5 py-2.5 rounded-xl text-xs font-medium"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger-text)',
                }}
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="hr-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? t.auth.updatingPassword : t.auth.updatePassword}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
