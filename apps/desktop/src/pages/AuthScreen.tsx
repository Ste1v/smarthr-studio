import React, { useState } from 'react';
import { ArrowLeft, Building2, KeyRound, Loader2, Sparkles, User } from 'lucide-react';
import {
  BrandLogo,
  getLegalLabels,
  isSupabaseConfigured,
  LanguageSwitcher,
  LegalModal,
  ThemeSwitcher,
  useI18n,
  type AccountRole,
  type LegalDocType,
} from '@smarthr/shared';
import { useWorkspace } from '../context/WorkspaceContext';

interface AuthScreenProps {
  onBackToWebsite?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onBackToWebsite }) => {
  const { t, lang } = useI18n();
  const legal = getLegalLabels(lang);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const { signIn, signUp, resetPassword, enterDemoMode } = useWorkspace();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [role, setRole] = useState<AccountRole>('company');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');

  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      if (mode === 'reset') {
        await resetPassword(email.trim());
        setInfoMsg(t.auth.resetLinkSent);
      } else if (mode === 'signin') {
        await signIn(email.trim(), password, role);
      } else {
        const res = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          role,
          companyName: companyName.trim(),
          industry: industry.trim(),
        });
        if (res.needsConfirmation) {
          setInfoMsg(t.auth.emailConfirmNote);
          setMode('signin');
        }
      }
    } catch (err) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Authentication failed.';
      if (rawMsg === 'WRONG_ROLE_COMPANY') {
        setErrorMsg(t.auth.wrongAccountTypeCompany);
      } else if (rawMsg === 'WRONG_ROLE_INDIVIDUAL') {
        setErrorMsg(t.auth.wrongAccountTypeIndividual);
      } else {
        setErrorMsg(rawMsg || 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col text-start">
      {/* Sticky Frosted Liquid Glass Topbar */}
      <div className="sticky top-0 z-30 px-3 sm:px-6 pt-3 pb-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-0 -z-10 hr-sticky-veil"
        />
        <header className="max-w-5xl mx-auto px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl hr-glass-bar flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {onBackToWebsite && (
              <button
                type="button"
                onClick={onBackToWebsite}
                className="hr-btn-secondary px-2.5 sm:px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                <span className="hidden sm:inline">{t.auth.backToWebsite}</span>
              </button>
            )}
            <BrandLogo />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeSwitcher compact />
            <LanguageSwitcher />
          </div>
        </header>
      </div>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-5">
          <div className="hr-animate-in hr-stagger-1 text-center space-y-1.5">
            <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
              {mode === 'reset' ? t.auth.resetPasswordTitle : t.auth.welcomeTitle}
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {mode === 'reset' ? t.auth.resetPasswordSubtitle : t.auth.welcomeSubtitle}
            </p>
          </div>

          <div className="hr-card hr-animate-in hr-stagger-2 p-6 sm:p-7 space-y-5">
            {mode !== 'reset' ? (
              <div
                className="grid grid-cols-2 p-1 rounded-2xl border"
                style={{
                  background: 'var(--glass-pill-bg)',
                  borderColor: 'var(--glass-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                  style={{
                    background: mode === 'signin' ? 'var(--glass-pill-active-bg)' : 'transparent',
                    color: mode === 'signin' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    boxShadow: mode === 'signin' ? 'var(--sidebar-active-shadow)' : 'none',
                  }}
                >
                  {t.auth.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                  style={{
                    background: mode === 'signup' ? 'var(--glass-pill-active-bg)' : 'transparent',
                    color: mode === 'signup' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    boxShadow: mode === 'signup' ? 'var(--sidebar-active-shadow)' : 'none',
                  }}
                >
                  {t.auth.signUp}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:opacity-80"
                style={{ color: 'var(--brand-primary)' }}
              >
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                {t.auth.backToSignIn}
              </button>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {(mode === 'signin' || mode === 'signup') && (
                /* Calm Account Type Picker + Selected Role Description */
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.auth.accountType}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRole('company')}
                      className="px-3.5 py-2.5 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer"
                      style={{
                        backgroundColor:
                          role === 'company' ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                        borderColor:
                          role === 'company' ? 'var(--brand-primary)' : 'var(--border-subtle)',
                      }}
                    >
                      <Building2
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: role === 'company' ? 'var(--brand-primary)' : 'var(--text-muted)',
                        }}
                      />
                      <span
                        className="text-xs font-semibold truncate"
                        style={{
                          color: role === 'company' ? 'var(--brand-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {t.auth.companyAccount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('individual')}
                      className="px-3.5 py-2.5 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer"
                      style={{
                        backgroundColor:
                          role === 'individual' ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                        borderColor:
                          role === 'individual' ? 'var(--brand-primary)' : 'var(--border-subtle)',
                      }}
                    >
                      <User
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: role === 'individual' ? 'var(--brand-primary)' : 'var(--text-muted)',
                        }}
                      />
                      <span
                        className="text-xs font-semibold truncate"
                        style={{
                          color: role === 'individual' ? 'var(--brand-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {t.auth.individualAccount}
                      </span>
                    </button>
                  </div>

                  <p
                    key={role}
                    className="hr-tab-panel px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed"
                    style={{
                      background: 'var(--glass-bg)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {role === 'company' ? t.auth.companyAccountDesc : t.auth.individualAccountDesc}
                  </p>
                </div>
              )}

              {mode === 'signup' && (
                <div key={`signup-${role}`} className="hr-tab-panel space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {t.auth.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="hr-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {role === 'company' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          {t.auth.companyName}
                        </label>
                        <input
                          type="text"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          className="hr-input w-full px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          {t.auth.industry}
                        </label>
                        <input
                          type="text"
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          className="hr-input w-full px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.auth.email}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="hr-input w-full px-3.5 py-2.5 text-sm rtl:text-right"
                />
              </div>

              {mode !== 'reset' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {t.auth.password}
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setErrorMsg('');
                          setInfoMsg('');
                        }}
                        className="text-[11px] font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--brand-accent)' }}
                      >
                        {t.auth.forgotPassword}
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="hr-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              {mode === 'signup' && (
                <label className="flex items-start gap-2.5 text-xs leading-relaxed cursor-pointer pt-1" style={{ color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    required
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[var(--brand-primary)] shrink-0 cursor-pointer"
                  />
                  <span>
                    {legal.consentPrefix}{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('privacy')}
                      className="underline font-semibold cursor-pointer"
                      style={{ color: 'var(--brand-primary)' }}
                    >
                      {legal.switchToPrivacy}
                    </button>{' '}
                    {legal.andWord}{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('terms')}
                      className="underline font-semibold cursor-pointer"
                      style={{ color: 'var(--brand-primary)' }}
                    >
                      {legal.switchToTerms}
                    </button>
                    .
                  </span>
                </label>
              )}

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

              {infoMsg && (
                <div
                  className="px-3.5 py-2.5 rounded-xl text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--status-success-bg)',
                    color: 'var(--status-success-text)',
                  }}
                >
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="hr-btn-primary w-full py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : mode === 'reset' ? (
                  <KeyRound className="w-4 h-4" />
                ) : null}
                {busy
                  ? mode === 'reset'
                    ? t.auth.sendingResetLink
                    : mode === 'signin'
                    ? t.auth.signingIn
                    : t.auth.creatingAccount
                  : mode === 'reset'
                  ? t.auth.sendResetLink
                  : mode === 'signin'
                  ? t.auth.signIn
                  : t.auth.signUp}
              </button>
            </form>

            {mode !== 'reset' && (
              <>
                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                  </div>
                  <div className="relative flex justify-center text-[11px] ltr:uppercase ltr:tracking-wider rtl:tracking-normal">
                    <span
                      className="px-3 py-0.5 rounded-full font-medium hr-glass-pill"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.auth.orDivider}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => enterDemoMode('company')}
                    className="hr-btn-secondary py-2.5 px-3 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
                    {t.auth.continueDemoCompany}
                  </button>
                  <button
                    type="button"
                    onClick={() => enterDemoMode('individual')}
                    className="hr-btn-secondary py-2.5 px-3 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
                    {t.auth.continueDemoIndividual}
                  </button>
                </div>
              </>
            )}

            {!isSupabaseConfigured() && (
              <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
                {t.common.demoModeBanner}
              </p>
            )}
            <p className="text-[11px] text-center leading-relaxed pt-1" style={{ color: 'var(--text-muted)' }}>
              {legal.consentPrefix}{' '}
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="underline font-semibold cursor-pointer"
                style={{ color: 'var(--brand-primary)' }}
              >
                {legal.switchToPrivacy}
              </button>{' '}
              {legal.andWord}{' '}
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="underline font-semibold cursor-pointer"
                style={{ color: 'var(--brand-primary)' }}
              >
                {legal.switchToTerms}
              </button>
              .
            </p>
          </div>
        </div>
      </main>

      <LegalModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={(next) => setLegalDoc(next)}
      />
    </div>
  );
};
