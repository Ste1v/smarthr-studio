import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GitCompareArrows,
  Info,
  Loader2,
  Mail,
  MessageSquareText,
  Printer,
  Save,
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
  deriveDemoRubric,
  extractTextFromPdf,
  getSignedCvUrl,
  RubricBreakdownCard,
  useI18n,
  type Application,
  type ApplicationStatus,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';
import { exportHtmlReport } from '../../utils/printReport';
import {
  buildCandidateMessageTemplate,
  exportApplicationsToCsv,
  getScoreTier,
  type MessageTemplateKind,
} from '../../utils/screeningHelpers';

type SortOption = 'score_desc' | 'score_asc' | 'newest' | 'oldest';
type QuickScoreFilter = 'ALL' | 'TOP5' | '80_PLUS' | 'UNSCORED';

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
    score >= 85 ? '#10b981' : score >= 70 ? 'var(--brand-accent)' : score >= 50 ? '#f59e0b' : '#ef4444';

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
  const { t, dir, lang } = useI18n();
  const {
    company,
    jobs,
    applications,
    addLocalApplication,
    analyzeApplicationWithAI,
    analyzeAllUnscored,
    updateApplicationStatus,
    saveRecruiterNotes,
    generateCandidateInterviewQuestions,
    hireApplication,
  } = useWorkspace();

  const [jobFilter, setJobFilter] = useState<string>(initialJobFilter);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [sortBy, setSortBy] = useState<SortOption>('score_desc');
  const [quickFilter, setQuickFilter] = useState<QuickScoreFilter>('ALL');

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

  // Detail modal state
  const [previewAppId, setPreviewAppId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'interview' | 'notes'>('overview');
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [msgTemplateKind, setMsgTemplateKind] = useState<MessageTemplateKind>('invite');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // Side-by-side comparison state
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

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
  const [addingCandidate, setAddingCandidate] = useState(false);

  const previewApp = useMemo(
    () => applications.find((a) => a.id === previewAppId) || null,
    [applications, previewAppId]
  );

  useEffect(() => {
    if (previewApp) {
      setNoteDraft(previewApp.recruiter_notes || '');
    }
  }, [previewApp?.id]);

  useEffect(() => {
    if (!showUpload && !previewAppId && !showCompareModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowUpload(false);
        setPreviewAppId(null);
        setShowCompareModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showUpload, previewAppId, showCompareModal]);

  const L = {
    sortLabel: lang === 'ar' ? 'الترتيب' : lang === 'tr' ? 'Sıralama' : 'Sort',
    sortBestFirst:
      lang === 'ar'
        ? 'الأفضل إلى الأسوأ (أعلى درجة)'
        : lang === 'tr'
          ? 'En İyiden En Kötüye'
          : 'Best to Worst (Highest Score)',
    sortWorstFirst:
      lang === 'ar'
        ? 'الأسوأ إلى الأفضل (أقل درجة)'
        : lang === 'tr'
          ? 'En Kötüden En İyiye'
          : 'Worst to Best (Lowest Score)',
    sortNewest: lang === 'ar' ? 'الأحدث تقديماً' : lang === 'tr' ? 'En Yeni' : 'Newest First',
    sortOldest: lang === 'ar' ? 'الأقدم تقديماً' : lang === 'tr' ? 'En Eski' : 'Oldest First',
    filterAll: lang === 'ar' ? 'الكل' : lang === 'tr' ? 'Tümü' : 'All',
    filterTop5: lang === 'ar' ? 'أفضل 5' : lang === 'tr' ? 'En İyi 5' : 'Top 5',
    filter80Plus: lang === 'ar' ? '80%+ فقط' : lang === 'tr' ? '%80+ Puan' : '80%+ Only',
    filterUnscored: lang === 'ar' ? 'غير مقيّم' : lang === 'tr' ? 'Puansız' : 'Unscored',
    exportCsv: lang === 'ar' ? 'تصدير Excel' : lang === 'tr' ? 'Excel (CSV)' : 'Export Excel',
    compare: lang === 'ar' ? 'مقارنة' : lang === 'tr' ? 'Karşılaştır' : 'Compare',
    compared: lang === 'ar' ? 'محدد للمقارنة' : lang === 'tr' ? 'Seçildi' : 'Selected',
    compareNow: lang === 'ar' ? 'مقارنة المحددين' : lang === 'tr' ? 'Seçilenleri Karşılaştır' : 'Compare Selected',
    clearCompare: lang === 'ar' ? 'مسح' : lang === 'tr' ? 'Temizle' : 'Clear',
    compareTitle:
      lang === 'ar'
        ? 'مقارنة المرشحين جنباً إلى جنب'
        : lang === 'tr'
          ? 'Adayları Yan Yana Karşılaştır'
          : 'Side-by-Side Candidate Comparison',
    tabOverview: lang === 'ar' ? 'التحليل والسيرة' : lang === 'tr' ? 'Analiz & CV' : 'Analysis & CV',
    tabInterview: lang === 'ar' ? 'أسئلة المقابلة' : lang === 'tr' ? 'Mülakat Soruları' : 'Interview Questions',
    tabNotes: lang === 'ar' ? 'ملاحظات ورسائل' : lang === 'tr' ? 'Notlar & Mesajlar' : 'Notes & Messages',
    generateQuestions:
      lang === 'ar'
        ? 'توليد 5 أسئلة مقابلة ذكية'
        : lang === 'tr'
          ? '5 Mülakat Sorusu Üret'
          : 'Generate 5 AI Interview Questions',
    regenerateQuestions:
      lang === 'ar' ? 'إعادة توليد الأسئلة' : lang === 'tr' ? 'Soruları Yenile' : 'Regenerate Questions',
    copyAllQuestions:
      lang === 'ar' ? 'نسخ جميع الأسئلة' : lang === 'tr' ? 'Tümünü Kopyala' : 'Copy All Questions',
    notesTitle:
      lang === 'ar'
        ? 'ملاحظات فريق التوظيف الداخلية'
        : lang === 'tr'
          ? 'İç İşe Alım Notları'
          : 'Internal Recruiter Notes',
    notesPlaceholder:
      lang === 'ar'
        ? 'اكتب انطباع المقابلة، التوقع المالي، أو سبب القبول/الرفض...'
        : lang === 'tr'
          ? 'Mülakat izlenimi, maaş beklentisi veya karar notu ekleyin...'
          : 'Add interview feedback, salary expectation, or hiring decision rationale...',
    saveNotes: lang === 'ar' ? 'حفظ الملاحظة' : lang === 'tr' ? 'Notu Kaydet' : 'Save Note',
    notesSaved: lang === 'ar' ? 'تم حفظ الملاحظة' : lang === 'tr' ? 'Not kaydedildi' : 'Note saved',
    templatesTitle:
      lang === 'ar'
        ? 'قوالب رسائل جاهزة للمرشح'
        : lang === 'tr'
          ? 'Hazır Aday Mesaj Şablonları'
          : 'Ready-to-Send Candidate Messages',
    tplInvite: lang === 'ar' ? 'دعوة مقابلة' : lang === 'tr' ? 'Mülakat Daveti' : 'Interview Invite',
    tplOffer: lang === 'ar' ? 'عرض وظيفي' : lang === 'tr' ? 'İş Teklifi' : 'Job Offer',
    tplReject: lang === 'ar' ? 'اعتذار مهني' : lang === 'tr' ? 'Nazik Ret' : 'Polite Rejection',
    openEmail: lang === 'ar' ? 'فتح في البريد' : lang === 'tr' ? 'E-posta Aç' : 'Open in Email',
    copyMessage: lang === 'ar' ? 'نسخ الرسالة' : lang === 'tr' ? 'Mesajı Kopyala' : 'Copy Message',
    copied: lang === 'ar' ? 'تم النسخ!' : lang === 'tr' ? 'Kopyalandı!' : 'Copied!',
    exportDone:
      lang === 'ar'
        ? 'تم تصدير جدول الفرز إلى ملف Excel (CSV) بنجاح.'
        : lang === 'tr'
          ? 'Aday listesi Excel (CSV) olarak dışa aktarıldı.'
          : 'Screening table exported to Excel (CSV).',
  };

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
    let list = applications
      .filter((a) => jobFilter === 'ALL' || a.job_id === jobFilter)
      .filter((a) => statusFilter === 'ALL' || a.status === statusFilter)
      .filter((a) => {
        if (!q) return true;
        return (
          a.candidate_name.toLowerCase().includes(q) ||
          a.candidate_email.toLowerCase().includes(q) ||
          a.cv_text.toLowerCase().includes(q)
        );
      });

    if (quickFilter === '80_PLUS') {
      list = list.filter((a) => a.ai_score !== null && a.ai_score >= 80);
    } else if (quickFilter === 'UNSCORED') {
      list = list.filter((a) => a.ai_score === null);
    }

    const sorted = [...list].sort((a, b) => {
      if (sortBy === 'score_desc') {
        return (b.ai_score ?? -1) - (a.ai_score ?? -1);
      }
      if (sortBy === 'score_asc') {
        const aVal = a.ai_score === null ? 999 : a.ai_score;
        const bVal = b.ai_score === null ? 999 : b.ai_score;
        return aVal - bVal;
      }
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

    if (quickFilter === 'TOP5') {
      return sorted
        .slice()
        .sort((a, b) => (b.ai_score ?? -1) - (a.ai_score ?? -1))
        .slice(0, 5);
    }

    return sorted;
  }, [applications, jobFilter, statusFilter, searchQuery, sortBy, quickFilter]);

  const comparisonData = useMemo(() => {
    return rankedApps
      .filter((a) => a.ai_score !== null)
      .slice(0, 6)
      .map((a) => ({
        name: a.candidate_name.length > 16 ? `${a.candidate_name.slice(0, 16)}…` : a.candidate_name,
        score: a.ai_score ?? 0,
      }));
  }, [rankedApps]);

  const comparedApps = useMemo(
    () => applications.filter((a) => compareIds.includes(a.id)),
    [applications, compareIds]
  );

  const unscoredCount = applications.filter((a) => a.ai_score === null).length;

  function showToastMsg(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  function toggleCompare(appId: string) {
    setCompareIds((prev) => {
      if (prev.includes(appId)) return prev.filter((id) => id !== appId);
      if (prev.length >= 3) return [...prev.slice(1), appId];
      return [...prev, appId];
    });
  }

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Ignore clipboard permission rejection silently
    }
  }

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
      showToastMsg(t.desktop.hiredSuccess);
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

  async function handleGenerateQuestions(app: Application) {
    setGeneratingQuestions(true);
    setErrorMsg('');
    try {
      await generateCandidateInterviewQuestions(app);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setGeneratingQuestions(false);
    }
  }

  async function handleSaveNote(appId: string) {
    setSavingNote(true);
    setErrorMsg('');
    try {
      await saveRecruiterNotes(appId, noteDraft);
      showToastMsg(L.notesSaved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setSavingNote(false);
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
    if (addingCandidate || !candName.trim() || !candEmail.trim() || !cvText.trim()) return;
    setAddingCandidate(true);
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
    } finally {
      setAddingCandidate(false);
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

  const previewJobTitle = previewApp
    ? previewApp.jobs?.title ||
      jobs.find((j) => j.id === previewApp.job_id)?.title ||
      t.desktop.generalApplication
    : '';

  const activeTemplate = previewApp
    ? buildCandidateMessageTemplate({
        kind: msgTemplateKind,
        candidateName: previewApp.candidate_name,
        jobTitle: previewJobTitle,
        companyName: company?.name || 'SmartHR Studio',
        lang,
      })
    : null;

  return (
    <div className="space-y-6 pb-16">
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
          {rankedApps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                exportApplicationsToCsv(rankedApps, jobs, lang);
                showToastMsg(L.exportDone);
              }}
              className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {L.exportCsv}
            </button>
          )}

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
          className="px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 hr-tab-panel"
          style={{
            backgroundColor: 'var(--status-success-bg)',
            color: 'var(--status-success-text)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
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

      {/* Search + Sort + Quick Score Filter + Status + Job Filters */}
      <div className="hr-card p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1 min-w-[200px]">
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

          {/* Explicit Best-to-Worst Sort Control */}
          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
            <label htmlFor="screening-sort" className="sr-only">
              {L.sortLabel}
            </label>
            <select
              id="screening-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="hr-input px-3 py-2 text-xs font-medium cursor-pointer"
            >
              <option value="score_desc">{L.sortBestFirst}</option>
              <option value="score_asc">{L.sortWorstFirst}</option>
              <option value="newest">{L.sortNewest}</option>
              <option value="oldest">{L.sortOldest}</option>
            </select>
          </div>

          {/* Quick Score Tier Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', label: L.filterAll },
                { id: 'TOP5', label: L.filterTop5 },
                { id: '80_PLUS', label: L.filter80Plus },
                { id: 'UNSCORED', label: L.filterUnscored },
              ] as Array<{ id: QuickScoreFilter; label: string }>
            ).map((qf) => {
              const active = quickFilter === qf.id;
              return (
                <button
                  key={qf.id}
                  type="button"
                  onClick={() => setQuickFilter(qf.id)}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? 'var(--brand-accent)' : 'var(--bg-app)',
                    color: active ? '#ffffff' : 'var(--text-secondary)',
                  }}
                >
                  {qf.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {statuses.map((s) => {
            const active = statusFilter === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className="px-2.5 py-1 rounded-xl text-[11px] font-semibold cursor-pointer transition-colors"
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
            const tier = getScoreTier(app.ai_score, lang);
            const isCompared = compareIds.includes(app.id);
            const jobTitle =
              app.jobs?.title ||
              jobs.find((j) => j.id === app.job_id)?.title ||
              t.desktop.generalApplication;
            const rubric =
              app.ai_rubric || (app.ai_score !== null ? deriveDemoRubric(app.ai_score) : null);

            return (
              <div key={app.id} className="hr-card hr-glass-hover p-6 space-y-4">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="relative">
                      <ScoreGauge score={app.ai_score} fallbackLabel={`#${index + 1}`} />
                      {app.ai_score !== null && (
                        <span
                          dir="ltr"
                          className="absolute -top-1.5 -start-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none"
                          style={{
                            backgroundColor: index === 0 ? '#10b981' : 'var(--brand-primary)',
                            color: '#ffffff',
                          }}
                        >
                          #{index + 1}
                        </span>
                      )}
                    </div>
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
                        {tier && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{ backgroundColor: tier.bg, color: tier.color }}
                          >
                            {tier.label}
                          </span>
                        )}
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
                      onClick={() => toggleCompare(app.id)}
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      style={
                        isCompared
                          ? {
                              borderColor: 'var(--brand-accent)',
                              color: 'var(--brand-accent)',
                              background: 'var(--brand-primary-soft)',
                            }
                          : undefined
                      }
                    >
                      <GitCompareArrows className="w-3.5 h-3.5" />
                      {isCompared ? L.compared : L.compare}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDetailTab('overview');
                        setPreviewAppId(app.id);
                      }}
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5" />
                      {t.desktop.moreInfoBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDetailTab('interview');
                        setPreviewAppId(app.id);
                      }}
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
                      {L.tabInterview}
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

                {/* AI Analysis Box + 5-Pillar Rubric */}
                {app.ai_score !== null ? (
                  <div className="space-y-3">
                    {rubric && <RubricBreakdownCard rubric={rubric} lang={lang} compact />}

                    <div
                      className="p-4 rounded-2xl border space-y-3"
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

      {/* Original Compact Bottom-Center Floating Comparison Bar */}
      {compareIds.length >= 1 && (
        <div className="fixed bottom-5 inset-x-0 lg:ps-64 z-40 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto hr-glass-bar rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-center gap-3 hr-animate-in">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              {comparedApps.map((a) => a.candidate_name).join(' · ')}
            </span>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setShowCompareModal(true)}
              className="hr-btn-primary px-4 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {L.compareNow} ({compareIds.length})
            </button>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="hr-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
            >
              {L.clearCompare}
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal (Clean Previous Card Layout) */}
      {showCompareModal && comparedApps.length >= 2 && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            background: 'var(--glass-modal-overlay)',
            backdropFilter: 'blur(26px) saturate(180%)',
            WebkitBackdropFilter: 'blur(26px) saturate(180%)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCompareModal(false);
          }}
        >
          <div className="hr-glass-modal w-full max-w-5xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold inline-flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <GitCompareArrows className="w-5 h-5" style={{ color: 'var(--brand-accent)' }} />
                {L.compareTitle}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportApplicationsToCsv(comparedApps, jobs, lang);
                    showToastMsg(L.exportDone);
                  }}
                  className="hr-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {L.exportCsv}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCompareModal(false)}
                  aria-label={t.common.close}
                  className="p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {comparedApps.map((cand) => {
                const tier = getScoreTier(cand.ai_score, lang);
                const rubric =
                  cand.ai_rubric || (cand.ai_score !== null ? deriveDemoRubric(cand.ai_score) : null);
                return (
                  <div
                    key={cand.id}
                    className="p-4 rounded-2xl border space-y-3"
                    style={{ background: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                          {cand.candidate_name}
                        </h3>
                        <p className="text-[11px] truncate" dir="ltr" style={{ color: 'var(--text-muted)' }}>
                          {cand.candidate_email}
                        </p>
                      </div>
                      <ScoreGauge score={cand.ai_score} fallbackLabel="—" />
                    </div>

                    {tier && (
                      <span
                        className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                        style={{ backgroundColor: tier.bg, color: tier.color }}
                      >
                        {tier.label}
                      </span>
                    )}

                    {rubric && <RubricBreakdownCard rubric={rubric} lang={lang} compact />}

                    {cand.ai_strengths?.length > 0 && (
                      <div className="text-xs space-y-1">
                        <p className="font-semibold" style={{ color: 'var(--status-success-text)' }}>
                          {t.desktop.strengths}
                        </p>
                        <ul className="list-disc ps-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                          {cand.ai_strengths.slice(0, 3).map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {cand.ai_weaknesses?.length > 0 && (
                      <div className="text-xs space-y-1">
                        <p className="font-semibold" style={{ color: 'var(--status-warning-text)' }}>
                          {t.desktop.weaknesses}
                        </p>
                        <ul className="list-disc ps-4 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                          {cand.ai_weaknesses.slice(0, 2).map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Candidate Detail Modal (Overview + Interview Questions + Recruiter Notes & Messages) */}
      {previewApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-cv-title"
          className="fixed inset-0 z-50 bg-slate-900/18 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="hr-card w-full max-w-3xl p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="preview-cv-title" className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  {previewApp.candidate_name}
                </h2>
                <p dir="ltr" className="text-xs rtl:text-right" style={{ color: 'var(--text-muted)' }}>
                  {previewApp.candidate_email} · {previewJobTitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportHtmlReport({
                      title: previewApp.candidate_name,
                      subtitle: `${previewApp.candidate_email} · ${previewJobTitle}`,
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
                        ...(previewApp.recruiter_notes
                          ? [{ heading: L.notesTitle, body: previewApp.recruiter_notes }]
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
                  onClick={() => setPreviewAppId(null)}
                  aria-label={t.common.close}
                  className="p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Section Tabs */}
            <div className="inline-flex p-1 rounded-2xl hr-glass-pill self-start gap-1">
              {(
                [
                  { id: 'overview', label: L.tabOverview, icon: Eye },
                  { id: 'interview', label: L.tabInterview, icon: MessageSquareText },
                  { id: 'notes', label: L.tabNotes, icon: Mail },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = detailTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                    style={{
                      background: active ? 'var(--glass-pill-active-bg)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      boxShadow: active ? 'var(--sidebar-active-shadow)' : 'none',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Overview, Rubric & CV */}
            {detailTab === 'overview' && (
              <div className="flex-1 overflow-y-auto space-y-3 pe-1 hr-tab-panel">
                {previewApp.ai_score !== null && (
                  <RubricBreakdownCard
                    rubric={previewApp.ai_rubric || deriveDemoRubric(previewApp.ai_score)}
                    lang={lang}
                  />
                )}

                {previewApp.ai_summary && (
                  <div
                    className="p-3.5 rounded-xl border text-xs space-y-2"
                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
                  >
                    <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                      <strong className="me-1">{t.desktop.aiSummary}:</strong>
                      {previewApp.ai_summary}
                    </p>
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
                  className="p-4 rounded-xl border text-xs leading-relaxed whitespace-pre-wrap"
                  style={{
                    backgroundColor: 'var(--bg-app)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {previewApp.cv_text}
                </div>
              </div>
            )}

            {/* Tab 2: AI Interview Questions */}
            {detailTab === 'interview' && (
              <div className="flex-1 overflow-y-auto space-y-4 pe-1 hr-tab-panel">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={generatingQuestions}
                    onClick={() => handleGenerateQuestions(previewApp)}
                    className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {generatingQuestions ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {previewApp.interview_questions?.length
                      ? L.regenerateQuestions
                      : L.generateQuestions}
                  </button>

                  {previewApp.interview_questions && previewApp.interview_questions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const all = previewApp.interview_questions!
                          .map((q, i) => `${i + 1}. ${q.question}\n   (${q.focus})`)
                          .join('\n\n');
                        copyText(all, 'all-q');
                      }}
                      className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedKey === 'all-q' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'all-q' ? L.copied : L.copyAllQuestions}
                    </button>
                  )}
                </div>

                {previewApp.interview_questions && previewApp.interview_questions.length > 0 ? (
                  <div className="space-y-2.5">
                    {previewApp.interview_questions.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl border space-y-1.5"
                        style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
                      >
                        <p className="text-xs sm:text-sm font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                          <span className="me-1.5" style={{ color: 'var(--brand-accent)' }}>
                            {idx + 1}.
                          </span>
                          {item.question}
                        </p>
                        {item.focus && (
                          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            • {item.focus}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="p-8 rounded-2xl border text-center text-xs space-y-2"
                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <MessageSquareText className="w-7 h-7 mx-auto opacity-45" />
                    <p>{L.generateQuestions}</p>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Recruiter Notes & Ready Candidate Messages */}
            {detailTab === 'notes' && activeTemplate && (
              <div className="flex-1 overflow-y-auto space-y-5 pe-1 hr-tab-panel">
                {/* Internal Notes */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {L.notesTitle}
                  </label>
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={L.notesPlaceholder}
                    className="hr-input w-full p-3 text-xs leading-relaxed"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingNote}
                      onClick={() => handleSaveNote(previewApp.id)}
                      className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {savingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      {L.saveNotes}
                    </button>
                  </div>
                </div>

                {/* Ready Candidate Message Templates */}
                <div className="space-y-3 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      {L.templatesTitle}
                    </p>
                    <div className="inline-flex gap-1 p-1 rounded-xl hr-glass-pill">
                      {(
                        [
                          { id: 'invite', label: L.tplInvite },
                          { id: 'offer', label: L.tplOffer },
                          { id: 'reject', label: L.tplReject },
                        ] as const
                      ).map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setMsgTemplateKind(tpl.id)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all"
                          style={{
                            background: msgTemplateKind === tpl.id ? 'var(--glass-pill-active-bg)' : 'transparent',
                            color: msgTemplateKind === tpl.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                          }}
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    className="p-4 rounded-2xl border space-y-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
                  >
                    <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {activeTemplate.subject}
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {activeTemplate.body}
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(`${activeTemplate.subject}\n\n${activeTemplate.body}`, 'tpl')}
                      className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedKey === 'tpl' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'tpl' ? L.copied : L.copyMessage}
                    </button>
                    <a
                      href={`mailto:${encodeURIComponent(previewApp.candidate_email)}?subject=${encodeURIComponent(
                        activeTemplate.subject
                      )}&body=${encodeURIComponent(activeTemplate.body)}`}
                      className="hr-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {L.openEmail}
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Local CV Modal */}
      {showUpload && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-candidate-title"
          className="fixed inset-0 z-50 bg-slate-900/18 backdrop-blur-md flex items-center justify-center p-4"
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
                <button
                  type="submit"
                  disabled={addingCandidate || pdfBusy}
                  className="hr-btn-primary px-5 py-2 text-xs cursor-pointer"
                >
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
