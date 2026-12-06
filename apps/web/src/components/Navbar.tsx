import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="sticky top-0 z-30 pt-3 pb-2 px-3 sm:px-6">
      {/* Full-width frosted veil so scrolled content passing behind/above the bar is deeply blurred */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-0 -z-10 hr-sticky-veil"
      />
      <header className="max-w-6xl mx-auto rounded-2xl hr-glass-bar">
        <div className="px-3.5 sm:px-5 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 lg:gap-6 min-w-0">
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
            <div className="hidden sm:flex items-center gap-2">
              <ThemeSwitcher compact />
              <LanguageSwitcher />
            </div>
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
            className="md:hidden border-t px-4 py-3.5 flex flex-col gap-2 rounded-b-2xl hr-tab-panel"
            style={{
              background: 'var(--glass-bg-strong)',
              backdropFilter: 'blur(32px) saturate(200%)',
              WebkitBackdropFilter: 'blur(32px) saturate(200%)',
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
              className="hr-btn-primary inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold transition-colors"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{t.web.signInRegister}</span>
            </Link>

            <div
              className="sm:hidden pt-2.5 mt-1 border-t flex items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <ThemeSwitcher compact />
              <LanguageSwitcher />
            </div>
          </nav>
        )}
      </header>
    </div>
  );
};
