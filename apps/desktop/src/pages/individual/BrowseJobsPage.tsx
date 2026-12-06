import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileUp,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  extractTextFromPdf,
  getLegalLabels,
  getSupabaseClient,
  isSupabaseConfigured,
  LegalModal,
  PUBLIC_DEMO_COMPANY,
  PUBLIC_DEMO_JOBS,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  useI18n,
  WEB_APP_URL,
  type Company,
  type Job,
  type LegalDocType,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';
import { appendDemoMyApplication, getDemoMyApplications } from './MyApplicationsPage';

export const BrowseJobsPage: React.FC = () => {
  const { t, lang } = useI18n();
  const legal = getLegalLabels(lang);
  const { profile, isDemoSession } = useWorkspace();
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [acceptedLegal, setAcceptedLegal] = useState(false);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [companyQuery, setCompanyQuery] = useState('');
  const [jobQuery, setJobQuery] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  // Quick Apply Modal state
  const [applyingJob, setApplyingJob] = useState<Job | null>(null);
  const [modalOpenedAt, setModalOpenedAt] = useState<number>(0);
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [parsingPdf, setParsingPdf] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState(false);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    const supabase = getSupabaseClient();
    if (isDemoSession || !supabase) {
      setCompanies([PUBLIC_DEMO_COMPANY]);
      setJobs(PUBLIC_DEMO_JOBS);
      setAppliedJobIds(
        new Set(getDemoMyApplications().map((a) => a.job_id).filter((x): x is string => Boolean(x)))
      );
      setLoading(false);
      return;
    }

    try {
      const [jobsRes, compRes, myAppsRes] = await Promise.all([
        supabase
          .from('jobs')
          .select('*, companies(id, name, slug, industry)')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
        supabase
          .from('companies')
          .select('id, name, slug, industry, website, created_at')
          .order('created_at', { ascending: false }),
        profile?.email
          ? supabase.rpc('get_my_applications')
          : Promise.resolve({ data: [], error: null }),
      ]);

      if (jobsRes.error) throw jobsRes.error;
      if (compRes.error) throw compRes.error;

      setJobs((jobsRes.data as Job[]) || []);
      setCompanies((compRes.data as Company[]) || []);
      if (!myAppsRes.error && Array.isArray(myAppsRes.data)) {
        setAppliedJobIds(
          new Set(
            myAppsRes.data
              .map((r: { job_id?: string | null }) => r.job_id)
              .filter((x): x is string => Boolean(x))
          )
        );
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setLoading(false);
    }
  }, [isDemoSession, profile?.email, t.common.errorOccurred]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (!applyingJob) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) setApplyingJob(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyingJob, submitting]);

  const jobCountByCompany = useMemo(() => {
    const counts = new Map<string, number>();
    for (const j of jobs) {
      counts.set(j.company_id, (counts.get(j.company_id) || 0) + 1);
    }
    return counts;
  }, [jobs]);

  const filteredCompanies = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    return companies.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.industry || '').toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
      );
    });
  }, [companies, companyQuery]);

  const matchingCompanyIds = useMemo(() => {
    const q = companyQuery.trim().toLowerCase();
    if (!q) return null;
    return new Set(filteredCompanies.map((c) => c.id));
  }, [companyQuery, filteredCompanies]);

  const departments = useMemo(() => {
    const set = new Set(jobs.map((j) => j.department).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const jq = jobQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (selectedCompanyId !== 'ALL' && job.company_id !== selectedCompanyId) return false;
      if (matchingCompanyIds && !matchingCompanyIds.has(job.company_id)) return false;
      if (selectedDept !== 'ALL' && job.department !== selectedDept) return false;
      if (!jq) return true;
      return (
        job.title.toLowerCase().includes(jq) ||
        job.department.toLowerCase().includes(jq) ||
        job.location.toLowerCase().includes(jq) ||
        (job.companies?.name || '').toLowerCase().includes(jq) ||
        job.description.toLowerCase().includes(jq)
      );
    });
  }, [jobs, selectedCompanyId, matchingCompanyIds, selectedDept, jobQuery]);

  function openApplyModal(job: Job) {
    setApplyingJob(job);
    setModalOpenedAt(Date.now());
    setCandidateName(profile?.full_name || '');
    setCandidateEmail(profile?.email || '');
    setCandidatePhone('');
    setCvFile(null);
    setCvText('');
    setCoverNote('');
    setApplyError('');
    setApplySuccess(false);
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvFile(file);
    setParsingPdf(true);
    setApplyError('');
    try {
      const extracted = await extractTextFromPdf(file);
      if (extracted) {
        setCvText(extracted);
      }
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Could not extract text from PDF.');
    } finally {
      setParsingPdf(false);
    }
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!applyingJob) return;

    const trimmedCv = cvText.trim();
    if (!candidateName.trim() || !candidateEmail.trim() || (!trimmedCv && !cvFile)) {
      setApplyError(t.web.validationRequiredFields);
      return;
    }

    setSubmitting(true);
    setApplyError('');

    try {
      if (isDemoSession || !isSupabaseConfigured()) {
        await new Promise((r) => setTimeout(r, 350));
        const targetComp =
          applyingJob.companies || companies.find((c) => c.id === applyingJob.company_id);
        appendDemoMyApplication({
          id: `demo-my-app-${Date.now()}`,
          job_id: applyingJob.id,
          status: 'new',
          ai_score: null,
          created_at: new Date().toISOString(),
          jobs: {
            id: applyingJob.id,
            title: applyingJob.title,
            department: applyingJob.department,
          },
          companies: targetComp
            ? { id: targetComp.id, name: targetComp.name, slug: targetComp.slug }
            : null,
        });
        setAppliedJobIds((prev) => new Set([...prev, applyingJob.id]));
        setApplySuccess(true);
        return;
      }

      const supabase = getSupabaseClient();
      const { data: sessData } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
      const authToken = sessData.session?.access_token || SUPABASE_ANON_KEY;

      const elapsedMs = Math.max(0, Date.now() - modalOpenedAt);
      const formData = new FormData();
      formData.append('company_id', applyingJob.company_id);
      formData.append('job_id', applyingJob.id);
      formData.append('candidate_name', candidateName.trim());
      formData.append('candidate_email', candidateEmail.trim().toLowerCase());
      formData.append('candidate_phone', candidatePhone.trim());
      formData.append('cv_text', trimmedCv || `PDF Resume uploaded: ${cvFile?.name || 'resume.pdf'}`);
      formData.append('cover_note', coverNote.trim());
      formData.append('website_hp', '');
      formData.append('submitted_after_ms', String(elapsedMs));
      if (cvFile) {
        formData.append('cv_file', cvFile);
      }

      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-application`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });

      const body = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        if (res.status === 429 || body.error === 'RATE_LIMIT_EXCEEDED') {
          throw new Error(t.web.rateLimitExceeded);
        }
        throw new Error(body.message || body.error || t.common.errorOccurred);
      }

      setAppliedJobIds((prev) => new Set([...prev, applyingJob.id]));
      setApplySuccess(true);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 text-start">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.browseJobsTitle}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.browseJobsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDirectory}
          disabled={loading}
          className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t.common.refresh}
        </button>
      </div>

      {loadError && (
        <div
          className="px-4 py-3 rounded-xl text-xs font-medium"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            color: 'var(--status-danger-text)',
          }}
        >
          {loadError}
        </div>
      )}

      {/* Search Bars: Companies + Jobs */}
      <section className="hr-card p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.searchCompaniesLabel}
            </label>
            <div className="relative">
              <Building2
                className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={companyQuery}
                onChange={(e) => {
                  setCompanyQuery(e.target.value);
                  setSelectedCompanyId('ALL');
                }}
                placeholder={t.desktop.searchCompaniesPlaceholder}
                className="hr-input w-full ps-10 pe-4 py-2.5 text-sm text-start"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.searchJobsLabel}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={jobQuery}
                onChange={(e) => setJobQuery(e.target.value)}
                placeholder={t.desktop.searchJobsPlaceholder}
                className="hr-input w-full ps-10 pe-4 py-2.5 text-sm text-start"
              />
            </div>
          </div>
        </div>

        {/* Companies Directory Pills / Cards */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.matchingCompanies} ({filteredCompanies.length})
            </span>
            {selectedCompanyId !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedCompanyId('ALL')}
                className="text-xs font-semibold cursor-pointer hover:underline"
                style={{ color: 'var(--brand-primary)' }}
              >
                {t.desktop.allCompanies}
              </button>
            )}
          </div>

          {filteredCompanies.length === 0 ? (
            <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
              {t.desktop.noCompaniesFound}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedCompanyId('ALL')}
                className="px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor:
                    selectedCompanyId === 'ALL' ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                  borderColor:
                    selectedCompanyId === 'ALL' ? 'var(--brand-primary)' : 'var(--border-subtle)',
                  color:
                    selectedCompanyId === 'ALL' ? 'var(--brand-primary)' : 'var(--text-secondary)',
                }}
              >
                {t.desktop.allCompanies} ({jobs.length})
              </button>

              {filteredCompanies.map((comp) => {
                const active = selectedCompanyId === comp.id;
                const count = jobCountByCompany.get(comp.id) || 0;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setSelectedCompanyId(active ? 'ALL' : comp.id)}
                    className="px-3.5 py-2 rounded-xl border text-start transition-all cursor-pointer flex items-center gap-2.5"
                    style={{
                      backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                      borderColor: active ? 'var(--brand-primary)' : 'var(--border-subtle)',
                    }}
                  >
                    <Building2
                      className="w-3.5 h-3.5 shrink-0"
                      style={{
                        color: active ? 'var(--brand-primary)' : 'var(--text-muted)',
                      }}
                    />
                    <div className="min-w-0">
                      <div
                        className="text-xs font-semibold truncate max-w-[200px]"
                        style={{
                          color: active ? 'var(--brand-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {comp.name}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {comp.industry ? `${comp.industry} · ` : ''}
                        {count} {t.desktop.openRolesCount}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Department Filter Pills */}
        {departments.length > 1 && (
          <div
            className="flex flex-wrap gap-1.5 pt-3 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {departments.map((dept) => {
              const active = selectedDept === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--brand-primary)' : 'var(--bg-app)',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {dept === 'ALL' ? t.common.all : dept}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Latest Published Jobs List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.latestJobsTitle} ({filteredJobs.length})
          </h2>
        </div>

        {loading ? (
          <div className="hr-card p-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--brand-primary)' }} />
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="hr-card p-12 text-center space-y-2">
            <Briefcase className="w-8 h-8 mx-auto" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.noJobsFound}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredJobs.map((job) => {
              const comp =
                job.companies || companies.find((c) => c.id === job.company_id);
              const companySlug = comp?.slug || 'company';
              return (
                <article
                  key={job.id}
                  className="hr-card p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <h3
                          className="text-base font-bold truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {job.title}
                        </h3>
                        <div
                          className="flex flex-wrap items-center gap-2 text-xs font-medium"
                          style={{ color: 'var(--brand-primary)' }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" />
                            {comp?.name || 'Company'}
                          </span>
                          {comp?.industry && (
                            <span style={{ color: 'var(--text-muted)' }}>· {comp.industry}</span>
                          )}
                        </div>
                      </div>

                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
                        style={{
                          backgroundColor: 'var(--brand-primary-soft)',
                          color: 'var(--brand-primary)',
                        }}
                      >
                        {job.department}
                      </span>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-3 text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {job.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {job.employment_type}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {new Date(job.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    {job.description && (
                      <p
                        className="text-xs leading-relaxed line-clamp-3"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {job.description}
                      </p>
                    )}

                    {job.requirements && (
                      <p
                        className="text-[11px] leading-relaxed line-clamp-2"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {job.requirements}
                      </p>
                    )}
                  </div>

                  <div
                    className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <button
                      type="button"
                      onClick={() => openApplyModal(job)}
                      className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {appliedJobIds.has(job.id)
                        ? t.desktop.alreadyAppliedBadge
                        : t.desktop.applyNowBtn}
                    </button>

                    <a
                      href={`${WEB_APP_URL}/apply/${companySlug}/${job.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t.desktop.openExternalApply}
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* In-App Quick Apply Modal */}
      {applyingJob && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setApplyingJob(null);
          }}
        >
          <div className="hr-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.desktop.quickApplyTitle}: {applyingJob.title}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {applyingJob.companies?.name ||
                    companies.find((c) => c.id === applyingJob.company_id)?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="hr-btn-secondary p-1.5 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {applySuccess ? (
              <div className="py-6 text-center space-y-4">
                <CheckCircle2
                  className="w-11 h-11 mx-auto"
                  style={{ color: 'var(--status-success-text)' }}
                />
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  {t.desktop.quickApplySuccess}
                </p>
                <button
                  type="button"
                  onClick={() => setApplyingJob(null)}
                  className="hr-btn-primary px-6 py-2 text-xs cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {t.web.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                      className="hr-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {t.web.email}
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={candidateEmail}
                      onChange={(e) => setCandidateEmail(e.target.value)}
                      className="hr-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.web.phone}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={candidatePhone}
                    onChange={(e) => setCandidatePhone(e.target.value)}
                    placeholder="+966 5X XXX XXXX"
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.common.uploadPdf}
                  </label>
                  <label
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-dashed cursor-pointer text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-app)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <FileUp className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-primary)' }} />
                      {parsingPdf
                        ? t.common.extractingPdf
                        : cvFile
                          ? cvFile.name
                          : t.common.uploadPdf}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.common.pasteCvFallback}
                  </label>
                  <textarea
                    rows={5}
                    value={cvText}
                    onChange={(e) => setCvText(e.target.value)}
                    placeholder={t.common.pasteCvFallback}
                    className="hr-input w-full px-3 py-2 text-xs leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.web.coverNote}
                  </label>
                  <textarea
                    rows={2}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder={t.web.coverNote}
                    className="hr-input w-full px-3 py-2 text-xs"
                  />
                </div>

                {applyError && (
                  <div
                    className="px-3.5 py-2.5 rounded-xl text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--status-danger-bg)',
                      color: 'var(--status-danger-text)',
                    }}
                  >
                    {applyError}
                  </div>
                )}

                <label
                  className="flex items-start gap-2.5 text-xs leading-relaxed cursor-pointer p-3 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--bg-app)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <input
                    type="checkbox"
                    required
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[var(--brand-primary)] shrink-0 cursor-pointer"
                  />
                  <span>
                    {legal.applyConsentNotice}{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('privacy')}
                      className="underline font-semibold cursor-pointer"
                      style={{ color: 'var(--brand-primary)' }}
                    >
                      {legal.switchToPrivacy}
                    </button>{' '}
                    {legal.andWord}{' '}
                    <button
                      type="button"
                      onClick={() => setLegalDoc('terms')}
                      className="underline font-semibold cursor-pointer"
                      style={{ color: 'var(--brand-primary)' }}
                    >
                      {legal.switchToTerms}
                    </button>
                    .
                  </span>
                </label>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setApplyingJob(null)}
                    className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || parsingPdf}
                    className="hr-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    {submitting ? t.web.submitting : t.desktop.quickApplySubmit}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <LegalModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={(next) => setLegalDoc(next)}
      />
    </div>
  );
};
