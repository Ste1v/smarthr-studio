import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Briefcase, Home, LogIn, Menu, X } from 'lucide-react';
import { BrandLogo, LanguageSwitcher, useI18n } from '@smarthr/shared';

export const Navbar: React.FC = () => {
  const { t } = useI18n();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = location.pathname === '/';
  const isJobs = location.pathname.startsWith('/jobs');
  const isApp = location.pathname.startsWith('/app');

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-topbar)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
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
          <LanguageSwitcher />
          <Link
            to="/app"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0"
            style={{
              backgroundColor: isApp ? 'var(--brand-primary-soft)' : 'var(--brand-primary)',
              color: isApp ? 'var(--brand-primary)' : '#FFFFFF',
            }}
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
          className="md:hidden border-t px-4 py-3 flex flex-col gap-1.5"
          style={{
            backgroundColor: 'var(--bg-surface)',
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
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: '#FFFFFF',
            }}
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>{t.web.signInRegister}</span>
          </Link>
        </nav>
      )}
    </header>
  );
};
