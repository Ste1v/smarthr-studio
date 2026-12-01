import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, Clock, MapPin, Search } from 'lucide-react';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  PUBLIC_DEMO_JOBS,
  useI18n,
  type Job,
} from '@smarthr/shared';

export const JobBoardPage: React.FC = () => {
  const { t } = useI18n();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  useEffect(() => {
    let mounted = true;
    async function loadJobs() {
      setLoading(true);
      const supabase = getSupabaseClient();
      if (!supabase) {
        if (mounted) {
          setJobs(PUBLIC_DEMO_JOBS);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('jobs')
        .select('*, companies(id, name, slug, industry)')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (mounted) {
        if (error) {
          console.error('Failed to fetch jobs:', error);
          setJobs([]);
        } else {
          setJobs((data as Job[]) || []);
        }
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (selectedDept !== 'ALL' && job.department !== selectedDept) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        (job.companies?.name || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, query, selectedDept]);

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

      <div className="space-y-2">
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

      {/* Search & Department Filter */}
      <div className="hr-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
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
