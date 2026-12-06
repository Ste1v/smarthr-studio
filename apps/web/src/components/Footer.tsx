import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo, getLegalLabels, useI18n } from '@smarthr/shared';

export const Footer: React.FC = () => {
  const { lang, t } = useI18n();
  const legal = getLegalLabels(lang);

  return (
    <footer className="px-4 sm:px-6 pb-8 pt-6">
      <div
        className="max-w-6xl mx-auto px-5 py-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
        style={{
          background: 'var(--glass-bg)',
          backdropFilter: 'blur(16px) saturate(180%)',
          WebkitBackdropFilter: 'blur(16px) saturate(180%)',
          borderColor: 'var(--glass-border)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="flex items-center gap-3">
          <BrandLogo />
          <span style={{ color: 'var(--text-muted)' }}>© {new Date().getFullYear()} — {legal.footerRights}</span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-4 font-medium">
          <Link to="/jobs" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
            {t.web.navJobs}
          </Link>
          <Link to="/privacy" className="hover:underline" style={{ color: 'var(--brand-primary)' }}>
            {legal.switchToPrivacy}
          </Link>
          <Link to="/terms" className="hover:underline" style={{ color: 'var(--brand-primary)' }}>
            {legal.switchToTerms}
          </Link>
        </nav>
      </div>
    </footer>
  );
};
