import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import { getSupabaseClient, useI18n } from '@smarthr/shared';

type ConfirmStatus = 'verifying' | 'verified' | 'error' | 'no-token';
type EmailOtpType = 'signup' | 'invite' | 'magiclink' | 'recovery' | 'email_change' | 'email';

const VALID_OTP_TYPES: ReadonlySet<string> = new Set([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

export const EmailConfirmedPage: React.FC = () => {
  const { t } = useI18n();
  const [status, setStatus] = useState<ConfirmStatus>('verifying');
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [errorDetail, setErrorDetail] = useState('');
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    // Synchronously capture callback params before Supabase URL detection modifies window.location
    const rawHash = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(rawHash);
    const searchParams = new URLSearchParams(window.location.search);

    const urlError = hashParams.get('error') || searchParams.get('error');
    const urlErrorCode = hashParams.get('error_code') || searchParams.get('error_code');
    const urlErrorDesc = hashParams.get('error_description') || searchParams.get('error_description');

    const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash');
    const code = searchParams.get('code') || hashParams.get('code');
    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');
    const callbackType = (
      hashParams.get('type') ||
      searchParams.get('type') ||
      ''
    ).toLowerCase();

    let cancelled = false;

    const scrubAndFinishVerified = async (
      supabase: ReturnType<typeof getSupabaseClient>,
      email?: string | null
    ) => {
      if (cancelled) return;
      if (email) {
        setConfirmedEmail(email);
      }
      setStatus('verified');
      window.history.replaceState(null, '', window.location.pathname);
      if (supabase) {
        try {
          await supabase.auth.signOut({ scope: 'local' });
        } catch {
          // Non-fatal cleanup of public web portal session
        }
      }
    };

    const runVerification = async () => {
      if (urlError || urlErrorCode) {
        const readableDesc = urlErrorDesc
          ? decodeURIComponent(urlErrorDesc.replace(/\+/g, ' '))
          : urlErrorCode || urlError || '';
        setErrorDetail(readableDesc);
        setStatus('error');
        window.history.replaceState(null, '', window.location.pathname);
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        if (accessToken || ['signup', 'email', 'email_change'].includes(callbackType)) {
          await scrubAndFinishVerified(null);
        } else {
          setStatus('no-token');
        }
        return;
      }

      // Check if Supabase auto-detection already established a session from URL params/hash
      const { data: initialData } = await supabase.auth.getSession();
      if (initialData.session) {
        await scrubAndFinishVerified(supabase, initialData.session.user?.email);
        return;
      }

      if (tokenHash && VALID_OTP_TYPES.has(callbackType)) {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: callbackType as EmailOtpType,
        });
        if (error) {
          setErrorDetail(error.message);
          setStatus('error');
          return;
        }
        await scrubAndFinishVerified(supabase, data.user?.email ?? data.session?.user?.email);
        return;
      }

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // Guard against a race where detectSessionInUrl exchanged the single-use PKCE code first
          const { data: retrySession } = await supabase.auth.getSession();
          if (retrySession.session) {
            await scrubAndFinishVerified(supabase, retrySession.session.user?.email);
            return;
          }
          setErrorDetail(error.message);
          setStatus('error');
          return;
        }
        await scrubAndFinishVerified(supabase, data.user?.email ?? data.session?.user?.email);
        return;
      }

      if (accessToken || ['signup', 'email', 'email_change'].includes(callbackType)) {
        // Wait briefly in case Supabase's URL listener finishes firing SIGNED_IN so we can show email
        let resolvedEmail: string | undefined;
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user?.email) {
            resolvedEmail = session.user.email;
          }
        });

        await new Promise((resolve) => setTimeout(resolve, 250));
        const { data: postCheck } = await supabase.auth.getSession();
        subscription.unsubscribe();

        await scrubAndFinishVerified(
          supabase,
          resolvedEmail ?? postCheck.session?.user?.email
        );
        return;
      }

      setStatus('no-token');
    };

    runVerification().catch((err) => {
      if (cancelled) return;
      setErrorDetail(err instanceof Error ? err.message : '');
      setStatus('error');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="max-w-lg mx-auto px-4 py-16">
      <div className="hr-card p-6 sm:p-8 space-y-6 text-start">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor:
                status === 'verified'
                  ? 'var(--status-success-bg)'
                  : status === 'error'
                    ? 'var(--status-danger-bg)'
                    : 'var(--brand-primary-soft)',
              color:
                status === 'verified'
                  ? 'var(--status-success-text)'
                  : status === 'error'
                    ? 'var(--status-danger-text)'
                    : 'var(--brand-primary)',
            }}
          >
            {status === 'verifying' ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : status === 'verified' ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : status === 'error' ? (
              <AlertCircle className="w-6 h-6" />
            ) : (
              <MailCheck className="w-5 h-5" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              {status === 'verifying'
                ? t.auth.emailConfirmingTitle
                : status === 'verified'
                  ? t.auth.emailConfirmedTitle
                  : status === 'error'
                    ? t.auth.emailConfirmErrorTitle
                    : t.auth.welcomeTitle}
            </h1>
            {status === 'verified' && confirmedEmail && (
              <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {confirmedEmail}
              </p>
            )}
          </div>
        </div>

        {status === 'verifying' && (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {t.auth.emailConfirmingDesc}
          </p>
        )}

        {status === 'verified' && (
          <div className="space-y-4">
            <div
              className="p-4 rounded-xl border text-sm leading-relaxed space-y-2"
              style={{
                backgroundColor: 'var(--status-success-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--status-success-text)',
              }}
            >
              <p className="font-semibold">{t.auth.emailConfirmedDesc}</p>
              <p style={{ color: 'var(--text-primary)' }}>{t.auth.emailConfirmedNextStep}</p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/" className="hr-btn-primary px-5 py-2.5 text-sm inline-flex items-center">
                {t.web.navHome}
              </Link>
              <Link to="/jobs" className="hr-btn-secondary px-5 py-2.5 text-sm inline-flex items-center">
                {t.web.navJobs}
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div
              className="p-4 rounded-xl border text-sm leading-relaxed space-y-1.5"
              style={{
                backgroundColor: 'var(--status-danger-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--status-danger-text)',
              }}
            >
              <p>{t.auth.emailConfirmErrorDesc}</p>
              {errorDetail && (
                <p className="text-xs opacity-90 font-mono break-words">{errorDetail}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/" className="hr-btn-primary px-5 py-2.5 text-sm inline-flex items-center">
                {t.web.navHome}
              </Link>
            </div>
          </div>
        )}

        {status === 'no-token' && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t.auth.emailConfirmNoTokenDesc}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/" className="hr-btn-primary px-5 py-2.5 text-sm inline-flex items-center">
                {t.web.navHome}
              </Link>
              <Link to="/jobs" className="hr-btn-secondary px-5 py-2.5 text-sm inline-flex items-center">
                {t.web.navJobs}
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
