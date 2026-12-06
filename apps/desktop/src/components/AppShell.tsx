import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  ClipboardList,
  FileSearch,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  BrandLogo,
  getLegalLabels,
  LegalModal,
  ThemeSwitcher,
  useI18n,
  useTheme,
  type LegalDocType,
} from '@smarthr/shared';
import { useWorkspace } from '../context/WorkspaceContext';
import { UpdateNotifier } from './UpdateNotifier';

const DashboardPage = lazy(() =>
  import('../pages/company/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const JobsPage = lazy(() =>
  import('../pages/company/JobsPage').then((m) => ({ default: m.JobsPage }))
);
const ScreeningPage = lazy(() =>
  import('../pages/company/ScreeningPage').then((m) => ({ default: m.ScreeningPage }))
);
const PerformancePage = lazy(() =>
  import('../pages/company/PerformancePage').then((m) => ({ default: m.PerformancePage }))
);
const EmployeesPage = lazy(() =>
  import('../pages/company/EmployeesPage').then((m) => ({ default: m.EmployeesPage }))
);
const SettingsPage = lazy(() =>
  import('../pages/company/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const SelfEvaluatorPage = lazy(() =>
  import('../pages/individual/SelfEvaluatorPage').then((m) => ({ default: m.SelfEvaluatorPage }))
);
const BrowseJobsPage = lazy(() =>
  import('../pages/individual/BrowseJobsPage').then((m) => ({ default: m.BrowseJobsPage }))
);
const MyApplicationsPage = lazy(() =>
  import('../pages/individual/MyApplicationsPage').then((m) => ({ default: m.MyApplicationsPage }))
);

declare global {
  interface Window {
    smartHRDesktop?: {
      platform?: string;
      arch?: string;
      version?: string;
    };
  }
}

export const AppShell: React.FC = () => {
  const { t, dir, lang } = useI18n();
  const legal = getLegalLabels(lang);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const { theme, colorMode } = useTheme();
  const { profile, company, applications, employees, isDemoSession, loadingData, refreshData, signOut } = useWorkspace();

  const isCompany = profile?.role === 'company';
  const [activeTab, setActiveTab] = useState<string>(isCompany ? 'dashboard' : 'self-eval');
  const [screeningJobFilter, setScreeningJobFilter] = useState<string>('ALL');
  const [performanceTargetEmpId, setPerformanceTargetEmpId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isMac = typeof window !== 'undefined' && window.smartHRDesktop?.platform === 'darwin';
  const favoritesCount = applications.filter((a) => a.status === 'shortlisted').length;

  const navItems = isCompany
    ? [
        { id: 'dashboard', label: t.desktop.navDashboard, icon: LayoutDashboard },
        { id: 'jobs', label: t.desktop.navJobs, icon: Briefcase },
        { id: 'screening', label: t.desktop.navScreening, icon: Sparkles },
        { id: 'favorites', label: t.desktop.navFavorites, icon: Star, badge: favoritesCount },
        {
          id: 'employees',
          label:
            lang === 'ar'
              ? 'قائمة الموظفين لديك'
              : lang === 'tr'
                ? 'Çalışanlar & Departmanlar'
                : 'Your Employees',
          icon: Users,
          badge: employees.length,
        },
        { id: 'performance', label: t.desktop.navPerformance, icon: Award },
        { id: 'settings', label: t.desktop.navSettings, icon: Settings },
      ]
    : [
        { id: 'self-eval', label: t.desktop.navSelfEvaluator, icon: FileSearch },
        { id: 'browse-jobs', label: t.desktop.navBrowseJobs, icon: Briefcase },
        { id: 'my-applications', label: t.desktop.navMyApplications, icon: ClipboardList },
        { id: 'settings', label: t.desktop.navSettings, icon: Settings },
      ];

  const darkSidebar = theme === 'emerald-navy' || colorMode === 'dark';

  return (
    <div className="min-h-screen flex p-2 sm:p-3 gap-2 sm:gap-3">
      {/* Mobile Sidebar Backdrop & Drawer (Only rendered when toggled on < lg) */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 lg:hidden"
            style={{
              background: 'var(--glass-modal-overlay)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          />
          <aside className="fixed top-3 bottom-3 start-3 z-50 lg:hidden w-64 rounded-[24px] hr-glass-modal flex flex-col justify-between p-4 select-none hr-tab-panel">
            <div className="space-y-6 overflow-y-auto">
              <div className="px-2 pt-1 flex items-center justify-between gap-2">
                <BrandLogo inverted={darkSidebar} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={t.common.close}
                  className="p-1.5 rounded-xl hover:opacity-75 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id === 'screening') setScreeningJobFilter('ALL');
                        if (item.id === 'performance') setPerformanceTargetEmpId(null);
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--sidebar-active-bg)' : 'transparent',
                        color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                        boxShadow: active ? 'var(--sidebar-active-shadow)' : 'none',
                      }}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {'badge' in item && typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 leading-none"
                          style={{
                            backgroundColor: 'var(--sidebar-badge-bg)',
                            color: 'var(--sidebar-badge-text)',
                            border: '1px solid var(--sidebar-badge-border)',
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--sidebar-border)' }}>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                style={{
                  color: 'var(--status-danger-text)',
                  backgroundColor: 'var(--status-danger-bg)',
                }}
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{t.common.signOut}</span>
              </button>
            </div>
          </aside>
        </>
      )}

      {/* Desktop Floating Liquid Glass Sidebar (Always visible on lg+ in both RTL & LTR) */}
      <aside
        className={`hidden lg:flex w-64 shrink-0 rounded-[24px] hr-glass-sidebar flex-col justify-between p-4 select-none sticky top-3 h-[calc(100vh-1.5rem)] ${
          isMac ? 'pt-9' : ''
        }`}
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
                  onClick={() => {
                    if (item.id === 'screening') setScreeningJobFilter('ALL');
                    if (item.id === 'performance') setPerformanceTargetEmpId(null);
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--sidebar-active-bg)' : 'transparent',
                    color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                    boxShadow: active ? 'var(--sidebar-active-shadow)' : 'none',
                  }}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {'badge' in item && typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 leading-none"
                      style={{
                        backgroundColor: 'var(--sidebar-badge-bg)',
                        color: 'var(--sidebar-badge-text)',
                        border: '1px solid var(--sidebar-badge-border)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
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

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 pt-1 text-[10px]">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="hover:underline inline-flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--sidebar-text-muted)' }}
            >
              <ShieldCheck className="w-3 h-3 shrink-0" />
              <span>{legal.switchToPrivacy}</span>
            </button>
            <span style={{ color: 'var(--sidebar-text-muted)' }}>·</span>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="hover:underline cursor-pointer"
              style={{ color: 'var(--sidebar-text-muted)' }}
            >
              {legal.switchToTerms}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <UpdateNotifier />
        {/* Floating Liquid Glass Topbar with Soft Frosted Scroll Backdrop */}
        <div className="sticky top-0 z-20 pt-3 pb-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-3 bottom-0 -z-10"
            style={{
              backdropFilter: 'blur(18px) saturate(180%)',
              WebkitBackdropFilter: 'blur(18px) saturate(180%)',
              maskImage: 'linear-gradient(to bottom, black 68%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 68%, transparent 100%)',
            }}
          />
          <header
            className={`h-14 px-5 rounded-2xl flex items-center justify-between gap-4 hr-glass-bar ${
              isMac && dir === 'rtl' ? 'pe-24' : ''
            }`}
            style={isMac ? ({ WebkitAppRegion: 'drag' } as React.CSSProperties) : undefined}
          >
            <div
              className="flex items-center gap-2"
              style={isMac ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties) : undefined}
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Menu"
                aria-expanded={mobileMenuOpen}
                className="lg:hidden hr-btn-secondary p-2 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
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
              <ThemeSwitcher compact />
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
              <button
                type="button"
                onClick={signOut}
                title={t.common.signOut}
                className="hr-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                style={{ color: 'var(--status-danger-text)' }}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.common.signOut}</span>
              </button>
            </div>
          </header>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          <Suspense
            fallback={
              <div className="py-20 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--brand-primary)' }} />
              </div>
            }
          >
            <div key={activeTab} className="hr-tab-panel">
              {isCompany ? (
                <>
                  {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
                  {activeTab === 'jobs' && (
                    <JobsPage
                      onViewApplicants={(jobId) => {
                        setScreeningJobFilter(jobId);
                        setActiveTab('screening');
                      }}
                    />
                  )}
                  {activeTab === 'screening' && (
                    <ScreeningPage initialJobFilter={screeningJobFilter} initialStatusFilter="ALL" />
                  )}
                  {activeTab === 'favorites' && (
                    <ScreeningPage
                      initialJobFilter="ALL"
                      initialStatusFilter="shortlisted"
                      favoritesMode
                    />
                  )}
                  {activeTab === 'employees' && (
                    <EmployeesPage
                      onInspectEmployee={(empId) => {
                        setPerformanceTargetEmpId(empId);
                        setActiveTab('performance');
                      }}
                    />
                  )}
                  {activeTab === 'performance' && (
                    <PerformancePage initialEmployeeId={performanceTargetEmpId} />
                  )}
                  {activeTab === 'settings' && <SettingsPage />}
                </>
              ) : (
                <>
                  {activeTab === 'self-eval' && <SelfEvaluatorPage />}
                  {activeTab === 'browse-jobs' && <BrowseJobsPage />}
                  {activeTab === 'my-applications' && <MyApplicationsPage />}
                  {activeTab === 'settings' && <SettingsPage />}
                </>
              )}
            </div>
          </Suspense>
        </main>
      </div>

      <LegalModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={(next) => setLegalDoc(next)}
      />
    </div>
  );
};
