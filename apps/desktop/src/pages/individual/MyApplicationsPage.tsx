import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Building2, CheckCircle2, Clock, Loader2, RefreshCw, Sparkles, Star, XCircle } from 'lucide-react';
import { getSupabaseClient, useI18n, type ApplicationStatus } from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

export const DEMO_MY_APPLICATIONS_KEY = 'smarthr_demo_my_applications_v1';

export interface MyApplicationRow {
  id: string;
  job_id?: string | null;
  status: ApplicationStatus;
  ai_score: number | null;
  created_at: string;
  jobs?: { id: string; title: string; department: string } | null;
  companies?: { id: string; name: string; slug: string } | null;
}

export function getDemoMyApplications(): MyApplicationRow[] {
  try {
    const raw = localStorage.getItem(DEMO_MY_APPLICATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MyApplicationRow[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage read error
  }
  const seed: MyApplicationRow[] = [
    {
      id: 'demo-my-app-1',
      job_id: 'demo-job-001',
      status: 'reviewed',
      ai_score: 91,
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      jobs: { id: 'demo-job-001', title: 'Senior Frontend Engineer (React & TypeScript)', department: 'Engineering' },
      companies: { id: 'demo-company-001', name: 'NovaTech Labs', slug: 'novatech-labs' },
    },
    {
      id: 'demo-my-app-2',
      job_id: 'demo-job-002',
      status: 'shortlisted',
      ai_score: 88,
      created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      jobs: { id: 'demo-job-002', title: 'Product Designer (Design Systems)', department: 'Design' },
      companies: { id: 'demo-company-001', name: 'NovaTech Labs', slug: 'novatech-labs' },
    },
  ];
  try {
    localStorage.setItem(DEMO_MY_APPLICATIONS_KEY, JSON.stringify(seed));
  } catch {
    // Ignore storage write error
  }
  return seed;
}

export function appendDemoMyApplication(row: MyApplicationRow): void {
  const existing = getDemoMyApplications();
  const next = [row, ...existing.filter((r) => r.job_id !== row.job_id)];
  try {
    localStorage.setItem(DEMO_MY_APPLICATIONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write error
  }
}

export const MyApplicationsPage: React.FC = () => {
  const { t } = useI18n();
  const { profile, isDemoSession } = useWorkspace();
  const [rows, setRows] = useState<MyApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');

    const supabase = getSupabaseClient();
    if (isDemoSession || !supabase || !profile?.email) {
      setRows(getDemoMyApplications());
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.rpc('get_my_applications');

      if (error) throw error;
      const mapped: MyApplicationRow[] = Array.isArray(data)
        ? data.map(
            (r: {
              id: string;
              job_id?: string | null;
              company_id?: string;
              status: ApplicationStatus;
              ai_score: number | null;
              created_at: string;
              job_title?: string | null;
              job_department?: string | null;
              company_name?: string | null;
            }) => ({
              id: r.id,
              job_id: r.job_id ?? null,
              status: r.status,
              ai_score: r.ai_score ?? null,
              created_at: r.created_at,
              jobs: r.job_title
                ? {
                    id: r.job_id || r.id,
                    title: r.job_title,
                    department: r.job_department || '',
                  }
                : null,
              companies: r.company_name
                ? {
                    id: r.company_id || '',
                    name: r.company_name,
                    slug: '',
                  }
                : null,
            })
          )
        : [];
      setRows(mapped);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setLoading(false);
    }
  }, [isDemoSession, profile?.email, t.common.errorOccurred]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  function statusBadge(status: ApplicationStatus) {
    switch (status) {
      case 'hired':
        return { label: t.desktop.statusHired, bg: 'var(--status-success-bg)', color: 'var(--status-success-text)', Icon: CheckCircle2 };
      case 'shortlisted':
        return { label: t.desktop.appStatusUnderReview, bg: 'var(--brand-primary-soft)', color: 'var(--brand-primary)', Icon: Star };
      case 'reviewed':
        return { label: t.desktop.appStatusReviewed, bg: 'var(--status-info-bg)', color: 'var(--status-info-text)', Icon: Sparkles };
      case 'rejected':
        return { label: t.desktop.statusRejected, bg: 'var(--status-danger-bg)', color: 'var(--status-danger-text)', Icon: XCircle };
      default:
        return { label: t.desktop.appStatusApplied, bg: 'var(--bg-app)', color: 'var(--text-secondary)', Icon: Clock };
    }
  }

  return (
    <div className="space-y-6 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.navMyApplications}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.myApplicationsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={loadApplications}
          disabled={loading}
          className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t.common.refresh}
        </button>
      </div>

      {errorMsg && (
        <div
          className="px-4 py-3 rounded-xl text-xs font-medium"
          style={{ backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger-text)' }}
        >
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="hr-card p-12 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--brand-primary)' }} />
        </div>
      ) : rows.length === 0 ? (
        <div className="hr-card p-12 text-center space-y-2">
          <Briefcase className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.noSubmittedApplications}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {rows.map((row) => {
            const st = statusBadge(row.status);
            const StatusIcon = st.Icon;
            return (
              <div
                key={row.id}
                className="hr-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                    {row.jobs?.title || t.web.generalApplication}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--brand-primary)' }}>
                      <Building2 className="w-3.5 h-3.5" />
                      {row.companies?.name || 'SmartHR Partner'}
                    </span>
                    {row.jobs?.department && <span>· {row.jobs.department}</span>}
                    <span style={{ color: 'var(--text-muted)' }}>
                      · {new Date(row.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {row.ai_score !== null && (
                    <span
                      className="px-3 py-1 rounded-full text-xs font-bold"
                      style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                    >
                      {t.desktop.aiMatchScore}: {row.ai_score}%
                    </span>
                  )}
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                    style={{ backgroundColor: st.bg, color: st.color }}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    {st.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
