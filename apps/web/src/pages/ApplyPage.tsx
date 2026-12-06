import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Loader2,
  MapPin,
  Upload,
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
  type Company,
  type Job,
  type LegalDocType,
} from '@smarthr/shared';

export const ApplyPage: React.FC = () => {
  const { companySlug, jobId } = useParams<{ companySlug: string; jobId?: string }>();
  const { t, lang } = useI18n();
  const legal = getLegalLabels(lang);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  const [company, setCompany] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedJobId, setSelectedJobId] = useState<string>(jobId || '');
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState('');
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'extracting' | 'done' | 'error'>('idle');

  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const loadedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    let mounted = true;

    async function loadPortal() {
      setLoading(true);
      const supabase = getSupabaseClient();

      if (!supabase) {
        if (mounted) {
          if (!companySlug || companySlug === PUBLIC_DEMO_COMPANY.slug) {
            setCompany(PUBLIC_DEMO_COMPANY);
            setJobs(PUBLIC_DEMO_JOBS);
            if (jobId) setSelectedJobId(jobId);
          } else {
            setCompany(null);
            setJobs([]);
          }
          setLoading(false);
        }
        return;
      }

      const { data: compData, error: compErr } = await supabase
        .from('companies')
        .select('*')
        .eq('slug', companySlug)
        .maybeSingle();

      if (!mounted) return;

      if (compErr || !compData) {
        setCompany(null);
        setJobs([]);
        setLoading(false);
        return;
      }

      setCompany(compData as Company);

      const { data: jobsData } = await supabase
        .from('jobs')
        .select('*')
        .eq('company_id', compData.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (mounted) {
        const list = (jobsData as Job[]) || [];
        setJobs(list);
        if (jobId && list.some((j) => j.id === jobId)) {
          setSelectedJobId(jobId);
        } else if (list.length > 0 && !jobId) {
          setSelectedJobId(list[0].id);
        }
        setLoading(false);
      }
    }

    loadPortal();
    return () => {
      mounted = false;
    };
  }, [companySlug, jobId]);

  const activeJob = jobs.find((j) => j.id === selectedJobId) || null;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMsg(t.common.invalidPdfFile);
      e.target.value = '';
      return;
    }

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg(t.common.fileTooLarge);
      e.target.value = '';
      return;
    }

    setCvFile(file);
    setPdfStatus('extracting');
    setErrorMsg('');

    try {
      const extracted = await extractTextFromPdf(file);
      if (extracted) {
        setCvText(extracted);
        setPdfStatus('done');
      } else {
        setPdfStatus('error');
      }
    } catch {
      setPdfStatus('error');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!company) return;

    if (!candidateName.trim() || !candidateEmail.trim() || !cvText.trim()) {
      setErrorMsg(t.web.validationRequiredFields);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const supabase = getSupabaseClient();
      if (!supabase) {
        // Local demo mode: store submission in localStorage so user sees confirmation
        const key = 'smarthr_web_demo_submissions';
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.unshift({
          id: `demo-sub-${Date.now()}`,
          company_id: company.id,
          job_id: selectedJobId || null,
          candidate_name: candidateName.trim(),
          candidate_email: candidateEmail.trim(),
          cv_filename: cvFile?.name || 'pasted-cv.txt',
          cv_text: cvText.trim(),
          created_at: new Date().toISOString(),
        });
        localStorage.setItem(key, JSON.stringify(existing));
        setSubmitted(true);
        return;
      }

      const formData = new FormData();
      formData.append('company_id', company.id);
      if (selectedJobId) {
        formData.append('job_id', selectedJobId);
      }
      formData.append('candidate_name', candidateName.trim());
      formData.append('candidate_email', candidateEmail.trim());
      formData.append('candidate_phone', candidatePhone.trim());
      formData.append('cv_text', cvText.trim());
      formData.append('cover_note', coverNote.trim());
      formData.append('website_hp', websiteHp);
      formData.append('submitted_after_ms', String(Date.now() - loadedAtRef.current));
      if (cvFile) {
        formData.append('cv_file', cvFile, cvFile.name);
      }

      const { data: sessData } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const authToken = sessData.session?.access_token || SUPABASE_ANON_KEY;

      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-application`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });

      const resJson = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (res.status === 429 || resJson.error === 'RATE_LIMIT_EXCEEDED') {
        throw new Error(t.web.rateLimitExceeded);
      }

      if (!res.ok) {
        throw new Error(resJson.message || resJson.error || t.web.submitFailed);
      }

      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.web.submitFailed);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Loader2 className="w-7 h-7 animate-spin mx-auto" style={{ color: 'var(--brand-primary)' }} />
      </main>
    );
  }

  if (!company) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="hr-card p-10 space-y-4">
          <Building2 className="w-10 h-10 mx-auto opacity-40" />
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.web.companyNotFound}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.web.companyNotFoundDesc}
          </p>
          <Link to="/jobs" className="hr-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm">
            {t.web.browseJobs}
          </Link>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="hr-card p-10 space-y-4">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--status-success-bg)',
              color: 'var(--status-success-text)',
            }}
          >
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.web.applicationSuccessTitle}
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {t.web.applicationSuccessDesc}
          </p>
          <div className="pt-2">
            <Link to="/jobs" className="hr-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm">
              {t.web.applyAnother}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6 text-start">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" />
        <span>{t.web.navJobs}</span>
      </Link>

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

      {/* Company & Role Header */}
      <div className="hr-card p-6 sm:p-7 space-y-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              {company.name}
            </h1>
            {company.industry && (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {company.industry}
              </p>
            )}
          </div>
        </div>

        {activeJob && (
          <div
            className="p-4 rounded-xl border space-y-1.5"
            style={{
              backgroundColor: 'var(--bg-app)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                {t.web.applyForRole}: {activeJob.title}
              </span>
              <span
                className="inline-flex items-center gap-1 text-xs shrink-0"
                style={{ color: 'var(--text-secondary)' }}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{activeJob.location}</span>
              </span>
            </div>
            {activeJob.description && (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {activeJob.description}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Application Form */}
      <form onSubmit={handleSubmit} className="hr-card p-6 sm:p-8 space-y-5">
        {/* Hidden Honeypot Anti-Bot Field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website_hp">Website</label>
          <input
            id="website_hp"
            name="website_hp"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHp}
            onChange={(e) => setWebsiteHp(e.target.value)}
          />
        </div>

        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          {t.web.applyHeader}
        </h2>

        {jobs.length > 0 && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.web.selectPosition}
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm text-start"
            >
              <option value="">{t.web.generalApplication}</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} — {job.department}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.web.fullName} *
            </label>
            <input
              type="text"
              required
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm text-start"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.web.email} *
            </label>
            <input
              type="email"
              dir="ltr"
              required
              value={candidateEmail}
              onChange={(e) => setCandidateEmail(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm rtl:text-right"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {t.web.phone} ({t.common.optional})
          </label>
          <input
            type="tel"
            dir="ltr"
            value={candidatePhone}
            onChange={(e) => setCandidatePhone(e.target.value)}
            className="hr-input w-full px-3.5 py-2.5 text-sm rtl:text-right"
          />
        </div>

        {/* PDF Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {t.common.uploadPdf}
          </label>
          <label
            className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed cursor-pointer transition-colors"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-app)',
            }}
          >
            <Upload className="w-5 h-5 shrink-0" style={{ color: 'var(--brand-primary)' }} />
            <span className="text-sm font-medium text-center break-words" style={{ color: 'var(--text-primary)' }}>
              {cvFile ? cvFile.name : t.common.uploadPdf}
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {pdfStatus === 'extracting' && (
            <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--brand-primary)' }}>
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>{t.common.extractingPdf}</span>
            </p>
          )}
          {pdfStatus === 'done' && (
            <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--status-success-text)' }}>
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>{t.common.pdfExtracted}</span>
            </p>
          )}
          {pdfStatus === 'error' && (
            <p className="text-xs" style={{ color: 'var(--status-warning-text)' }}>
              {t.common.pdfError}
            </p>
          )}
        </div>

        {/* Fallback / Editable CV Text */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {t.common.pasteCvFallback} *
          </label>
          <textarea
            rows={6}
            required
            value={cvText}
            onChange={(e) => setCvText(e.target.value)}
            className="hr-input w-full px-3.5 py-2.5 text-sm text-start resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {t.web.coverNote} ({t.common.optional})
          </label>
          <textarea
            rows={3}
            value={coverNote}
            onChange={(e) => setCoverNote(e.target.value)}
            className="hr-input w-full px-3.5 py-2.5 text-sm text-start resize-y"
          />
        </div>

        {errorMsg && (
          <div
            className="px-4 py-3 rounded-xl text-xs font-medium"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              color: 'var(--status-danger-text)',
            }}
          >
            {errorMsg}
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

        <button
          type="submit"
          disabled={submitting}
          className="hr-btn-primary w-full py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
          <span>{submitting ? t.web.submitting : t.web.submitApplication}</span>
        </button>
      </form>

      <LegalModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={(next) => setLegalDoc(next)}
      />
    </main>
  );
};
