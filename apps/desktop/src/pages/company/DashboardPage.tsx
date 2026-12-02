import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  Database,
  Download,
  FileCheck2,
  Loader2,
  PieChart as PieChartIcon,
  PlusCircle,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';
import { exportApplicationsToCsv, exportEmployeesToCsv } from '../../utils/screeningHelpers';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

const STAGE_COLORS: Record<string, string> = {
  new: '#6366f1',
  reviewed: '#3b82f6',
  shortlisted: '#8b5cf6',
  hired: '#10b981',
  rejected: '#ef4444',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { t, lang } = useI18n();
  const { company, jobs, applications, employees, reviews, loadDemoData } = useWorkspace();

  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoError, setDemoError] = useState('');

  const isEmptyWorkspace = jobs.length === 0 && applications.length === 0 && employees.length === 0;

  const metrics = useMemo(() => {
    const unscoredCount = applications.filter((a) => a.ai_score === null).length;
    const scored = applications.filter((a) => a.ai_score !== null);
    const highMatchCount = scored.filter((a) => (a.ai_score || 0) >= 80).length;
    const avgMatch =
      scored.length > 0
        ? Math.round(scored.reduce((sum, a) => sum + (a.ai_score || 0), 0) / scored.length)
        : 0;

    const hiredCount = applications.filter((a) => a.status === 'hired').length;

    const latestByEmployee = new Map<string, number>();
    reviews.forEach((r) => {
      if (!latestByEmployee.has(r.employee_id)) {
        latestByEmployee.set(r.employee_id, Number(r.overall_score || 0));
      }
    });
    const promoReadyCount = Array.from(latestByEmployee.values()).filter((s) => s >= 4.2).length;

    const avgPerf =
      reviews.length > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + Number(r.overall_score || 0), 0) / reviews.length
            ).toFixed(2)
          )
        : 0;

    return {
      totalApps: applications.length,
      unscoredCount,
      avgMatch,
      highMatchCount,
      totalEmployees: employees.length,
      hiredCount,
      avgPerf,
      promoReadyCount,
    };
  }, [applications, employees, reviews]);

  // 1. Hiring Pipeline Donut
  const stageData = useMemo(() => {
    const labels: Record<string, string> = {
      new: t.desktop.statusNew,
      reviewed: t.desktop.statusReviewed,
      shortlisted: t.desktop.statusShortlisted,
      hired: t.desktop.statusHired,
      rejected: t.desktop.statusRejected,
    };
    const counts: Record<string, number> = {
      new: 0,
      reviewed: 0,
      shortlisted: 0,
      hired: 0,
      rejected: 0,
    };
    applications.forEach((a) => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(([key, value]) => ({
        key,
        name: labels[key] || key,
        value,
        color: STAGE_COLORS[key] || 'var(--chart-1)',
      }));
  }, [applications, t]);

  // 2. AI Match Score Distribution Buckets
  const scoreDistributionData = useMemo(() => {
    const scored = applications.filter((a) => a.ai_score !== null);
    if (scored.length === 0) return [];
    const buckets = [
      { range: '<60%', count: 0 },
      { range: '60–74%', count: 0 },
      { range: '75–89%', count: 0 },
      { range: '90–100%', count: 0 },
    ];
    scored.forEach((a) => {
      const s = a.ai_score ?? 0;
      if (s < 60) buckets[0].count += 1;
      else if (s < 75) buckets[1].count += 1;
      else if (s < 90) buckets[2].count += 1;
      else buckets[3].count += 1;
    });
    return buckets;
  }, [applications]);

  // 3. Department Performance Avg
  const deptPerformanceData = useMemo(() => {
    if (employees.length === 0 || reviews.length === 0) return [];
    const empDept = new Map<string, string>();
    employees.forEach((e) => empDept.set(e.id, e.department || 'General'));

    const deptScores = new Map<string, number[]>();
    reviews.forEach((r) => {
      const dept = empDept.get(r.employee_id) || 'General';
      const arr = deptScores.get(dept) || [];
      arr.push(Number(r.overall_score || 0));
      deptScores.set(dept, arr);
    });

    return Array.from(deptScores.entries()).map(([department, list]) => ({
      department,
      avgScore: Number((list.reduce((a, b) => a + b, 0) / list.length).toFixed(2)),
    }));
  }, [employees, reviews]);

  // 4. Company-Wide Competency Profile Radar
  const competencyRadarData = useMemo(() => {
    if (reviews.length === 0) return [];
    const count = reviews.length;
    const avg = (pick: (r: (typeof reviews)[number]) => number) =>
      Number((reviews.reduce((s, r) => s + pick(r), 0) / count).toFixed(2));
    return [
      { metric: t.desktop.criteriaKpiShort, score: avg((r) => r.kpi_score), fullMark: 5 },
      { metric: t.desktop.criteriaCommitmentShort, score: avg((r) => r.commitment_score), fullMark: 5 },
      { metric: t.desktop.criteriaTeamworkShort, score: avg((r) => r.teamwork_score), fullMark: 5 },
      { metric: t.desktop.criteriaInitiativeShort, score: avg((r) => r.initiative_score), fullMark: 5 },
    ];
  }, [reviews, t]);

  const topCandidates = useMemo(() => {
    return [...applications]
      .sort((a, b) => (b.ai_score ?? -1) - (a.ai_score ?? -1))
      .slice(0, 5);
  }, [applications]);

  async function handleQuickDemo() {
    setLoadingDemo(true);
    setDemoError('');
    try {
      await loadDemoData();
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setLoadingDemo(false);
    }
  }

  const kpis = [
    {
      label: t.desktop.kpiTotalApps,
      value: String(metrics.totalApps),
      sub: `${metrics.unscoredCount} ${t.desktop.kpiNewUnscreened}`,
      icon: FileCheck2,
      tab: 'screening',
    },
    {
      label: t.desktop.kpiAvgMatch,
      value: metrics.avgMatch > 0 ? `${metrics.avgMatch}%` : '—',
      sub: `${metrics.highMatchCount} ${t.desktop.kpiHighMatch}`,
      icon: Sparkles,
      tab: 'screening',
    },
    {
      label: t.desktop.kpiTotalEmployees,
      value: String(metrics.totalEmployees),
      sub: `${metrics.hiredCount} ${t.desktop.kpiHiredCount}`,
      icon: Users,
      tab: 'employees',
    },
    {
      label: t.desktop.kpiAvgPerformance,
      value: metrics.avgPerf > 0 ? `${metrics.avgPerf} / 5` : '—',
      sub: `${metrics.promoReadyCount} ${t.desktop.kpiPromoReady}`,
      icon: Award,
      tab: 'performance',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.navDashboard}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {company?.name ? `${company.name} · ${t.desktop.companyPortal}` : t.desktop.companyPortal}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {(employees.length > 0 || applications.length > 0) && (
            <button
              type="button"
              onClick={() => {
                if (employees.length > 0) {
                  exportEmployeesToCsv(employees, reviews, lang);
                } else {
                  exportApplicationsToCsv(applications, jobs, lang);
                }
              }}
              className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {lang === 'ar'
                ? 'تصدير Excel'
                : lang === 'tr'
                  ? 'Excel Dışa Aktar'
                  : 'Export Excel'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('jobs')}
            className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {t.desktop.createNewJob}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('screening')}
            className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {t.desktop.openScreening}
          </button>
        </div>
      </div>

      {/* Empty Workspace Quick Demo CTA */}
      {isEmptyWorkspace && (
        <div
          className="hr-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--brand-primary-soft)' }}
        >
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 mt-0.5 shrink-0" style={{ color: 'var(--brand-primary)' }} />
            <p className="text-xs sm:text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              {t.desktop.emptyWorkspaceCta}
            </p>
          </div>
          <button
            type="button"
            disabled={loadingDemo}
            onClick={handleQuickDemo}
            className="hr-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            {loadingDemo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loadingDemo ? t.desktop.loadingDemoData : t.desktop.loadDemoData}
          </button>
        </div>
      )}

      {demoError && (
        <div
          className="px-4 py-3 rounded-xl text-xs font-medium"
          style={{ backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger-text)' }}
        >
          {demoError}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="hr-card p-5 flex items-start justify-between gap-3 text-start transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="space-y-1">
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {item.label}
                </p>
                <p className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
                  {item.value}
                </p>
                <p className="text-[11px] font-medium" style={{ color: 'var(--brand-accent)' }}>
                  {item.sub}
                </p>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--brand-primary-soft)',
                  color: 'var(--brand-primary)',
                }}
              >
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* 2x2 Interactive Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Hiring Pipeline Donut */}
        <div className="hr-card p-6 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <PieChartIcon className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
            {t.desktop.chartStageFunnel}
          </h2>

          {stageData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Briefcase className="w-7 h-7 opacity-40" />
              {t.common.noDataYet}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="h-56 w-full sm:w-1/2" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stageData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {stageData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full sm:w-1/2 space-y-2">
                {stageData.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-xs"
                    style={{ backgroundColor: 'var(--bg-app)' }}
                  >
                    <span className="inline-flex items-center gap-2 font-medium" style={{ color: 'var(--text-primary)' }}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      {entry.name}
                    </span>
                    <span className="font-bold" style={{ color: 'var(--brand-primary)' }}>
                      {entry.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chart 2: AI Match Score Distribution */}
        <div className="hr-card p-6 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <BarChart3 className="w-4 h-4" style={{ color: 'var(--brand-primary)' }} />
            {t.desktop.chartScoreDist}
          </h2>

          {scoreDistributionData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Sparkles className="w-7 h-7 opacity-40" />
              {t.common.noDataYet}
            </div>
          ) : (
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scoreDistributionData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="range" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name={t.desktop.kpiTotalApps} radius={[8, 8, 0, 0]} maxBarSize={46}>
                    {scoreDistributionData.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={idx === 3 ? 'var(--chart-4)' : idx === 2 ? 'var(--chart-2)' : 'var(--chart-1)'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 3: Department Performance Avg */}
        <div className="hr-card p-6 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <TrendingUp className="w-4 h-4" style={{ color: 'var(--chart-4)' }} />
            {t.desktop.chartDeptPerf}
          </h2>

          {deptPerformanceData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Award className="w-7 h-7 opacity-40" />
              {t.common.noDataYet}
            </div>
          ) : (
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptPerformanceData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="department" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="avgScore"
                    name={t.desktop.kpiAvgPerformance}
                    fill="var(--chart-2)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={46}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 4: Company-Wide Competency Profile Radar */}
        <div className="hr-card p-6 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Award className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
            {t.desktop.chartTeamCompetency}
          </h2>

          {competencyRadarData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Users className="w-7 h-7 opacity-40" />
              {t.common.noDataYet}
            </div>
          ) : (
            <div className="h-56 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={competencyRadarData}>
                  <PolarGrid stroke="var(--border-subtle)" />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 5]}
                    tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                  />
                  <Radar
                    name={company?.name || 'Team'}
                    dataKey="score"
                    stroke="var(--chart-1)"
                    fill="var(--chart-2)"
                    fillOpacity={0.34}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Top Ranked Candidates */}
      <div className="hr-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.recentAppsTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('screening')}
            className="text-xs font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--brand-accent)' }}
          >
            {t.common.view} →
          </button>
        </div>

        {topCandidates.length === 0 ? (
          <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
            {t.common.noDataYet}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {topCandidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => onNavigate('screening')}
                className="p-3.5 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {cand.candidate_name}
                  </p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {cand.jobs?.title || cand.candidate_email}
                  </p>
                </div>

                <span
                  className="px-2.5 py-1 rounded-lg text-xs font-bold shrink-0"
                  style={{
                    backgroundColor:
                      cand.ai_score !== null ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                    color:
                      cand.ai_score !== null ? 'var(--brand-primary)' : 'var(--text-muted)',
                  }}
                >
                  {cand.ai_score !== null ? `${cand.ai_score}%` : '—'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
