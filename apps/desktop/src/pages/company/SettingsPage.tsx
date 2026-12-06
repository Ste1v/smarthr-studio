import React, { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Database,
  FileText,
  Loader2,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  getLegalLabels,
  LanguageSwitcher,
  LegalModal,
  useI18n,
  useTheme,
  WEB_APP_URL,
  type LegalDocType,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

export const SettingsPage: React.FC = () => {
  const { t, lang } = useI18n();
  const legal = getLegalLabels(lang);
  const { theme, setTheme, colorMode, setColorMode } = useTheme();
  const { profile, company, loadDemoData, updateCompanyProfile } = useWorkspace();

  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [copied, setCopied] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoDone, setDemoDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [editingCompany, setEditingCompany] = useState(false);
  const [editName, setEditName] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);
  const [companySavedMsg, setCompanySavedMsg] = useState(false);

  const portalUrl = company ? `${WEB_APP_URL}/apply/${company.slug}` : '';
  const appVersion =
    (typeof window !== 'undefined' &&
      (window as unknown as { smartHRDesktop?: { version?: string } }).smartHRDesktop?.version) ||
    '1.0.12';

  async function handleCopyUrl() {
    if (!portalUrl) return;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard rejection
    }
  }

  async function handleLoadDemo() {
    setLoadingDemo(true);
    setDemoDone(false);
    setErrorMsg('');
    try {
      await loadDemoData();
      setDemoDone(true);
      setTimeout(() => setDemoDone(false), 3500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.navSettings}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.settingsSubtitle}
          </p>
        </div>
        <span
          className="px-3 py-1.5 rounded-full text-xs font-semibold border"
          style={{
            backgroundColor: 'var(--brand-primary-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--brand-primary)',
          }}
        >
          {t.desktop.appVersionLabel}: v{appVersion}
        </span>
      </div>

      {errorMsg && (
        <div
          className="px-4 py-3 rounded-xl text-xs font-medium"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            color: 'var(--status-danger-text)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Company Profile & Direct Apply URL */}
      {profile?.role === 'company' && company && (
        <section className="hr-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                {t.desktop.companyInfoTitle}
              </h2>
            </div>

            {!editingCompany && (
              <button
                type="button"
                onClick={() => {
                  setEditName(company.name);
                  setEditIndustry(company.industry || '');
                  setCompanySavedMsg(false);
                  setEditingCompany(true);
                }}
                className="hr-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
              >
                {t.desktop.editCompanyBtn}
              </button>
            )}
          </div>

          {editingCompany ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingCompany(true);
                setErrorMsg('');
                try {
                  await updateCompanyProfile({ name: editName, industry: editIndustry });
                  setEditingCompany(false);
                  setCompanySavedMsg(true);
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
                } finally {
                  setSavingCompany(false);
                }
              }}
              className="space-y-3 p-4 rounded-xl border"
              style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.auth.companyName}
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.auth.industry}
                  </label>
                  <input
                    type="text"
                    value={editIndustry}
                    onChange={(e) => setEditIndustry(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCompany(false)}
                  className="hr-btn-secondary px-3.5 py-1.5 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingCompany}
                  className="hr-btn-primary px-4 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {savingCompany && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {t.common.save}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {t.auth.companyName}
                </p>
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {company.name}
                  {company.industry ? ` · ${company.industry}` : ''}
                </p>
                {companySavedMsg && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--status-success-text)' }}>
                    ✓ {t.desktop.companyUpdated}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {t.desktop.companySlug}
                </p>
                <p dir="ltr" className="font-mono text-xs mt-0.5 rtl:text-right" style={{ color: 'var(--brand-primary)' }}>
                  {company.slug}
                </p>
              </div>
            </div>
          )}

          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border"
            style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.directPortalUrl}
              </p>
              <p dir="ltr" className="text-xs font-mono truncate rtl:text-right" style={{ color: 'var(--brand-primary)' }}>
                {portalUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="hr-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? t.common.copied : t.common.copy}
            </button>
          </div>
        </section>
      )}

      {/* Appearance & Theme Tokens */}
      <section className="hr-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.appearanceTitle}
          </h2>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {t.desktop.appearanceDesc}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('macos-indigo')}
            className="p-4 rounded-xl border text-start flex items-center gap-3 transition-all cursor-pointer"
            style={{
              backgroundColor: theme === 'macos-indigo' ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
              borderColor: theme === 'macos-indigo' ? 'var(--brand-primary)' : 'var(--border-subtle)',
            }}
          >
            <div className="flex -space-x-1.5 shrink-0">
              <span className="w-6 h-6 rounded-full border-2 border-white" style={{ backgroundColor: '#F5F6FF' }} />
              <span className="w-6 h-6 rounded-full border-2 border-white" style={{ backgroundColor: '#2E2A85' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {t.common.themeMacosIndigo}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.themeMacosIndigoDesc}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('emerald-navy')}
            className="p-4 rounded-xl border text-start flex items-center gap-3 transition-all cursor-pointer"
            style={{
              backgroundColor: theme === 'emerald-navy' ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
              borderColor: theme === 'emerald-navy' ? 'var(--brand-primary)' : 'var(--border-subtle)',
            }}
          >
            <div className="flex -space-x-1.5 shrink-0">
              <span className="w-6 h-6 rounded-full border-2 border-white" style={{ backgroundColor: '#0B1F3A' }} />
              <span className="w-6 h-6 rounded-full border-2 border-white" style={{ backgroundColor: '#10B981' }} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {t.common.themeEmeraldNavy}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.themeEmeraldNavyDesc}
              </p>
            </div>
          </button>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl hr-glass-pill">
            <button
              type="button"
              onClick={() => setColorMode('light')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
              style={{
                background: colorMode === 'light' ? 'var(--glass-pill-active-bg)' : 'transparent',
                color: colorMode === 'light' ? 'var(--text-primary)' : 'var(--text-secondary)',
                boxShadow: colorMode === 'light' ? 'var(--sidebar-active-shadow)' : 'none',
              }}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'فاتح' : lang === 'tr' ? 'Açık' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={() => setColorMode('dark')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
              style={{
                background: colorMode === 'dark' ? 'var(--glass-pill-active-bg)' : 'transparent',
                color: colorMode === 'dark' ? 'var(--text-primary)' : 'var(--text-secondary)',
                boxShadow: colorMode === 'dark' ? 'var(--sidebar-active-shadow)' : 'none',
              }}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'داكن' : lang === 'tr' ? 'Koyu' : 'Dark'}</span>
            </button>
          </div>

          <LanguageSwitcher />
        </div>
      </section>

      {/* Load Demo Data (Company Workspace) */}
      {profile?.role === 'company' && (
        <section className="hr-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              {t.desktop.demoDataTitle}
            </h2>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.demoDataDesc}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={loadingDemo}
              onClick={handleLoadDemo}
              className="hr-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              {loadingDemo ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {loadingDemo ? t.desktop.loadingDemoData : t.desktop.loadDemoData}
            </button>

            {demoDone && (
              <span
                className="text-xs font-semibold inline-flex items-center gap-1"
                style={{ color: 'var(--status-success-text)' }}
              >
                <Check className="w-4 h-4" />
                {t.desktop.demoDataLoaded}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Legal: Privacy Policy & Terms of Use */}
      <section className="hr-card p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {legal.switchToPrivacy} &amp; {legal.switchToTerms}
          </h2>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {legal.privacySubtitle}
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setLegalDoc('privacy')}
            className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--brand-primary)' }} />
            <span>{legal.switchToPrivacy}</span>
          </button>
          <button
            type="button"
            onClick={() => setLegalDoc('terms')}
            className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" style={{ color: 'var(--brand-primary)' }} />
            <span>{legal.switchToTerms}</span>
          </button>
        </div>
      </section>

      <LegalModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={(next) => setLegalDoc(next)}
      />
    </div>
  );
};
