import React, { useMemo } from 'react';
import {
  Award,
  Briefcase,
  FileCheck2,
  PlusCircle,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { t } = useI18n();
  const { company, jobs, applications, employees, reviews } = useWorkspace();

  const metrics = useMemo(() => {
    const scored = applications.filter((a) => a.ai_score !== null);
    const avgMatch =
      scored.length > 0
        ? Math.round(scored.reduce((sum, a) => sum + (a.ai_score || 0), 0) / scored.length)
        : 0;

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
      avgMatch,
      totalEmployees: employees.length,
      avgPerf,
    };
  }, [applications, employees, reviews]);

  const chartData = useMemo(() => {
    return jobs.slice(0, 6).map((job) => {
      const jobApps = applications.filter((a) => a.job_id === job.id);
      const scored = jobApps.filter((a) => a.ai_score !== null);
      const avg =
        scored.length > 0
          ? Math.round(scored.reduce((s, a) => s + (a.ai_score || 0), 0) / scored.length)
          : 0;
      return {
        name: job.title.length > 18 ? `${job.title.slice(0, 18)}…` : job.title,
        applications: jobApps.length,
        avgScore: avg,
      };
    });
  }, [jobs, applications]);

  const topCandidates = useMemo(() => {
    return [...applications]
      .sort((a, b) => (b.ai_score ?? -1) - (a.ai_score ?? -1))
      .slice(0, 4);
  }, [applications]);

  const kpis = [
    {
      label: t.desktop.kpiTotalApps,
      value: String(metrics.totalApps),
      icon: FileCheck2,
    },
    {
      label: t.desktop.kpiAvgMatch,
      value: metrics.avgMatch > 0 ? `${metrics.avgMatch}%` : '—',
      icon: Sparkles,
    },
    {
      label: t.desktop.kpiTotalEmployees,
      value: String(metrics.totalEmployees),
      icon: Users,
    },
    {
      label: t.desktop.kpiAvgPerformance,
      value: metrics.avgPerf > 0 ? `${metrics.avgPerf} / 5` : '—',
      icon: Award,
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
            {company?.name} · {t.desktop.companyPortal}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="hr-card p-5 flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {item.label}
                </p>
                <p className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
                  {item.value}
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
            </div>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart Card */}
        <div className="hr-card p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <TrendingUp className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
              {t.desktop.chartPipelineTitle}
            </h2>
          </div>

          {chartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Briefcase className="w-7 h-7 opacity-40" />
              {t.common.noDataYet}
            </div>
          ) : (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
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
                    name={t.desktop.aiMatchScore}
                    fill="var(--chart-1)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={42}
                  />
                  <Bar
                    dataKey="applications"
                    name={t.desktop.kpiTotalApps}
                    fill="var(--chart-2)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Ranked Candidates */}
        <div className="hr-card p-6 space-y-4">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.recentAppsTitle}
          </h2>

          {topCandidates.length === 0 ? (
            <p className="text-xs py-10 text-center" style={{ color: 'var(--text-muted)' }}>
              {t.common.noDataYet}
            </p>
          ) : (
            <div className="space-y-3">
              {topCandidates.map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => onNavigate('screening')}
                  className="w-full p-3.5 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer"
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
    </div>
  );
};
