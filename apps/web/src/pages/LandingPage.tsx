import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Info,
  Link2,
  LogIn,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { useI18n } from '@smarthr/shared';

const WIN_URL =
  import.meta.env.VITE_DOWNLOAD_WIN_URL ||
  'https://github.com/Ste1v/smarthr-studio/releases/latest/download/SmartHR-Studio-Setup.exe';
const MAC_URL =
  import.meta.env.VITE_DOWNLOAD_MAC_URL ||
  'https://github.com/Ste1v/smarthr-studio/releases/latest/download/SmartHR-Studio-arm64.dmg';

const AppleLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
  </svg>
);

const WindowsLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M3 5.55 10.65 4.5v7.35H3V5.55zm8.6-1.18L21 3v8.85h-9.4V4.37zM3 12.75h7.65v7.35L3 19.05v-6.3zm8.6 0H21V21l-9.4-1.37v-6.88z" />
  </svg>
);

export const LandingPage: React.FC = () => {
  const { t } = useI18n();
  const [showOsHelp, setShowOsHelp] = useState(false);
  const [latestTag, setLatestTag] = useState<string>('v1.0.12');

  useEffect(() => {
    let mounted = true;
    fetch('https://api.github.com/repos/Ste1v/smarthr-studio/releases/latest')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tag_name?: string } | null) => {
        if (mounted && data?.tag_name) {
          setLatestTag(data.tag_name);
        }
      })
      .catch(() => {
        // Keep v1.0.4 fallback silently
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isLocalMac = MAC_URL.startsWith('/');
  const isLocalWin = WIN_URL.startsWith('/');

  const features = [
    {
      icon: Sparkles,
      title: t.web.feature1Title,
      desc: t.web.feature1Desc,
    },
    {
      icon: Link2,
      title: t.web.feature2Title,
      desc: t.web.feature2Desc,
    },
    {
      icon: TrendingUp,
      title: t.web.feature3Title,
      desc: t.web.feature3Desc,
    },
    {
      icon: UserCheck,
      title: t.web.feature4Title,
      desc: t.web.feature4Desc,
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16">
      {/* Hero Section — Liquid Glass Showcase Stage */}
      <section className="hr-card hr-animate-in px-6 py-10 sm:px-12 sm:py-14 text-center max-w-4xl mx-auto space-y-6">
        <div
          className="hr-animate-in hr-stagger-1 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold border"
          style={{
            background: 'var(--glass-bg-strong)',
            backdropFilter: 'blur(16px) saturate(180%)',
            WebkitBackdropFilter: 'blur(16px) saturate(180%)',
            borderColor: 'var(--glass-border)',
            boxShadow: 'var(--glass-highlight), 0 4px 16px rgba(15, 23, 42, 0.05)',
            color: 'var(--brand-primary)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{t.web.heroBadge}</span>
        </div>

        <h1
          className="hr-animate-in hr-stagger-2 text-4xl sm:text-5xl font-bold ltr:tracking-tight rtl:tracking-normal leading-[1.2] rtl:leading-[1.32]"
          style={{ color: 'var(--text-primary)' }}
        >
          {t.web.heroTitle}
        </h1>

        <p
          className="hr-animate-in hr-stagger-3 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto"
          style={{ color: 'var(--text-secondary)' }}
        >
          {t.web.heroSubtitle}
        </p>

        {/* Primary Download & Job Board CTAs */}
        <div className="hr-animate-in hr-stagger-4 flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href={MAC_URL}
            download={isLocalMac ? 'SmartHR-Studio.dmg' : undefined}
            target={isLocalMac ? undefined : '_blank'}
            rel={isLocalMac ? undefined : 'noopener noreferrer'}
            className="hr-btn-primary inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm shadow-sm w-full sm:w-auto"
          >
            <AppleLogoIcon className="w-4 h-4 shrink-0" />
            <span>{t.web.downloadMac}</span>
          </a>

          <a
            href={WIN_URL}
            download={isLocalWin ? 'SmartHR-Studio-Setup.exe' : undefined}
            target={isLocalWin ? undefined : '_blank'}
            rel={isLocalWin ? undefined : 'noopener noreferrer'}
            className="hr-btn-primary inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm shadow-sm w-full sm:w-auto"
            style={{
              background: 'linear-gradient(135deg, var(--brand-primary-hover) 0%, var(--brand-primary) 100%)',
            }}
          >
            <WindowsLogoIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t.web.downloadWin}</span>
          </a>

          <Link
            to="/jobs"
            className="hr-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm w-full sm:w-auto"
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span>{t.web.browseJobs}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180 shrink-0" />
          </Link>

          <Link
            to="/app"
            className="hr-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm w-full sm:w-auto"
            style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>{t.web.useInBrowser}</span>
          </Link>
        </div>

        {/* Latest Version Badge Under Download Buttons */}
        <div className="hr-animate-in hr-stagger-5 flex items-center justify-center">
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border"
            style={{
              background: 'var(--glass-bg)',
              backdropFilter: 'blur(16px) saturate(180%)',
              WebkitBackdropFilter: 'blur(16px) saturate(180%)',
              borderColor: 'var(--glass-border)',
              boxShadow: 'var(--glass-highlight)',
              color: 'var(--text-secondary)',
            }}
          >
            <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--status-success-text)' }} />
            <span>
              {t.web.latestVersionLabel}: <strong dir="ltr">{latestTag}</strong>
            </span>
          </span>
        </div>

        {/* Compact, Subtle First-Run OS Security Approval Note */}
        <div className="pt-1 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShowOsHelp((prev) => !prev)}
            aria-expanded={showOsHelp}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-colors cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>{t.web.osNoticeTitle}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showOsHelp ? 'rotate-180' : ''}`}
            />
          </button>

          {showOsHelp && (
            <div
              className="mt-2 px-4 py-3 rounded-xl border text-start max-w-xl w-full space-y-1 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <p>• {t.web.osNoticeWin}</p>
              <p>• {t.web.osNoticeMac}</p>
            </div>
          )}
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="space-y-6 scroll-mt-24">
        <h2
          className="text-2xl font-bold text-center ltr:tracking-tight rtl:tracking-normal rtl:leading-[1.35]"
          style={{ color: 'var(--text-primary)' }}
        >
          {t.web.featuresTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`hr-card hr-glass-hover hr-animate-in hr-stagger-${Math.min(idx + 2, 5)} p-6 space-y-3 text-start`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary)',
                  }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {feat.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Direct Portal Preview Callout */}
      <section className="hr-card hr-glass-hover p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-start">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div
            className="inline-flex items-center gap-2 text-xs font-semibold"
            style={{ color: 'var(--brand-accent)' }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.web.navJobs}</span>
          </div>
          <h3 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            {t.web.jobBoardTitle}
          </h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.web.jobBoardSubtitle}
          </p>
        </div>

        <Link
          to="/jobs"
          className="hr-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm shrink-0 w-full sm:w-auto"
        >
          <span>{t.web.browseJobs}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180 shrink-0" />
        </Link>
      </section>
    </main>
  );
};
