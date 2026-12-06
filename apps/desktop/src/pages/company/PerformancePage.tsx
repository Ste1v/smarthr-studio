import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  TrendingUp,
  Users,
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
import { exportEmployeesToCsv } from '../../utils/screeningHelpers';
import { AddTeamMemberModal } from '../../components/AddTeamMemberModal';

interface PerformancePageProps {
  initialEmployeeId?: string | null;
}

export const PerformancePage: React.FC<PerformancePageProps> = ({ initialEmployeeId = null }) => {
  const { t, dir, lang } = useI18n();
  const {
    employees,
    departments,
    reviews,
    savePerformanceReview,
    generateReviewAIAdvice,
  } = useWorkspace();

  const [selectedDept, setSelectedDept] = useState<string | null>(null);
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
  const [showAddEmp, setShowAddEmp] = useState(false);

  // Sync direct navigation from EmployeesPage (only when initialEmployeeId changes)
  useEffect(() => {
    if (initialEmployeeId) {
      const target = employees.find((e) => e.id === initialEmployeeId);
      if (target) {
        setSelectedDept(target.department || null);
        setSelectedEmpId(target.id);
      }
    } else {
      setSelectedEmpId('');
      setSelectedDept(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEmployeeId]);

  const L = {
    allDepts: lang === 'ar' ? 'جميع الأقسام' : lang === 'tr' ? 'Tüm Departmanlar' : 'All Departments',
    backToDepts: lang === 'ar' ? 'العودة للأقسام' : lang === 'tr' ? 'Departmanlara Dön' : 'Back to Departments',
    backToDept: lang === 'ar' ? 'العودة للقسم' : lang === 'tr' ? 'Departmana Dön' : 'Back to Department',
    overviewHeading:
      lang === 'ar'
        ? 'نظرة عامة على أداء الأقسام'
        : lang === 'tr'
          ? 'Departman Performans Özeti'
          : 'Departments Performance Overview',
    deptChartTitle:
      lang === 'ar'
        ? 'متوسط الأداء حسب القسم (/5)'
        : lang === 'tr'
          ? 'Departmana Göre Ortalama Puan (/5)'
          : 'Average Performance by Department (/5)',
    deptEmployeesTitle:
      lang === 'ar'
        ? 'موظفو القسم — اختر موظفاً لاستعراض تقييمه التفصيلي'
        : lang === 'tr'
          ? 'Departman Çalışanları — Detay için bir çalışan seçin'
          : 'Department Team — Select an employee for detailed evaluation',
    viewDept: lang === 'ar' ? 'دخول القسم' : lang === 'tr' ? 'Departmana Gir' : 'Open Department',
    viewDetail: lang === 'ar' ? 'التقييم التفصيلي' : lang === 'tr' ? 'Detaylı Değerlendirme' : 'Detailed Review',
    reviewedLabel: lang === 'ar' ? 'مُقيّم' : lang === 'tr' ? 'değerlendirildi' : 'reviewed',
    noRatingYet: lang === 'ar' ? 'لم يُقيّم بعد' : lang === 'tr' ? 'Henüz puanlanmadı' : 'Not rated yet',
    topPerformer: lang === 'ar' ? 'الأعلى تقييماً في القسم' : lang === 'tr' ? 'En Yüksek Puan' : 'Top Performer',
    deptCountLabel: lang === 'ar' ? 'الأقسام النشطة' : lang === 'tr' ? 'Aktif Departman' : 'Active Departments',
    exportExcel:
      lang === 'ar'
        ? 'تصدير الموظفين Excel'
        : lang === 'tr'
          ? 'Excel\'e Aktar'
          : 'Export Excel',
  };

  const latestReviewByEmp = useMemo(() => {
    const map = new Map<string, (typeof reviews)[number]>();
    reviews.forEach((r) => {
      if (!map.has(r.employee_id)) {
        map.set(r.employee_id, r);
      }
    });
    return map;
  }, [reviews]);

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

  // Level 1: Company-wide & per-department summaries
  const departmentSummaries = useMemo(() => {
    const allDeptNames = Array.from(
      new Set([
        ...departments,
        ...employees.map((e) => e.department).filter(Boolean),
      ])
    ).sort((a, b) => a.localeCompare(b));

    return allDeptNames.map((dept) => {
      const members = employees.filter((e) => e.department === dept);
      const scores = members
        .map((m) => latestReviewByEmp.get(m.id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .map((r) => Number(r.overall_score || 0));
      const avg =
        scores.length > 0
          ? Number((scores.reduce((s, n) => s + n, 0) / scores.length).toFixed(2))
          : 0;
      const promoReady = scores.filter((s) => s >= 4.2).length;
      return {
        name: dept,
        memberCount: members.length,
        reviewedCount: scores.length,
        avgScore: avg,
        promoReady,
      };
    });
  }, [departments, employees, latestReviewByEmp]);

  const companyMetrics = useMemo(() => {
    const allLatest = Array.from(latestReviewByEmp.values()).map((r) => Number(r.overall_score || 0));
    const avg =
      allLatest.length > 0
        ? Number((allLatest.reduce((a, b) => a + b, 0) / allLatest.length).toFixed(2))
        : 0;
    const promoReady = allLatest.filter((s) => s >= 4.2).length;
    return {
      totalEmployees: employees.length,
      avgScore: avg,
      promoReady,
      deptCount: departmentSummaries.length,
    };
  }, [employees.length, latestReviewByEmp, departmentSummaries.length]);

  // Level 2: Employees in selected department
  const deptEmployees = useMemo(() => {
    if (!selectedDept) return [];
    return employees.filter((e) => e.department === selectedDept);
  }, [employees, selectedDept]);

  const deptComparisonData = useMemo(() => {
    return deptEmployees
      .map((emp) => {
        const latest = latestReviewByEmp.get(emp.id);
        return {
          id: emp.id,
          name: emp.full_name.length > 14 ? `${emp.full_name.slice(0, 14)}…` : emp.full_name,
          score: latest ? Number(latest.overall_score) : 0,
        };
      })
      .filter((item) => item.score > 0);
  }, [deptEmployees, latestReviewByEmp]);

  const deptSummary = useMemo(
    () => departmentSummaries.find((d) => d.name === selectedDept) || null,
    [departmentSummaries, selectedDept]
  );

  const deptTopPerformer = useMemo(() => {
    let best: { name: string; score: number } | null = null;
    deptEmployees.forEach((emp) => {
      const r = latestReviewByEmp.get(emp.id);
      if (r && (!best || Number(r.overall_score) > best.score)) {
        best = { name: emp.full_name, score: Number(r.overall_score) };
      }
    });
    return best as { name: string; score: number } | null;
  }, [deptEmployees, latestReviewByEmp]);

  // Level 3: Selected Employee Details
  const selectedEmployee = employees.find((e) => e.id === selectedEmpId) || null;

  const employeeReviews = useMemo(
    () => reviews.filter((r) => r.employee_id === selectedEmpId),
    [reviews, selectedEmpId]
  );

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
      setTimeout(() => setSavedBanner(false), 3000);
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
      const rec = await generateReviewAIAdvice({
        employee: selectedEmployee,
        scores: { kpi, commitment, teamwork, initiative },
        notes: notes.trim(),
      });
      setAiAdvice(rec);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleCopyAdvice() {
    if (!aiAdvice) return;
    try {
      await navigator.clipboard.writeText(aiAdvice);
      setCopiedAdvice(true);
      setTimeout(() => setCopiedAdvice(false), 2000);
    } catch {
      // Ignore clipboard rejection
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.desktop.navPerformance}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.performanceSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {employees.length > 0 && (
            <button
              type="button"
              onClick={() =>
                exportEmployeesToCsv(
                  selectedDept ? deptEmployees : employees,
                  reviews,
                  lang,
                  selectedDept || undefined
                )
              }
              className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {selectedDept ? `${L.exportExcel} (${selectedDept})` : L.exportExcel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddEmp(true)}
            className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.desktop.addEmployee}
          </button>
        </div>
      </div>

      {/* Breadcrumb Navigation when inside a Department or Employee */}
      {(selectedDept || selectedEmployee) && (
        <nav className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setSelectedEmpId('');
              setSelectedDept(null);
            }}
            className="hr-btn-secondary px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            {L.allDepts}
          </button>

          {selectedDept && (
            <>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 opacity-50" />
              <button
                type="button"
                onClick={() => setSelectedEmpId('')}
                className="px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: selectedEmployee ? 'var(--bg-app)' : 'var(--brand-primary-soft)',
                  color: selectedEmployee ? 'var(--text-secondary)' : 'var(--brand-accent)',
                }}
              >
                {selectedDept}
              </button>
            </>
          )}

          {selectedEmployee && (
            <>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 opacity-50" />
              <span
                className="px-3 py-1.5 rounded-xl font-bold"
                style={{
                  backgroundColor: 'var(--brand-primary-soft)',
                  color: 'var(--brand-accent)',
                }}
              >
                {selectedEmployee.full_name}
              </span>
            </>
          )}
        </nav>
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

      {employees.length === 0 ? (
        <div className="hr-card p-12 text-center space-y-3">
          <Users className="w-9 h-9 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.noEmployeesYet}
          </p>
        </div>
      ) : !selectedDept && !selectedEmployee ? (
        /* ================================================================
           LEVEL 1: Company-Wide Performance Overview + Departments Grid
           ================================================================ */
        <div className="space-y-6 hr-tab-panel">
          {/* Company Performance KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.kpiTotalEmployees}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {companyMetrics.totalEmployees}
              </p>
            </div>
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.kpiAvgPerformance}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--brand-accent)' }}>
                {companyMetrics.avgScore > 0 ? `${companyMetrics.avgScore} / 5` : '—'}
              </p>
            </div>
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.promoReadyBadge}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--status-success-text)' }}>
                {companyMetrics.promoReady}
              </p>
            </div>
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {L.deptCountLabel}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {companyMetrics.deptCount}
              </p>
            </div>
          </div>

          {/* Departments Average Performance BarChart */}
          {departmentSummaries.some((d) => d.avgScore > 0) && (
            <div className="hr-card p-5 space-y-3">
              <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <BarChart3 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
                {L.deptChartTitle}
              </h2>
              <div className="h-48 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={departmentSummaries.filter((d) => d.avgScore > 0)}
                    margin={{ top: 6, right: 16, left: -16, bottom: 0 }}
                  >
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
                    <Bar dataKey="avgScore" name={t.desktop.kpiAvgPerformance} radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {departmentSummaries
                        .filter((d) => d.avgScore > 0)
                        .map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.avgScore >= 4.2 ? 'var(--chart-4)' : 'var(--chart-2)'}
                          />
                        ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Clickable Departments Cards Grid */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Building2 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
              {L.overviewHeading}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {departmentSummaries.map((dept) => {
                const badge = dept.avgScore > 0 ? tierBadge(dept.avgScore) : null;
                const pct = Math.round((dept.avgScore / 5) * 100);
                return (
                  <button
                    key={dept.name}
                    type="button"
                    onClick={() => setSelectedDept(dept.name)}
                    className="hr-card hr-glass-hover p-5 text-start space-y-3.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: 'var(--brand-primary-soft)',
                            color: 'var(--brand-accent)',
                          }}
                        >
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            {dept.name}
                          </h3>
                          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {dept.memberCount} {t.desktop.kpiTotalEmployees} · {dept.reviewedCount}{' '}
                            {L.reviewedLabel}
                          </p>
                        </div>
                      </div>

                      <span
                        className="text-lg font-bold shrink-0"
                        dir="ltr"
                        style={{ color: dept.avgScore > 0 ? 'var(--brand-accent)' : 'var(--text-muted)' }}
                      >
                        {dept.avgScore > 0 ? `${dept.avgScore}/5` : '—'}
                      </span>
                    </div>

                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--border-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: dept.avgScore >= 4.2 ? '#10b981' : 'var(--brand-accent)',
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      {badge ? (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{ backgroundColor: badge.bg, color: badge.text }}
                        >
                          {badge.label}
                        </span>
                      ) : (
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {L.noRatingYet}
                        </span>
                      )}

                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{ color: 'var(--brand-accent)' }}
                      >
                        {L.viewDept}
                        <ArrowLeft className="w-3.5 h-3.5 ltr:rotate-180" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : selectedDept && !selectedEmployee ? (
        /* ================================================================
           LEVEL 2: Department Overview + Department Employees List
           ================================================================ */
        <div className="space-y-6 hr-tab-panel">
          {/* Department Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {selectedDept} — {t.desktop.kpiTotalEmployees}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {deptEmployees.length}
              </p>
            </div>
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {t.desktop.kpiAvgPerformance}
              </p>
              <p className="text-2xl font-bold" style={{ color: 'var(--brand-accent)' }}>
                {deptSummary && deptSummary.avgScore > 0 ? `${deptSummary.avgScore} / 5` : '—'}
              </p>
            </div>
            <div className="hr-card p-5 space-y-1">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {L.topPerformer}
              </p>
              <p className="text-base font-bold truncate" style={{ color: 'var(--status-success-text)' }}>
                {deptTopPerformer
                  ? `${deptTopPerformer.name} (${deptTopPerformer.score.toFixed(1)}/5)`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Department Employees Performance BarChart */}
          {deptComparisonData.length > 0 && (
            <div className="hr-card p-5 space-y-3">
              <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <BarChart3 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
                {t.desktop.chartTeamComparison} — {selectedDept}
              </h2>
              <div className="h-44 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptComparisonData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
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
                      {deptComparisonData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={entry.score >= 4.2 ? 'var(--chart-4)' : 'var(--chart-2)'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Department Employees Grid */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Users className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
              {L.deptEmployeesTitle} ({deptEmployees.length})
            </h2>

            {deptEmployees.length === 0 ? (
              <div className="hr-card p-10 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t.desktop.noEmployeesYet}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {deptEmployees.map((emp) => {
                  const latest = latestReviewByEmp.get(emp.id);
                  const empTier = latest ? tierBadge(Number(latest.overall_score)) : null;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => setSelectedEmpId(emp.id)}
                      className="hr-card hr-glass-hover p-5 text-start flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                          {emp.full_name}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                          {emp.role_title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {empTier ? (
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                              style={{ backgroundColor: empTier.bg, color: empTier.text }}
                            >
                              {empTier.label}
                            </span>
                          ) : (
                            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {L.noRatingYet}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span
                          dir="ltr"
                          className="px-3 py-1 rounded-xl text-sm font-bold"
                          style={{
                            backgroundColor: 'var(--bg-app)',
                            color: latest ? 'var(--brand-accent)' : 'var(--text-muted)',
                          }}
                        >
                          {latest ? `${Number(latest.overall_score).toFixed(1)}/5` : '—'}
                        </span>
                        <span
                          className="text-[11px] font-semibold inline-flex items-center gap-1"
                          style={{ color: 'var(--brand-accent)' }}
                        >
                          {L.viewDetail}
                          <ArrowLeft className="w-3 h-3 ltr:rotate-180" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* ================================================================
           LEVEL 3: Detailed Employee Performance Evaluation + Charts + AI
           ================================================================ */
        selectedEmployee && (
          <div className="space-y-5 hr-tab-panel">
            {/* Employee Header Card */}
            <div className="hr-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                    {selectedEmployee.full_name}
                  </h2>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                    style={{ backgroundColor: currentTier.bg, color: currentTier.text }}
                  >
                    {currentTier.label}
                  </span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {selectedEmployee.role_title} · {selectedEmployee.department} ·{' '}
                  <span dir="ltr" className="inline-block">
                    {selectedEmployee.email}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-end">
                  <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    {t.desktop.kpiAvgPerformance}
                  </p>
                  <p className="text-2xl font-bold" style={{ color: 'var(--brand-accent)' }}>
                    {currentAvg.toFixed(2)}{' '}
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      / 5
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {/* Sliders & Review Form */}
              <form onSubmit={handleSaveReview} className="hr-card p-5 space-y-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.periodLabel}
                  </label>
                  <input
                    type="text"
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-3.5">
                  {criteria.map((c) => (
                    <div key={c.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {c.label}
                        </span>
                        <span className="font-bold" style={{ color: 'var(--brand-accent)' }}>
                          {c.value} / 5
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={c.value}
                        onChange={(e) => c.setter(Number(e.target.value))}
                        className="w-full accent-[var(--brand-accent)] cursor-pointer"
                      />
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

              {/* Radar + Historical Trend Charts */}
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
        )
      )}

      {/* Transparent Icy Liquid Glass Add Team Member Modal */}
      <AddTeamMemberModal
        open={showAddEmp}
        initialDepartment={selectedDept || ''}
        onClose={() => setShowAddEmp(false)}
      />
    </div>
  );
};
