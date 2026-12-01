import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Info,
  Loader2,
  Printer,
  Search,
  Sparkles,
  Star,
  Upload,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  extractTextFromPdf,
  getSignedCvUrl,
  useI18n,
  type Application,
  type ApplicationStatus,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';
import { exportHtmlReport } from '../../utils/printReport';

const ScoreGauge: React.FC<{ score: number | null; fallbackLabel: string }> = ({
  score,
  fallbackLabel,
}) => {
  if (score === null) {
    return (
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0"
        style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-muted)' }}
      >
        {fallbackLabel}
      </div>
    );
  }

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor =
    score >= 80 ? '#10b981' : score >= 65 ? 'var(--brand-accent)' : '#f59e0b';

  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="4"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="absolute text-[11px] font-bold"
        style={{ color: 'var(--text-primary)' }}
      >
        {score}%
      </span>
    </div>
  );
};

interface ScreeningPageProps {
  initialJobFilter?: string;
  initialStatusFilter?: string;
  favoritesMode?: boolean;
}

export const ScreeningPage: React.FC<ScreeningPageProps> = ({
  initialJobFilter = 'ALL',
  initialStatusFilter = 'ALL',
  favoritesMode = false,
}) => {
  const { t, dir } = useI18n();
  const {
    jobs,
    applications,
    addLocalApplication,
    analyzeApplicationWithAI,
    analyzeAllUnscored,
    updateApplicationStatus,
    hireApplication,
  } = useWorkspace();

  const [jobFilter, setJobFilter] = useState<string>(initialJobFilter);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);

  useEffect(() => {
    setJobFilter(initialJobFilter);
  }, [initialJobFilter]);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);
  const [searchQuery, setSearchQuery] = useState('');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analyzingAll, setAnalyzingAll] = useState(false);
  const [hiringId, setHiringId] = useState<string | null>(null);
  const [openingCvId, setOpeningCvId] = useState<string | null>(null);
  const [previewApp, setPreviewApp] = useState<Application | null>(null);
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
    if (!showUpload && !previewApp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowUpload(false);
        setPreviewApp(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showUpload, previewApp]);

  const statusLabel = (s: ApplicationStatus) => {
    if (s === 'new') return t.desktop.statusNew;
    if (s === 'reviewed') return t.desktop.statusReviewed;
    if (s === 'shortlisted') return t.desktop.statusShortlisted;
    if (s === 'hired') return t.desktop.statusHired;
    return t.desktop.statusRejected;
  };

  const statusColors = (s: ApplicationStatus) => {
    if (s === 'hired' || s === 'shortlisted') {
      return { bg: 'var(--status-success-bg)', text: 'var(--status-success-text)' };
    }
    if (s === 'rejected') {
      return { bg: 'var(--status-danger-bg)', text: 'var(--status-danger-text)' };
    }
    if (s === 'reviewed') {
      return { bg: 'var(--status-info-bg)', text: 'var(--status-info-text)' };
    }
    return { bg: 'var(--bg-app)', text: 'var(--text-secondary)' };
  };

  const rankedApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications
      .filter((a) => jobFilter === 'ALL' || a.job_id === jobFilter)
      .filter((a) => statusFilter === 'ALL' || a.status === statusFilter)
      .filter((a) => {
        if (!q) return true;
        return (
          a.candidate_name.toLowerCase().includes(q) ||
          a.candidate_email.toLowerCase().includes(q) ||
          a.cv_text.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.ai_score ?? -1) - (a.ai_score ?? -1));
  }, [applications, jobFilter, statusFilter, searchQuery]);

  const comparisonData = useMemo(() => {
    return rankedApps
      .filter((a) => a.ai_score !== null)
      .slice(0, 6)
      .map((a) => ({
        name: a.candidate_name.length > 16 ? `${a.candidate_name.slice(0, 16)}…` : a.candidate_name,
        score: a.ai_score ?? 0,
      }));
  }, [rankedApps]);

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

  async function handleStatusChange(appId: string, nextStatus: ApplicationStatus) {
    setErrorMsg('');
    try {
      await updateApplicationStatus(appId, nextStatus);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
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

  const statuses: Array<{ id: string; label: string }> = [
    { id: 'ALL', label: t.common.all },
    { id: 'new', label: t.desktop.statusNew },
    { id: 'reviewed', label: t.desktop.statusReviewed },
    { id: 'shortlisted', label: t.desktop.statusShortlisted },
    { id: 'hired', label: t.desktop.statusHired },
    { id: 'rejected', label: t.desktop.statusRejected },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {favoritesMode ? t.desktop.navFavorites : t.desktop.navScreening}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {favoritesMode ? t.desktop.favoritesSubtitle : t.desktop.screeningSubtitle}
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

      {/* Top Candidates Comparison Chart */}
      {comparisonData.length > 0 && (
        <div className="hr-card p-5 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <BarChart3 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
            {t.desktop.chartTopCandidates}
          </h2>
          <div className="h-44 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={comparisonData}
                margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fontSize: 11, fill: 'var(--text-primary)' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" name={t.desktop.aiMatchScore} radius={[0, 8, 8, 0]} maxBarSize={22}>
                  {comparisonData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.score >= 80 ? 'var(--chart-4)' : entry.score >= 65 ? 'var(--chart-2)' : 'var(--chart-1)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Search + Status + Job Filters */}
      <div className="hr-card p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.desktop.searchCandidatesPlaceholder}
              className="hr-input w-full ps-10 pe-4 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {statuses.map((s) => {
              const active = statusFilter === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--brand-primary)' : 'var(--bg-app)',
                    color: active ? 'var(--brand-on-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {jobs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.filterByJob}:
            </span>
            <button
              type="button"
              onClick={() => setJobFilter('ALL')}
              className="px-3 py-1 rounded-xl text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: jobFilter === 'ALL' ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                color: jobFilter === 'ALL' ? 'var(--brand-primary)' : 'var(--text-secondary)',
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
                  className="px-3 py-1 rounded-xl text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                    color: active ? 'var(--brand-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {job.title}
                </button>
              );
            })}
          </div>
        )}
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
            const badge = statusColors(app.status);
            const jobTitle =
              app.jobs?.title ||
              jobs.find((j) => j.id === app.job_id)?.title ||
              t.desktop.generalApplication;

            return (
              <div key={app.id} className="hr-card p-6 space-y-4">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <ScoreGauge score={app.ai_score} fallbackLabel={`#${index + 1}`} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                          {app.candidate_name}
                        </h3>
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{ backgroundColor: badge.bg, color: badge.text }}
                        >
                          {statusLabel(app.status)}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        <span dir="ltr" className="inline-block">
                          {app.candidate_email}
                        </span>{' '}
                        · <span className="font-medium">{jobTitle}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewApp(app)}
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5" />
                      {t.desktop.moreInfoBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewApp(app)}
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {t.desktop.previewCvBtn}
                    </button>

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

                    {!isHired && app.status !== 'shortlisted' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app.id, 'shortlisted')}
                        className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        style={{ color: 'var(--status-success-text)' }}
                      >
                        <Star className="w-3.5 h-3.5" />
                        {t.desktop.shortlistBtn}
                      </button>
                    )}

                    {!isHired && app.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app.id, 'rejected')}
                        className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        style={{ color: 'var(--status-danger-text)' }}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {t.desktop.rejectBtn}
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

      {/* Preview CV Modal */}
      {previewApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-cv-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="hr-card w-full max-w-2xl p-6 space-y-4 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="preview-cv-title" className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  {previewApp.candidate_name} — {t.desktop.cvPreviewTitle}
                </h2>
                <p dir="ltr" className="text-xs rtl:text-right" style={{ color: 'var(--text-muted)' }}>
                  {previewApp.candidate_email} · {previewApp.cv_filename || 'CV'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportHtmlReport({
                      title: previewApp.candidate_name,
                      subtitle: `${previewApp.candidate_email}${previewApp.jobs?.title ? ` · ${previewApp.jobs.title}` : ''}`,
                      dir,
                      badges: [
                        { label: t.common.status, value: previewApp.status },
                        ...(previewApp.ai_score !== null
                          ? [{ label: t.desktop.aiMatchScore, value: `${previewApp.ai_score}%` }]
                          : []),
                      ],
                      sections: [
                        ...(previewApp.ai_summary
                          ? [{ heading: t.desktop.aiSummary, body: previewApp.ai_summary }]
                          : []),
                        ...(previewApp.ai_strengths?.length
                          ? [{ heading: t.desktop.strengths, bullets: previewApp.ai_strengths }]
                          : []),
                        ...(previewApp.ai_weaknesses?.length
                          ? [{ heading: t.desktop.weaknesses, bullets: previewApp.ai_weaknesses }]
                          : []),
                        ...(previewApp.cover_note
                          ? [{ heading: t.desktop.coverNoteLabel, body: previewApp.cover_note }]
                          : []),
                        { heading: t.desktop.cvPreviewTitle, body: previewApp.cv_text },
                      ],
                    })
                  }
                  className="hr-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {t.desktop.exportPdfReport}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewApp(null)}
                  aria-label={t.common.close}
                  className="p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              {previewApp.jobs?.title && (
                <span className="px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}>
                  {previewApp.jobs.title}
                </span>
              )}
              {previewApp.candidate_phone && (
                <span dir="ltr" className="px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-secondary)' }}>
                  {previewApp.candidate_phone}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full font-medium" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-muted)' }}>
                {new Date(previewApp.created_at).toLocaleDateString()}
              </span>
              {previewApp.ai_score !== null && (
                <span className="px-2.5 py-1 rounded-full font-bold" style={{ backgroundColor: 'var(--status-success-bg)', color: 'var(--status-success-text)' }}>
                  {t.desktop.aiMatchScore}: {previewApp.ai_score}%
                </span>
              )}
            </div>

            {previewApp.ai_summary && (
              <div
                className="p-3.5 rounded-xl border text-xs space-y-2"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
              >
                <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  <strong className="me-1">{t.desktop.aiSummary}:</strong>
                  {previewApp.ai_summary}
                </p>
                {previewApp.ai_strengths?.length > 0 && (
                  <p style={{ color: 'var(--status-success-text)' }}>
                    <strong>{t.desktop.strengths}:</strong> {previewApp.ai_strengths.join(' · ')}
                  </p>
                )}
                {previewApp.ai_weaknesses?.length > 0 && (
                  <p style={{ color: 'var(--status-warning-text)' }}>
                    <strong>{t.desktop.weaknesses}:</strong> {previewApp.ai_weaknesses.join(' · ')}
                  </p>
                )}
              </div>
            )}

            {previewApp.cover_note && (
              <div
                className="p-3.5 rounded-xl border text-xs space-y-1"
                style={{ backgroundColor: 'var(--brand-primary-soft)', borderColor: 'var(--border-subtle)' }}
              >
                <p className="font-bold" style={{ color: 'var(--brand-primary)' }}>
                  {t.desktop.coverNoteLabel}
                </p>
                <p style={{ color: 'var(--text-primary)' }}>{previewApp.cover_note}</p>
              </div>
            )}

            <div
              className="flex-1 overflow-y-auto p-4 rounded-xl border text-xs leading-relaxed whitespace-pre-wrap"
              style={{
                backgroundColor: 'var(--bg-app)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {previewApp.cv_text}
            </div>
          </div>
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
