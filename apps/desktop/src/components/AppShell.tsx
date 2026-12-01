import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  FileSearch,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import {
  BrandLogo,
  LanguageSwitcher,
  ThemeSwitcher,
  useI18n,
  useTheme,
} from '@smarthr/shared';
import { useWorkspace } from '../context/WorkspaceContext';
import { DashboardPage } from '../pages/company/DashboardPage';
import { JobsPage } from '../pages/company/JobsPage';
import { ScreeningPage } from '../pages/company/ScreeningPage';
import { PerformancePage } from '../pages/company/PerformancePage';
import { SettingsPage } from '../pages/company/SettingsPage';
import { SelfEvaluatorPage } from '../pages/individual/SelfEvaluatorPage';
import { BrowseJobsPage } from '../pages/individual/BrowseJobsPage';

declare global {
  interface Window {
    smartHRDesktop?: {
      platform?: string;
      version?: string;
    };
  }
}

export const AppShell: React.FC = () => {
  const { t, dir } = useI18n();
  const { theme } = useTheme();
  const { profile, company, isDemoSession, loadingData, refreshData, signOut } = useWorkspace();

  const isCompany = profile?.role === 'company';
  const [activeTab, setActiveTab] = useState<string>(isCompany ? 'dashboard' : 'self-eval');
  const isMac = typeof window !== 'undefined' && window.smartHRDesktop?.platform === 'darwin';

  const navItems = isCompany
    ? [
        { id: 'dashboard', label: t.desktop.navDashboard, icon: LayoutDashboard },
        { id: 'jobs', label: t.desktop.navJobs, icon: Briefcase },
        { id: 'screening', label: t.desktop.navScreening, icon: Sparkles },
        { id: 'performance', label: t.desktop.navPerformance, icon: Award },
        { id: 'settings', label: t.desktop.navSettings, icon: Settings },
      ]
    : [
        { id: 'self-eval', label: t.desktop.navSelfEvaluator, icon: FileSearch },
        { id: 'browse-jobs', label: t.desktop.navBrowseJobs, icon: Briefcase },
        { id: 'settings', label: t.desktop.navSettings, icon: Settings },
      ];

  const darkSidebar = theme === 'emerald-navy';

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className={`w-64 shrink-0 border-e flex flex-col justify-between p-4 select-none ${
          isMac ? 'pt-9' : ''
        }`}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--sidebar-border)',
        }}
      >
        <div className="space-y-6">
          <div
            className="px-2 pt-2"
            style={isMac ? ({ WebkitAppRegion: 'drag' } as React.CSSProperties) : undefined}
          >
            <BrandLogo inverted={darkSidebar} />
            <p
              className="text-[11px] font-medium mt-2 truncate"
              style={{ color: 'var(--sidebar-text-muted)' }}
            >
              {isCompany ? company?.name || t.desktop.companyPortal : t.desktop.individualPortal}
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--sidebar-active-bg)' : 'transparent',
                    color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className="pt-4 border-t space-y-3"
          style={{ borderColor: 'var(--sidebar-border)' }}
        >
          <div className="px-2">
            <p
              className="text-xs font-semibold truncate"
              style={{ color: darkSidebar ? '#FFFFFF' : 'var(--text-primary)' }}
            >
              {profile?.full_name}
            </p>
            <p
              dir="ltr"
              className="text-[11px] truncate rtl:text-right"
              style={{ color: 'var(--sidebar-text-muted)' }}
            >
              {profile?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer"
            style={{
              color: 'var(--sidebar-text-muted)',
              backgroundColor: 'var(--sidebar-hover-bg)',
            }}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.common.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          className={`h-15 px-6 border-b backdrop-blur-md sticky top-0 z-20 flex items-center justify-between gap-4 ${
            isMac && dir === 'rtl' ? 'pe-24' : ''
          }`}
          style={{
            backgroundColor: 'var(--bg-topbar)',
            borderColor: 'var(--border-subtle)',
            ...(isMac ? ({ WebkitAppRegion: 'drag' } as React.CSSProperties) : {}),
          }}
        >
          <div
            className="flex items-center gap-2"
            style={isMac ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties) : undefined}
          >
            {isDemoSession && (
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--status-info-bg)',
                  color: 'var(--status-info-text)',
                }}
              >
                {t.common.demoModeBadge}
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-2.5"
            style={isMac ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties) : undefined}
          >
            {!isDemoSession && (
              <button
                type="button"
                onClick={refreshData}
                title={t.common.refresh}
                aria-label={t.common.refresh}
                className="hr-btn-secondary p-2 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              </button>
            )}
            <ThemeSwitcher />
            <LanguageSwitcher />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {isCompany ? (
            <>
              {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
              {activeTab === 'jobs' && <JobsPage />}
              {activeTab === 'screening' && <ScreeningPage />}
              {activeTab === 'performance' && <PerformancePage />}
              {activeTab === 'settings' && <SettingsPage />}
            </>
          ) : (
            <>
              {activeTab === 'self-eval' && <SelfEvaluatorPage />}
              {activeTab === 'browse-jobs' && <BrowseJobsPage />}
              {activeTab === 'settings' && <SettingsPage />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
