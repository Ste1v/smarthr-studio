import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  extractTextFromPdf,
  useI18n,
  type IndividualCVEvaluation,
} from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

export const SelfEvaluatorPage: React.FC = () => {
  const { t } = useI18n();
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
  const [errorMsg, setErrorMsg] = useState('');
  const [activeResult, setActiveResult] = useState<IndividualCVEvaluation | null>(
    individualEvaluations[0] || null
  );

  useEffect(() => {
    if (!activeResult && individualEvaluations.length > 0) {
      setActiveResult(individualEvaluations[0]);
    }
  }, [individualEvaluations, activeResult]);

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
      <div>
        <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
          {t.desktop.selfEvalTitle}
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {t.desktop.selfEvalSubtitle}
        </p>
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

                <div
                  className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-bold shrink-0"
                  style={{
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary)',
                  }}
                >
                  <span className="text-xl leading-none">{activeResult.ats_score}%</span>
                  <span className="text-[10px] font-medium mt-0.5">ATS</span>
                </div>
              </div>

              {activeResult.summary && (
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {activeResult.summary}
                </p>
              )}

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
                <p className="font-bold flex items-center gap-1.5" style={{ color: 'var(--brand-primary)' }}>
                  <Lightbulb className="w-4 h-4" />
                  {t.desktop.actionableTips}
                </p>
                <ul className="space-y-1.5 ps-4 list-disc" style={{ color: 'var(--text-secondary)' }}>
                  {(activeResult.tips || []).map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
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
