import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Briefcase, Home, LogIn, Menu, X } from 'lucide-react';
import { BrandLogo, LanguageSwitcher, ThemeSwitcher, useI18n } from '@smarthr/shared';

export const Navbar: React.FC = () => {
  const { t } = useI18n();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = location.pathname === '/';
  const isJobs = location.pathname.startsWith('/jobs');
  const isApp = location.pathname.startsWith('/app');

  return (
    <div className="sticky top-3 z-30 px-3 sm:px-6">
      <header className="max-w-6xl mx-auto rounded-2xl hr-glass-bar">
        <div className="px-4 sm:px-5 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="hover:opacity-90 transition-opacity shrink-0"
          >
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-1 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: isHome ? 'var(--brand-primary-soft)' : 'transparent',
                color: isHome ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>{t.web.navHome}</span>
            </Link>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: isJobs ? 'var(--brand-primary-soft)' : 'transparent',
                color: isJobs ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>{t.web.navJobs}</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <ThemeSwitcher compact />
          <LanguageSwitcher />
          <Link
            to="/app"
            className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              isApp ? 'rounded-xl' : 'hr-btn-primary'
            }`}
            style={
              isApp
                ? {
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary)',
                  }
                : undefined
            }
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span>{t.web.signInRegister}</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.common.close : 'Menu'}
            aria-expanded={mobileOpen}
            className="md:hidden hr-btn-secondary p-2 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <nav
            className="md:hidden border-t px-4 py-3 flex flex-col gap-1.5 rounded-b-2xl hr-tab-panel"
            style={{
              background: 'var(--glass-bg-strong)',
              backdropFilter: 'blur(26px) saturate(200%)',
              WebkitBackdropFilter: 'blur(26px) saturate(200%)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={{
                backgroundColor: isHome ? 'var(--brand-primary-soft)' : 'transparent',
                color: isHome ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>{t.web.navHome}</span>
            </Link>
            <Link
              to="/jobs"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={{
                backgroundColor: isJobs ? 'var(--brand-primary-soft)' : 'transparent',
                color: isJobs ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>{t.web.navJobs}</span>
            </Link>
            <Link
              to="/app"
              onClick={() => setMobileOpen(false)}
              className="hr-btn-primary inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold transition-colors"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{t.web.signInRegister}</span>
            </Link>
          </nav>
        )}
      </header>
    </div>
  );
};
