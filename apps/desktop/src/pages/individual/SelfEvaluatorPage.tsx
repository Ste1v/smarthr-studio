import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
  rewriteCvBulletsWithAI,
  RubricBreakdownCard,
  useI18n,
  type CVRewriteResult,
  type IndividualCVEvaluation,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

const SAMPLE_ROLE = 'Senior Full-Stack Engineer';
const SAMPLE_JD =
  'We are looking for a Senior Full-Stack Engineer with React, TypeScript, Node.js, PostgreSQL, Supabase, REST APIs, CI/CD, and cloud security experience.';
const SAMPLE_CV = `ALEX RIVERA — Full-Stack Software Engineer
5+ years building B2B SaaS products with React, TypeScript, Node.js, and PostgreSQL.
Experience:
- Senior Software Engineer at CloudScale (2022–Present): Led React + TypeScript dashboard redesign, reduced API latency by 42%, shipped automated GitHub Actions CI/CD pipelines.
- Software Engineer at FinLink (2020–2022): Built PostgreSQL schemas with Row Level Security, REST APIs, and PDF reporting workflows.
Skills: React, TypeScript, Node.js, PostgreSQL, Supabase, Tailwind CSS, GitHub Actions.`;

const AtsCircleGauge: React.FC<{ score: number }> = ({ score }) => {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor =
    score >= 80 ? '#10b981' : score >= 65 ? 'var(--brand-accent)' : '#f59e0b';

  return (
    <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="6"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
          {score}%
        </span>
        <span className="text-[9px] font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
          ATS
        </span>
      </div>
    </div>
  );
};

export const SelfEvaluatorPage: React.FC = () => {
  const { t, lang } = useI18n();
  const {
    individualEvaluations,
    runIndividualEvaluation,
    deleteIndividualEvaluation,
  } = useWorkspace();

  const [targetRole, setTargetRole] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [cvFilename, setCvFilename] = useState('');
  const [cvText, setCvText] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [copiedTips, setCopiedTips] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [rewriteResult, setRewriteResult] = useState<CVRewriteResult | null>(null);
  const [copiedRewriteKey, setCopiedRewriteKey] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeResult, setActiveResult] = useState<IndividualCVEvaluation | null>(
    individualEvaluations[0] || null
  );

  useEffect(() => {
    setRewriteResult(null);
  }, [activeResult?.id]);

  useEffect(() => {
    if (!activeResult && individualEvaluations.length > 0) {
      setActiveResult(individualEvaluations[0]);
    }
  }, [individualEvaluations, activeResult]);

  const breakdownData = useMemo(() => {
    if (!activeResult) return [];
    const r = activeResult.rubric || deriveDemoRubric(activeResult.ats_score);
    return [
      { label: t.desktop.metricKeywords, score: Math.round((r.skills / 40) * 100) },
      { label: t.desktop.metricRoleFit, score: Math.round((r.experience / 25) * 100) },
      { label: t.desktop.metricImpact, score: Math.round((r.impact / 15) * 100) },
      { label: t.desktop.metricStructure, score: Math.round(((r.education + r.formatting) / 20) * 100) },
    ];
  }, [activeResult, t]);

  const trendData = useMemo(() => {
    return [...individualEvaluations]
      .reverse()
      .map((ev, idx) => ({
        name: `#${idx + 1}`,
        score: ev.ats_score,
      }));
  }, [individualEvaluations]);

  function handleLoadSample() {
    setTargetRole(SAMPLE_ROLE);
    setJobDesc(SAMPLE_JD);
    setCvFilename('Alex_Rivera_Sample_CV.pdf');
    setCvText(SAMPLE_CV);
    setErrorMsg('');
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvFilename(file.name);
    setPdfBusy(true);
    setErrorMsg('');
    try {
      const extracted = await extractTextFromPdf(file);
      if (extracted) {
        setCvText(extracted);
      } else {
        setErrorMsg(t.common.pdfError);
      }
    } catch {
      setErrorMsg(t.common.pdfError);
    } finally {
      setPdfBusy(false);
    }
  }

  async function handleEvaluate(e: React.FormEvent) {
    e.preventDefault();
    if (!targetRole.trim() || !cvText.trim()) return;
    setEvaluating(true);
    setErrorMsg('');
    try {
      const created = await runIndividualEvaluation({
        target_role: targetRole.trim(),
        job_description: jobDesc.trim(),
        cv_filename: cvFilename || 'pasted-cv.txt',
        cv_text: cvText.trim(),
      });
      setActiveResult(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setEvaluating(false);
    }
  }

  async function handleCopyTips() {
    if (!activeResult?.tips?.length) return;
    try {
      await navigator.clipboard.writeText(activeResult.tips.map((tip) => `• ${tip}`).join('\n'));
      setCopiedTips(true);
      setTimeout(() => setCopiedTips(false), 2000);
    } catch {
      // Ignore clipboard rejection
    }
  }

  async function handleRewriteCv() {
    if (!activeResult) return;
    setRewriting(true);
    setErrorMsg('');
    try {
      const res = await rewriteCvBulletsWithAI({
        cvText: activeResult.cv_text,
        targetRole: activeResult.target_role,
        jobDescription: activeResult.job_description,
        language: lang,
      });
      setRewriteResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setRewriting(false);
    }
  }

  async function copyRewriteText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRewriteKey(key);
      setTimeout(() => setCopiedRewriteKey(''), 2000);
    } catch {
      // Ignore clipboard rejection
    }
  }

  async function handleDelete(id: string) {
    setErrorMsg('');
    try {
      await deleteIndividualEvaluation(id);
      if (activeResult?.id === id) setActiveResult(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.selfEvalTitle}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.selfEvalSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
          {t.desktop.loadSampleCv}
        </button>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Input Form */}
        <form onSubmit={handleEvaluate} className="hr-card p-6 lg:col-span-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.targetRole} *
            </label>
            <input
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder={t.desktop.targetRolePlaceholder}
              className="hr-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.targetJd}
            </label>
            <textarea
              rows={3}
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder={t.desktop.targetJdPlaceholder}
              className="hr-input w-full px-3.5 py-2 text-xs"
            />
          </div>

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
              rows={6}
              required
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              className="hr-input w-full px-3.5 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={evaluating}
            className="hr-btn-primary w-full py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {evaluating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {evaluating ? t.desktop.evaluating : t.desktop.evaluateMyCv}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-5">
          {activeResult ? (
            <div className="hr-card p-6 space-y-5">
              <div className="flex items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {t.desktop.atsReadiness}
                  </p>
                  <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                    {activeResult.target_role}
                  </h2>
                </div>

                <AtsCircleGauge score={activeResult.ats_score} />
              </div>

              {activeResult.summary && (
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {activeResult.summary}
                </p>
              )}

              {/* 5-Pillar Weighted ATS Rubric */}
              <RubricBreakdownCard
                rubric={activeResult.rubric || deriveDemoRubric(activeResult.ats_score)}
                lang={lang}
              />

              {/* ATS Breakdown BarChart */}
              <div
                className="p-4 rounded-xl border space-y-2.5"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
              >
                <p className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                  <BarChart3 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
                  {t.desktop.chartAtsBreakdown}
                </p>
                <div className="h-40 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={breakdownData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="score" name="%" radius={[8, 8, 0, 0]} maxBarSize={42}>
                        {breakdownData.map((entry, idx) => (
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div
                  className="p-4 rounded-xl space-y-2"
                  style={{ backgroundColor: 'var(--status-success-bg)' }}
                >
                  <p
                    className="font-bold flex items-center gap-1.5"
                    style={{ color: 'var(--status-success-text)' }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {t.desktop.strengths}
                  </p>
                  <ul className="space-y-1.5 ps-4 list-disc" style={{ color: 'var(--text-primary)' }}>
                    {(activeResult.strengths || []).map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div
                  className="p-4 rounded-xl space-y-2"
                  style={{ backgroundColor: 'var(--status-warning-bg)' }}
                >
                  <p
                    className="font-bold flex items-center gap-1.5"
                    style={{ color: 'var(--status-warning-text)' }}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    {t.desktop.gapsToFix}
                  </p>
                  <ul className="space-y-1.5 ps-4 list-disc" style={{ color: 'var(--text-primary)' }}>
                    {(activeResult.gaps || []).map((g, idx) => (
                      <li key={idx}>{g}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div
                className="p-4 rounded-xl border space-y-2 text-xs"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold flex items-center gap-1.5" style={{ color: 'var(--brand-primary)' }}>
                    <Lightbulb className="w-4 h-4" />
                    {t.desktop.actionableTips}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyTips}
                    className="hr-btn-secondary px-2.5 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedTips ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedTips ? t.common.copied : t.desktop.copyTips}
                  </button>
                </div>
                <ul className="space-y-1.5 ps-4 list-disc" style={{ color: 'var(--text-secondary)' }}>
                  {(activeResult.tips || []).map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>

              {/* AI CV Rewriter (Summary + High-Impact Bullets) */}
              <div
                className="p-4 rounded-2xl border space-y-3 text-xs"
                style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold flex items-center gap-1.5" style={{ color: 'var(--brand-accent)' }}>
                    <Wand2 className="w-4 h-4" />
                    {lang === 'ar'
                      ? 'إعادة صياغة ذكية للسيرة الذاتية (AI Rewriter)'
                      : lang === 'tr'
                        ? 'AI Özgeçmiş Yeniden Yazıcı (ATS)'
                        : 'AI ATS Resume Rewriter'}
                  </p>
                  <button
                    type="button"
                    disabled={rewriting}
                    onClick={handleRewriteCv}
                    className="hr-btn-primary px-3.5 py-1.5 text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {rewriting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    {rewriting
                      ? lang === 'ar'
                        ? 'جاري الصياغة...'
                        : lang === 'tr'
                          ? 'Yazılıyor...'
                          : 'Rewriting...'
                      : rewriteResult
                        ? lang === 'ar'
                          ? 'إعادة الصياغة'
                          : lang === 'tr'
                            ? 'Yeniden Üret'
                            : 'Regenerate'
                        : lang === 'ar'
                          ? 'تحسين وصياغة النقاط بالذكاء الاصطناعي'
                          : lang === 'tr'
                            ? 'AI ile Güçlendir'
                            : 'Rewrite Summary & Bullets'}
                  </button>
                </div>

                {rewriteResult && (
                  <div className="space-y-3 pt-1 hr-tab-panel">
                    {rewriteResult.improvedSummary && (
                      <div
                        className="p-3 rounded-xl border space-y-1.5"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {lang === 'ar'
                              ? 'الملخص المهني المقترح (ATS):'
                              : lang === 'tr'
                                ? 'Önerilen Profesyonel Özet:'
                                : 'Suggested ATS Summary:'}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyRewriteText(rewriteResult.improvedSummary, 'summary')}
                            className="hr-btn-secondary px-2 py-1 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedRewriteKey === 'summary' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {copiedRewriteKey === 'summary' ? t.common.copied : t.common.copy}
                          </button>
                        </div>
                        <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          {rewriteResult.improvedSummary}
                        </p>
                      </div>
                    )}

                    {rewriteResult.improvedBullets.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {lang === 'ar'
                              ? 'نقاط خبرة محسّنة جاهزة للنسخ:'
                              : lang === 'tr'
                                ? 'Kopyalamaya Hazır Güçlendirilmiş Maddeler:'
                                : 'Upgraded Achievement Bullets:'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyRewriteText(
                                rewriteResult.improvedBullets.map((b) => `• ${b}`).join('\n'),
                                'bullets'
                              )
                            }
                            className="hr-btn-secondary px-2 py-1 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedRewriteKey === 'bullets' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {copiedRewriteKey === 'bullets' ? t.common.copied : t.common.copy}
                          </button>
                        </div>
                        <ul className="space-y-1.5 ps-4 list-disc" style={{ color: 'var(--text-secondary)' }}>
                          {rewriteResult.improvedBullets.map((b, i) => (
                            <li key={i} className="leading-relaxed">
                              {b}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hr-card p-12 text-center space-y-2">
              <FileText className="w-9 h-9 mx-auto opacity-35" />
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {t.desktop.selfEvalSubtitle}
              </p>
            </div>
          )}

          {/* ATS Score Progress AreaChart */}
          {trendData.length > 1 && (
            <div className="hr-card p-5 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <TrendingUp className="w-4 h-4" style={{ color: 'var(--chart-4)' }} />
                {t.desktop.chartAtsTrend}
              </h3>
              <div className="h-36 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 6, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="var(--chart-2)"
                      fill="var(--chart-2)"
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Evaluation History */}
          <div className="hr-card p-5 space-y-3">
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {t.desktop.pastEvaluations} ({individualEvaluations.length})
            </h3>
            {individualEvaluations.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>
                {t.common.noDataYet}
              </p>
            ) : (
              <div className="space-y-2">
                {individualEvaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl border flex items-center justify-between gap-3"
                    style={{
                      backgroundColor:
                        activeResult?.id === ev.id ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveResult(ev)}
                      className="text-start flex-1 min-w-0 cursor-pointer"
                    >
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {ev.target_role}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {new Date(ev.created_at).toLocaleDateString()} · {ev.cv_filename}
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-bold"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--brand-primary)',
                        }}
                      >
                        {ev.ats_score}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(ev.id)}
                        aria-label={t.common.delete}
                        className="p-1.5 rounded-lg hover:opacity-75 cursor-pointer"
                        style={{ color: 'var(--status-danger-text)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
