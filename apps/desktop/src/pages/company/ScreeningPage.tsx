import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  extractTextFromPdf,
  getSignedCvUrl,
  useI18n,
  type Application,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

export const ScreeningPage: React.FC = () => {
  const { t } = useI18n();
  const {
    jobs,
    applications,
    addLocalApplication,
    analyzeApplicationWithAI,
    analyzeAllUnscored,
    hireApplication,
  } = useWorkspace();

  const [jobFilter, setJobFilter] = useState<string>('ALL');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analyzingAll, setAnalyzingAll] = useState(false);
  const [hiringId, setHiringId] = useState<string | null>(null);
  const [openingCvId, setOpeningCvId] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Local CV upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candJobId, setCandJobId] = useState<string>('');
  const [cvFilename, setCvFilename] = useState('');
  const [cvText, setCvText] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);

  useEffect(() => {
    if (!showUpload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowUpload(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showUpload]);

  const rankedApps = useMemo(() => {
    return applications
      .filter((a) => jobFilter === 'ALL' || a.job_id === jobFilter)
      .sort((a, b) => (b.ai_score ?? -1) - (a.ai_score ?? -1));
  }, [applications, jobFilter]);

  const unscoredCount = applications.filter((a) => a.ai_score === null).length;

  async function handleAnalyzeOne(app: Application) {
    setAnalyzingId(app.id);
    setErrorMsg('');
    try {
      await analyzeApplicationWithAI(app);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleAnalyzeAll() {
    setAnalyzingAll(true);
    setErrorMsg('');
    try {
      await analyzeAllUnscored();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setAnalyzingAll(false);
    }
  }

  async function handleHire(app: Application) {
    setHiringId(app.id);
    setErrorMsg('');
    try {
      await hireApplication(app);
      setToast(t.desktop.hiredSuccess);
      setTimeout(() => setToast(''), 3500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setHiringId(null);
    }
  }

  async function handleOpenCv(app: Application) {
    if (!app.cv_url) return;
    setOpeningCvId(app.id);
    setErrorMsg('');
    try {
      const signed = await getSignedCvUrl(app.cv_url);
      if (signed) {
        window.open(signed, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setOpeningCvId(null);
    }
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvFilename(file.name);
    setPdfBusy(true);
    setErrorMsg('');
    try {
      const text = await extractTextFromPdf(file);
      if (text) {
        setCvText(text);
      } else {
        setErrorMsg(t.common.pdfError);
      }
    } catch {
      setErrorMsg(t.common.pdfError);
    } finally {
      setPdfBusy(false);
    }
  }

  async function handleAddLocalCandidate(e: React.FormEvent) {
    e.preventDefault();
    if (!candName.trim() || !candEmail.trim() || !cvText.trim()) return;
    setErrorMsg('');
    try {
      await addLocalApplication({
        job_id: candJobId || jobs[0]?.id || null,
        candidate_name: candName.trim(),
        candidate_email: candEmail.trim(),
        cv_filename: cvFilename || 'local-cv.txt',
        cv_text: cvText.trim(),
      });
      setCandName('');
      setCandEmail('');
      setCvFilename('');
      setCvText('');
      setShowUpload(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.navScreening}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.screeningSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            {t.desktop.uploadLocalCv}
          </button>

          {unscoredCount > 0 && (
            <button
              type="button"
              disabled={analyzingAll}
              onClick={handleAnalyzeAll}
              className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              {analyzingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {t.desktop.analyzeAllUnscored} ({unscoredCount})
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          className="px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2"
          style={{
            backgroundColor: 'var(--status-success-bg)',
            color: 'var(--status-success-text)',
          }}
        >
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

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

      {/* Job Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {t.desktop.filterByJob}:
        </span>
        <button
          type="button"
          onClick={() => setJobFilter('ALL')}
          className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
          style={{
            backgroundColor: jobFilter === 'ALL' ? 'var(--brand-primary)' : 'var(--bg-surface)',
            color: jobFilter === 'ALL' ? 'var(--brand-on-primary)' : 'var(--text-secondary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {t.common.all} ({applications.length})
        </button>
        {jobs.map((job) => {
          const active = jobFilter === job.id;
          return (
            <button
              key={job.id}
              type="button"
              onClick={() => setJobFilter(job.id)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--brand-primary)' : 'var(--bg-surface)',
                color: active ? 'var(--brand-on-primary)' : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {job.title}
            </button>
          );
        })}
      </div>

      {/* Candidate Cards */}
      {rankedApps.length === 0 ? (
        <div className="hr-card p-12 text-center space-y-2">
          <FileText className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.common.noDataYet}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rankedApps.map((app, index) => {
            const isAnalyzing = analyzingId === app.id;
            const isHired = app.status === 'hired';
            const jobTitle =
              app.jobs?.title ||
              jobs.find((j) => j.id === app.job_id)?.title ||
              t.desktop.generalApplication;

            return (
              <div key={app.id} className="hr-card p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0"
                      style={{
                        backgroundColor:
                          app.ai_score !== null ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                        color: app.ai_score !== null ? 'var(--brand-primary)' : 'var(--text-muted)',
                      }}
                    >
                      {app.ai_score !== null ? `${app.ai_score}%` : `#${index + 1}`}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                          {app.candidate_name}
                        </h3>
                        {isHired && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--status-success-bg)',
                              color: 'var(--status-success-text)',
                            }}
                          >
                            {t.desktop.hiredBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <span dir="ltr" className="inline-block">
                          {app.candidate_email}
                        </span>{' '}
                        · <span className="font-medium">{jobTitle}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {app.cv_url && (
                      <button
                        type="button"
                        disabled={openingCvId === app.id}
                        onClick={() => handleOpenCv(app)}
                        className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {openingCvId === app.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ExternalLink className="w-3.5 h-3.5" />
                        )}
                        {t.common.viewCv}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => handleAnalyzeOne(app)}
                      className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isAnalyzing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
                      )}
                      {isAnalyzing
                        ? t.desktop.analyzing
                        : app.ai_score !== null
                        ? t.desktop.reanalyze
                        : t.desktop.analyzeWithAi}
                    </button>

                    <button
                      type="button"
                      disabled={isHired || hiringId === app.id}
                      onClick={() => handleHire(app)}
                      className="hr-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {hiringId === app.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      {isHired ? t.desktop.hiredBadge : t.desktop.hireMoveToPerf}
                    </button>
                  </div>
                </div>

                {/* AI Analysis Box */}
                {app.ai_score !== null ? (
                  <div
                    className="p-4 rounded-xl border space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {app.ai_summary && (
                      <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                        <strong className="me-1.5">{t.desktop.aiSummary}:</strong>
                        {app.ai_summary}
                      </p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1.5">
                        <p
                          className="font-semibold inline-flex items-center gap-1"
                          style={{ color: 'var(--status-success-text)' }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t.desktop.strengths}
                        </p>
                        <ul className="space-y-1 ps-4 list-disc" style={{ color: 'var(--text-secondary)' }}>
                          {(app.ai_strengths || []).map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <p
                          className="font-semibold inline-flex items-center gap-1"
                          style={{ color: 'var(--status-warning-text)' }}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {t.desktop.weaknesses}
                        </p>
                        <ul className="space-y-1 ps-4 list-disc" style={{ color: 'var(--text-secondary)' }}>
                          {(app.ai_weaknesses || []).map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                    {app.cv_text}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Local CV Modal */}
      {showUpload && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-candidate-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="hr-card w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 id="add-candidate-title" className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.desktop.addLocalCandidateTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLocalCandidate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.candidateName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.candidateEmail} *
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm rtl:text-right"
                  />
                </div>
              </div>

              {jobs.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.selectJob}
                  </label>
                  <select
                    value={candJobId}
                    onChange={(e) => setCandJobId(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  >
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.common.uploadPdf}
                </label>
                <label
                  className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed cursor-pointer text-xs font-medium"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-app)' }}
                >
                  {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {cvFilename || t.common.uploadPdf}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handlePdfUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.common.pasteCvFallback} *
                </label>
                <textarea
                  rows={5}
                  required
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  className="hr-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button type="submit" className="hr-btn-primary px-5 py-2 text-xs cursor-pointer">
                  {t.desktop.addCandidate}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
