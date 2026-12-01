import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';
import { exportHtmlReport } from '../../utils/printReport';

export const PerformancePage: React.FC = () => {
  const { t, dir } = useI18n();
  const {
    employees,
    reviews,
    addEmployee,
    savePerformanceReview,
    generateReviewAIAdvice,
  } = useWorkspace();

  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [periodLabel, setPeriodLabel] = useState('Q2 2026');
  const [kpi, setKpi] = useState(4);
  const [commitment, setCommitment] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [initiative, setInitiative] = useState(4);
  const [notes, setNotes] = useState('');
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [copiedAdvice, setCopiedAdvice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Add employee modal
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newDept, setNewDept] = useState('Engineering');

  useEffect(() => {
    if (!showAddEmp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddEmp(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddEmp]);

  useEffect(() => {
    if (!selectedEmpId && employees.length > 0) {
      setSelectedEmpId(employees[0].id);
    }
  }, [employees, selectedEmpId]);

  const selectedEmployee = employees.find((e) => e.id === selectedEmpId) || null;

  const employeeReviews = useMemo(
    () => reviews.filter((r) => r.employee_id === selectedEmpId),
    [reviews, selectedEmpId]
  );

  // Sync sliders with latest review when switching employee
  useEffect(() => {
    const latest = employeeReviews[0];
    if (latest) {
      setKpi(latest.kpi_score);
      setCommitment(latest.commitment_score);
      setTeamwork(latest.teamwork_score);
      setInitiative(latest.initiative_score);
      setNotes(latest.notes || '');
      setAiAdvice(latest.ai_recommendation || '');
    } else {
      setKpi(4);
      setCommitment(4);
      setTeamwork(4);
      setInitiative(4);
      setNotes('');
      setAiAdvice('');
    }
  }, [selectedEmpId, employeeReviews.length]);

  const teamComparisonData = useMemo(() => {
    return employees
      .map((emp) => {
        const latest = reviews.find((r) => r.employee_id === emp.id);
        return {
          id: emp.id,
          name: emp.full_name.length > 14 ? `${emp.full_name.slice(0, 14)}…` : emp.full_name,
          score: latest ? Number(latest.overall_score) : 0,
        };
      })
      .filter((item) => item.score > 0);
  }, [employees, reviews]);

  const trendData = useMemo(() => {
    return [...employeeReviews]
      .reverse()
      .map((r) => ({
        period: r.period_label,
        score: Number(r.overall_score),
      }));
  }, [employeeReviews]);

  const radarData = [
    { metric: t.desktop.criteriaKpiShort, score: kpi, fullMark: 5 },
    { metric: t.desktop.criteriaCommitmentShort, score: commitment, fullMark: 5 },
    { metric: t.desktop.criteriaTeamworkShort, score: teamwork, fullMark: 5 },
    { metric: t.desktop.criteriaInitiativeShort, score: initiative, fullMark: 5 },
  ];

  const currentAvg = Number(((kpi + commitment + teamwork + initiative) / 4).toFixed(2));

  const tierBadge = (score: number) => {
    if (score >= 4.2) {
      return {
        label: t.desktop.promoReadyBadge,
        bg: 'var(--status-success-bg)',
        text: 'var(--status-success-text)',
      };
    }
    if (score >= 3.4) {
      return {
        label: t.desktop.solidPerformerBadge,
        bg: 'var(--status-info-bg)',
        text: 'var(--status-info-text)',
      };
    }
    return {
      label: t.desktop.coachingNeededBadge,
      bg: 'var(--status-warning-bg)',
      text: 'var(--status-warning-text)',
    };
  };

  const currentTier = tierBadge(currentAvg);

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEmployee) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await savePerformanceReview({
        employee_id: selectedEmployee.id,
        period_label: periodLabel.trim() || 'Q2 2026',
        kpi_score: kpi,
        commitment_score: commitment,
        teamwork_score: teamwork,
        initiative_score: initiative,
        notes: notes.trim(),
        ai_recommendation: aiAdvice || null,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateAdvice() {
    if (!selectedEmployee) return;
    setGeneratingAi(true);
    setErrorMsg('');
    try {
      const latestId = employeeReviews[0]?.id;
      const advice = await generateReviewAIAdvice({
        employee: selectedEmployee,
        scores: { kpi, commitment, teamwork, initiative },
        notes,
        reviewId: latestId,
      });
      setAiAdvice(advice);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleCopyAdvice() {
    if (!aiAdvice) return;
    await navigator.clipboard.writeText(aiAdvice);
    setCopiedAdvice(true);
    setTimeout(() => setCopiedAdvice(false), 2000);
  }

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    setErrorMsg('');
    try {
      await addEmployee({
        full_name: newName.trim(),
        email: newEmail.trim(),
        role_title: newRole.trim() || 'Team Member',
        department: newDept.trim() || 'General',
      });
      setNewName('');
      setNewEmail('');
      setNewRole('');
      setShowAddEmp(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    }
  }

  const criteria = [
    { label: t.desktop.criteriaKpi, value: kpi, setter: setKpi },
    { label: t.desktop.criteriaCommitment, value: commitment, setter: setCommitment },
    { label: t.desktop.criteriaTeamwork, value: teamwork, setter: setTeamwork },
    { label: t.desktop.criteriaInitiative, value: initiative, setter: setInitiative },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.navPerformance}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.performanceSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddEmp(true)}
          className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.desktop.addEmployee}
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

      {/* Team Performance Comparison BarChart */}
      {teamComparisonData.length > 0 && (
        <div className="hr-card p-5 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <BarChart3 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
            {t.desktop.chartTeamComparison}
          </h2>
          <div className="h-44 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamComparisonData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" name={t.desktop.kpiAvgPerformance} radius={[8, 8, 0, 0]} maxBarSize={42}>
                  {teamComparisonData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={
                        entry.id === selectedEmpId
                          ? 'var(--brand-primary)'
                          : entry.score >= 4.2
                          ? 'var(--chart-4)'
                          : 'var(--chart-2)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {employees.length === 0 ? (
        <div className="hr-card p-12 text-center space-y-3">
          <Users className="w-9 h-9 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.noEmployeesYet}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Employee Roster Sidebar */}
          <div className="hr-card p-4 lg:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold px-1" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.selectEmployee} ({employees.length})
            </p>
            <div className="space-y-2 max-h-[560px] overflow-y-auto">
              {employees.map((emp) => {
                const active = emp.id === selectedEmpId;
                const latest = reviews.find((r) => r.employee_id === emp.id);
                const empTier = latest ? tierBadge(Number(latest.overall_score)) : null;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedEmpId(emp.id)}
                    className="w-full p-3.5 rounded-xl border text-start flex items-center justify-between gap-2 transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                      borderColor: active ? 'var(--brand-primary)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {emp.full_name}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {emp.role_title} · {emp.department}
                      </p>
                      {empTier && (
                        <span
                          className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: empTier.bg, color: empTier.text }}
                        >
                          {empTier.label}
                        </span>
                      )}
                    </div>
                    {latest && (
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-bold shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--brand-primary)',
                        }}
                      >
                        {Number(latest.overall_score).toFixed(1)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Evaluation Workspace */}
          {selectedEmployee && (
            <div className="lg:col-span-8 space-y-5">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <form onSubmit={handleSaveReview} className="hr-card p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                        {selectedEmployee.full_name}
                      </h2>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {selectedEmployee.role_title}
                      </p>
                    </div>
                    <div className="text-end space-y-1">
                      <span
                        className="inline-block px-3 py-1 rounded-xl text-sm font-bold"
                        style={{
                          backgroundColor: 'var(--brand-primary-soft)',
                          color: 'var(--brand-primary)',
                        }}
                      >
                        {currentAvg.toFixed(2)} / 5
                      </span>
                      <div>
                        <span
                          className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: currentTier.bg, color: currentTier.text }}
                        >
                          {currentTier.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {t.desktop.periodLabel}
                    </label>
                    <input
                      type="text"
                      value={periodLabel}
                      onChange={(e) => setPeriodLabel(e.target.value)}
                      className="hr-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="space-y-3">
                    {criteria.map((c) => (
                      <div key={c.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                            {c.label}
                          </span>
                          <span className="font-bold" style={{ color: 'var(--brand-primary)' }}>
                            {c.value} / 5
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => c.setter(n)}
                              className="py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                              style={{
                                backgroundColor:
                                  c.value === n ? 'var(--brand-primary)' : 'var(--bg-app)',
                                color:
                                  c.value === n ? 'var(--brand-on-primary)' : 'var(--text-secondary)',
                              }}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {t.desktop.reviewNotes}
                    </label>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="hr-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  {savedBanner && (
                    <p
                      className="text-xs font-semibold flex items-center gap-1.5"
                      style={{ color: 'var(--status-success-text)' }}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {t.common.save} ✓
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="hr-btn-primary flex-1 py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {t.desktop.saveEvaluation}
                    </button>

                    <button
                      type="button"
                      disabled={generatingAi}
                      onClick={handleGenerateAdvice}
                      className="hr-btn-secondary flex-1 py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {generatingAi ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
                      )}
                      {generatingAi ? t.desktop.generatingAdvice : t.desktop.generateAiAdvice}
                    </button>
                  </div>
                </form>

                {/* Radar + Trend Charts */}
                <div className="space-y-5">
                  <div className="hr-card p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
                      <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {t.desktop.performanceChartTitle}
                      </h3>
                    </div>

                    <div className="h-56 w-full" dir="ltr">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                          <PolarGrid stroke="var(--border-subtle)" />
                          <PolarAngleAxis
                            dataKey="metric"
                            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                          />
                          <PolarRadiusAxis
                            angle={30}
                            domain={[0, 5]}
                            tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                          />
                          <Radar
                            name={selectedEmployee.full_name}
                            dataKey="score"
                            stroke="var(--chart-1)"
                            fill="var(--chart-2)"
                            fillOpacity={0.32}
                          />
                          <Tooltip />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Historical Score Trend AreaChart */}
                  <div className="hr-card p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" style={{ color: 'var(--chart-4)' }} />
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {t.desktop.chartTrendTitle}
                        </h3>
                      </div>
                      <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {employeeReviews.length} {t.desktop.reviewHistoryTitle}
                      </span>
                    </div>

                    {trendData.length === 0 ? (
                      <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                        {t.common.noDataYet}
                      </p>
                    ) : (
                      <div className="h-36 w-full" dir="ltr">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={trendData} margin={{ top: 6, right: 12, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                            <XAxis dataKey="period" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                            <YAxis domain={[0, 5]} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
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
                    )}
                  </div>
                </div>
              </div>

              {/* AI Recommendation Output */}
              {aiAdvice && (
                <div className="hr-card p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {t.desktop.aiRecommendationTitle}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          exportHtmlReport({
                            title: selectedEmployee.full_name,
                            subtitle: `${selectedEmployee.role_title} · ${selectedEmployee.department} · ${periodLabel}`,
                            dir,
                            badges: [
                              { label: t.desktop.kpiAvgPerformance, value: `${currentAvg.toFixed(2)} / 5` },
                              { label: t.desktop.criteriaKpiShort, value: `${kpi}/5` },
                              { label: t.desktop.criteriaCommitmentShort, value: `${commitment}/5` },
                              { label: t.desktop.criteriaTeamworkShort, value: `${teamwork}/5` },
                              { label: t.desktop.criteriaInitiativeShort, value: `${initiative}/5` },
                            ],
                            sections: [
                              ...(notes ? [{ heading: t.desktop.reviewNotes, body: notes }] : []),
                              { heading: t.desktop.aiRecommendationTitle, body: aiAdvice },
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
                        onClick={handleCopyAdvice}
                        className="hr-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedAdvice ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedAdvice ? t.common.copied : t.desktop.copyAdvice}
                      </button>
                    </div>
                  </div>
                  <div
                    className="text-xs sm:text-sm leading-relaxed whitespace-pre-line p-4 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {aiAdvice}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add Employee Modal */}
      {showAddEmp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-employee-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="hr-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="add-employee-title" className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.desktop.newEmployeeTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddEmp(false)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.web.fullName} *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="hr-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.web.email} *
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="hr-input w-full px-3 py-2 text-sm rtl:text-right"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.roleTitle}
                  </label>
                  <input
                    type="text"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.department}
                  </label>
                  <input
                    type="text"
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddEmp(false)}
                  className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button type="submit" className="hr-btn-primary px-5 py-2 text-xs cursor-pointer">
                  {t.desktop.addEmployee}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
