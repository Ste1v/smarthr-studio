import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, Clock, MapPin, Search } from 'lucide-react';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  PUBLIC_DEMO_COMPANY,
  PUBLIC_DEMO_JOBS,
  useI18n,
  type Company,
  type Job,
} from '@smarthr/shared';

export const JobBoardPage: React.FC = () => {
  const { t } = useI18n();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  useEffect(() => {
    let mounted = true;
    async function loadJobs() {
      setLoading(true);
      const supabase = getSupabaseClient();
      if (!supabase) {
        if (mounted) {
          setCompanies([PUBLIC_DEMO_COMPANY]);
          setJobs(PUBLIC_DEMO_JOBS);
          setLoading(false);
        }
        return;
      }

      const [jobsRes, compRes] = await Promise.all([
        supabase
          .from('jobs')
          .select('*, companies(id, name, slug, industry)')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .range(0, 99),
        supabase
          .from('companies')
          .select('id, name, slug, industry, website, created_at')
          .order('created_at', { ascending: false })
          .range(0, 99),
      ]);

      if (mounted) {
        if (jobsRes.error) {
          console.error('Failed to fetch jobs:', jobsRes.error);
          setJobs([]);
        } else {
          setJobs((jobsRes.data as Job[]) || []);
        }
        setCompanies((compRes.data as Company[]) || []);
        setLoading(false);
      }
    }
    loadJobs();
    return () => {
      mounted = false;
    };
  }, []);

  const departments = useMemo(() => {
    const set = new Set(jobs.map((j) => j.department).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [jobs]);

  const activeCompanies = useMemo(() => {
    const counts = new Map<string, number>();
    jobs.forEach((j) => counts.set(j.company_id, (counts.get(j.company_id) || 0) + 1));
    return companies
      .filter((c) => (counts.get(c.id) || 0) > 0)
      .map((c) => ({ ...c, count: counts.get(c.id) || 0 }));
  }, [companies, jobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (selectedCompanyId !== 'ALL' && job.company_id !== selectedCompanyId) return false;
      if (selectedDept !== 'ALL' && job.department !== selectedDept) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        (job.companies?.name || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, query, selectedCompanyId, selectedDept]);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8 text-start">
      {!isSupabaseConfigured() && (
        <div
          className="px-4 py-3 rounded-xl text-xs font-medium border"
          style={{
            backgroundColor: 'var(--status-info-bg)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--status-info-text)',
          }}
        >
          {t.common.demoModeBanner}
        </div>
      )}

      <div className="hr-animate-in space-y-2">
        <h1
          className="text-3xl font-bold ltr:tracking-tight rtl:tracking-normal rtl:leading-[1.3]"
          style={{ color: 'var(--text-primary)' }}
        >
          {t.web.jobBoardTitle}
        </h1>
        <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          {t.web.jobBoardSubtitle}
        </p>
      </div>

      {/* Search, Companies & Department Filter */}
      <div className="hr-card hr-animate-in hr-stagger-1 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.web.searchJobsPlaceholder}
              className="hr-input w-full ps-10 pe-4 py-2.5 text-sm text-start"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {departments.map((dept) => {
              const active = selectedDept === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className="px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: active ? 'var(--brand-primary)' : 'var(--bg-app)',
                    color: active ? 'var(--brand-on-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {dept === 'ALL' ? t.common.all : dept}
                </button>
              );
            })}
          </div>
        </div>

        {activeCompanies.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setSelectedCompanyId('ALL')}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: selectedCompanyId === 'ALL' ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                color: selectedCompanyId === 'ALL' ? 'var(--brand-primary)' : 'var(--text-secondary)',
              }}
            >
              {t.desktop.allCompanies} ({jobs.length})
            </button>
            {activeCompanies.map((c) => {
              const active = selectedCompanyId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCompanyId(active ? 'ALL' : c.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                    color: active ? 'var(--brand-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{c.name}</span>
                  <span className="opacity-70">({c.count})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Job Cards */}
      {loading ? (
        <div className="hr-card p-12 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
          {t.common.loading}
        </div>
      ) : filtered.length === 0 ? (
        <div className="hr-card p-12 text-center space-y-2">
          <Briefcase className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.web.noJobsFound}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((job) => {
            const slug = job.companies?.slug || 'novatech-labs';
            return (
              <article
                key={job.id}
                className="hr-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-start"
              >
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: 'var(--brand-primary-soft)',
                        color: 'var(--brand-primary)',
                      }}
                    >
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{job.companies?.name || 'SmartHR Partner'}</span>
                    </span>
                    <span
                      className="px-2.5 py-1 rounded-lg"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {job.department}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {job.title}
                  </h2>

                  <p className="text-sm line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {job.description}
                  </p>

                  <div
                    className="flex flex-wrap items-center gap-4 text-xs pt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{job.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{job.employment_type}</span>
                    </span>
                  </div>
                </div>

                <Link
                  to={`/apply/${slug}/${job.id}`}
                  className="hr-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm shrink-0 w-full sm:w-auto"
                >
                  <span>{t.web.applyNow}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180 shrink-0" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
