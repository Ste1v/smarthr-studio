import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  CheckSquare,
  Download,
  FolderPlus,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Square,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';
import { AddTeamMemberModal } from '../../components/AddTeamMemberModal';
import { exportEmployeesToCsv } from '../../utils/screeningHelpers';

interface EmployeesPageProps {
  onInspectEmployee?: (employeeId: string) => void;
}

export const EmployeesPage: React.FC<EmployeesPageProps> = ({ onInspectEmployee }) => {
  const { t, lang } = useI18n();
  const { employees, departments, reviews, addDepartment, renameDepartment, deleteDepartment } =
    useWorkspace();

  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddDept, setShowAddDept] = useState(false);
  const [newDeptInput, setNewDeptInput] = useState('');
  const [openMenuDept, setOpenMenuDept] = useState<string | null>(null);
  const [renamingDept, setRenamingDept] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingDept, setDeletingDept] = useState<string | null>(null);
  const [deptBusy, setDeptBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!openMenuDept) return;
    const onDocClick = () => setOpenMenuDept(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuDept(null);
    };
    window.addEventListener('click', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenuDept]);

  const L = {
    title: lang === 'ar' ? 'الموظفون والأقسام' : lang === 'tr' ? 'Çalışanlar & Departmanlar' : 'Employees & Departments',
    subtitle:
      lang === 'ar'
        ? 'استعرض أقسام الشركة، تصفّح الموظفين حسب القسم، وأضف أعضاء جدد أو صدّر البيانات إلى Excel.'
        : lang === 'tr'
          ? 'Şirket departmanlarını yönetin, çalışanları filtreleyin ve Excel olarak dışa aktarın.'
          : 'Browse company departments, manage team members, and export full or department sheets to Excel.',
    addDept: lang === 'ar' ? 'إضافة قسم جديد' : lang === 'tr' ? 'Yeni Departman' : 'Add Department',
    deptPlaceholder:
      lang === 'ar'
        ? 'اسم القسم (مثال: التصميم، الهندسة الإلكترونية...)'
        : lang === 'tr'
          ? 'Departman adı (örn: Tasarım, Mühendislik...)'
          : 'Department name (e.g. Design, Engineering...)',
    allDepts: lang === 'ar' ? 'جميع الموظفين' : lang === 'tr' ? 'Tüm Çalışanlar' : 'All Employees',
    departmentsHeading: lang === 'ar' ? 'أقسام الشركة' : lang === 'tr' ? 'Şirket Departmanları' : 'Company Departments',
    employeeCount: lang === 'ar' ? 'موظف' : lang === 'tr' ? 'çalışan' : 'employees',
    exportAll: lang === 'ar' ? 'تصدير الكل Excel' : lang === 'tr' ? 'Tümünü Excel\'e Aktar' : 'Export All Excel',
    exportDept: lang === 'ar' ? 'تصدير القسم Excel' : lang === 'tr' ? 'Departmanı Aktar' : 'Export Dept Excel',
    exportSelected: lang === 'ar' ? 'تصدير المحددين Excel' : lang === 'tr' ? 'Seçilenleri Aktar' : 'Export Selected',
    selectAll: lang === 'ar' ? 'تحديد الكل' : lang === 'tr' ? 'Tümünü Seç' : 'Select All',
    searchPlaceholder:
      lang === 'ar'
        ? 'ابحث بالاسم، البريد، الوظيفة، أو القسم...'
        : lang === 'tr'
          ? 'Ad, e-posta, rol veya departman ara...'
          : 'Search by name, email, role, or department...',
    noEmployees:
      lang === 'ar'
        ? 'لا يوجد موظفون في هذا القسم حتى الآن.'
        : lang === 'tr'
          ? 'Bu departmanda henüz çalışan yok.'
          : 'No employees in this department yet.',
    latestRating: lang === 'ar' ? 'آخر تقييم' : lang === 'tr' ? 'Son Puan' : 'Latest Rating',
    exportSuccess:
      lang === 'ar'
        ? 'تم تصدير ملف Excel (CSV) بنجاح.'
        : lang === 'tr'
          ? 'Excel (CSV) dosyası dışa aktarıldı.'
          : 'Excel (CSV) exported successfully.',
    deptAdded:
      lang === 'ar'
        ? 'تمت إضافة القسم الجديد بنجاح.'
        : lang === 'tr'
          ? 'Yeni departman eklendi.'
          : 'New department added.',
    editDept: lang === 'ar' ? 'تعديل القسم' : lang === 'tr' ? 'Departmanı Düzenle' : 'Rename Department',
    deleteDept: lang === 'ar' ? 'حذف القسم' : lang === 'tr' ? 'Departmanı Sil' : 'Delete Department',
    deptRenamed:
      lang === 'ar'
        ? 'تم تعديل اسم القسم بنجاح.'
        : lang === 'tr'
          ? 'Departman adı güncellendi.'
          : 'Department renamed successfully.',
    deptDeleted:
      lang === 'ar'
        ? 'تم حذف القسم ونقل موظفيه إلى القسم العام بأمان.'
        : lang === 'tr'
          ? 'Departman silindi, çalışanlar Genel departmanına taşındı.'
          : 'Department deleted. Its members were safely moved to General.',
    deleteConfirmDesc:
      lang === 'ar'
        ? 'سيتم حذف هذا القسم من قائمة الشركة. إذا كان به موظفون، فسيتم نقلهم تلقائياً إلى قسم «عام» دون فقدان أي بيانات.'
        : lang === 'tr'
          ? 'Bu departman silinecek. İçindeki çalışanlar veri kaybı olmadan Genel departmanına taşınacaktır.'
          : 'This department will be removed. Any employees inside will be safely moved to General with zero data loss.',
  };

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const latestScoreByEmp = useMemo(() => {
    const map = new Map<string, number>();
    reviews.forEach((r) => {
      if (!map.has(r.employee_id)) {
        map.set(r.employee_id, Number(r.overall_score || 0));
      }
    });
    return map;
  }, [reviews]);

  const deptCounts = useMemo(() => {
    const counts = new Map<string, number>();
    departments.forEach((d) => counts.set(d, 0));
    employees.forEach((e) => {
      const d = (e.department || '').trim();
      if (d) counts.set(d, (counts.get(d) || 0) + 1);
    });
    return counts;
  }, [departments, employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (selectedDept !== 'ALL' && emp.department !== selectedDept) return false;
      if (!q) return true;
      return (
        emp.full_name.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.role_title.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [employees, selectedDept, searchQuery]);

  const allFilteredSelected =
    filteredEmployees.length > 0 && filteredEmployees.every((e) => selectedIds.includes(e.id));

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllFiltered() {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredEmployees.map((e) => e.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredEmployees.map((e) => e.id)]);
      setSelectedIds(Array.from(merged));
    }
  }

  async function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!newDeptInput.trim() || deptBusy) return;
    setDeptBusy(true);
    setErrorMsg('');
    try {
      await addDepartment(newDeptInput.trim());
      setSelectedDept(newDeptInput.trim());
      setNewDeptInput('');
      setShowAddDept(false);
      showToast(L.deptAdded);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setDeptBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal"
            style={{ color: 'var(--text-primary)' }}
          >
            {L.title}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {L.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {employees.length > 0 && (
            <button
              type="button"
              onClick={() => {
                exportEmployeesToCsv(
                  filteredEmployees,
                  reviews,
                  lang,
                  selectedDept === 'ALL' ? undefined : selectedDept
                );
                showToast(L.exportSuccess);
              }}
              className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {selectedDept === 'ALL' ? L.exportAll : `${L.exportDept} (${selectedDept})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddDept((prev) => !prev)}
            className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
            {L.addDept}
          </button>

          <button
            type="button"
            onClick={() => setShowAddMember(true)}
            className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {t.desktop.addEmployee}
          </button>
        </div>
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

      {/* Inline Add New Department Bar */}
      {showAddDept && (
        <form
          onSubmit={handleCreateDepartment}
          className="hr-card p-4 flex flex-wrap items-center gap-3 hr-tab-panel"
        >
          <Building2 className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-accent)' }} />
          <input
            type="text"
            required
            autoFocus
            value={newDeptInput}
            onChange={(e) => setNewDeptInput(e.target.value)}
            placeholder={L.deptPlaceholder}
            className="hr-input flex-1 min-w-[200px] px-3.5 py-2 text-xs"
          />
          <button
            type="submit"
            className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.common.save}
          </button>
        </form>
      )}

      {/* Departments Grid */}
      <section className="space-y-3">
        <h2
          className="text-sm font-bold flex items-center gap-2"
          style={{ color: 'var(--text-primary)' }}
        >
          <Building2 className="w-4 h-4" style={{ color: 'var(--brand-accent)' }} />
          {L.departmentsHeading} ({departments.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* All Employees Card */}
          <button
            type="button"
            onClick={() => setSelectedDept('ALL')}
            className="hr-card hr-glass-hover p-4 text-start space-y-2 cursor-pointer"
            style={
              selectedDept === 'ALL'
                ? {
                    borderColor: 'var(--brand-accent)',
                    boxShadow: 'var(--glass-highlight), 0 0 0 2px var(--brand-primary-soft)',
                  }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--brand-primary-soft)',
                  color: 'var(--brand-accent)',
                }}
              >
                <Users className="w-4 h-4" />
              </div>
              <span
                className="text-xl font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                {employees.length}
              </span>
            </div>
            <div>
              <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {L.allDepts}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {employees.length} {L.employeeCount}
              </p>
            </div>
          </button>

          {/* Individual Department Cards with 3-Dot Options Menu */}
          {departments.map((dept) => {
            const count = deptCounts.get(dept) || 0;
            const active = selectedDept === dept;
            const menuOpen = openMenuDept === dept;
            const deptEmps = employees.filter((e) => e.department === dept);
            return (
              <div
                key={dept}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDept(dept)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedDept(dept);
                  }
                }}
                className={`hr-card hr-glass-hover p-4 text-start space-y-2 cursor-pointer relative ${
                  menuOpen ? 'z-30' : ''
                }`}
                style={
                  active
                    ? {
                        borderColor: 'var(--brand-accent)',
                        boxShadow: 'var(--glass-highlight), 0 0 0 2px var(--brand-primary-soft)',
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      color: 'var(--brand-accent)',
                    }}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                      {count}
                    </span>

                    {/* 3-Dot Department Options Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={L.editDept}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuDept((prev) => (prev === dept ? null : dept));
                        }}
                        className="p-1.5 rounded-xl hover:opacity-80 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: menuOpen ? 'var(--brand-primary-soft)' : 'transparent',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {menuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="hr-glass-modal hr-tab-panel absolute top-9 end-0 z-40 w-48 p-1.5 space-y-0.5 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuDept(null);
                              exportEmployeesToCsv(deptEmps, reviews, lang, dept);
                              showToast(L.exportSuccess);
                            }}
                            className="w-full px-3 py-2 rounded-xl flex items-center gap-2 font-medium transition-colors cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                            <span>{L.exportDept}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuDept(null);
                              setRenamingDept(dept);
                              setRenameValue(dept);
                            }}
                            className="w-full px-3 py-2 rounded-xl flex items-center gap-2 font-medium transition-colors cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                            <span>{L.editDept}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuDept(null);
                              setDeletingDept(dept);
                            }}
                            className="w-full px-3 py-2 rounded-xl flex items-center gap-2 font-medium transition-colors cursor-pointer hover:bg-red-500/10"
                            style={{ color: 'var(--status-danger-text)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{L.deleteDept}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                    {dept}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {count} {L.employeeCount}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Employees List + Multi-Select Excel Export */}
      <section className="hr-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={L.searchPlaceholder}
              className="hr-input w-full ps-10 pe-4 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filteredEmployees.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                className="hr-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {allFilteredSelected ? (
                  <CheckSquare className="w-3.5 h-3.5" style={{ color: 'var(--brand-accent)' }} />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                {L.selectAll}
              </button>
            )}

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const chosen = employees.filter((e) => selectedIds.includes(e.id));
                  exportEmployeesToCsv(chosen, reviews, lang, 'selected');
                  showToast(L.exportSuccess);
                }}
                className="hr-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {L.exportSelected} ({selectedIds.length})
              </button>
            )}
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Users className="w-8 h-8 mx-auto opacity-35" />
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {L.noEmployees}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredEmployees.map((emp) => {
              const checked = selectedIds.includes(emp.id);
              const score = latestScoreByEmp.get(emp.id);
              return (
                <div
                  key={emp.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onInspectEmployee?.(emp.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onInspectEmployee?.(emp.id);
                  }}
                  className="p-4 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all hover:translate-y-[-2px]"
                  style={{
                    background: checked ? 'var(--brand-primary-soft)' : 'var(--bg-app)',
                    borderColor: checked ? 'var(--brand-accent)' : 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(emp.id);
                      }}
                      aria-label={L.selectAll}
                      className="p-1 -m-1 rounded-lg shrink-0 cursor-pointer"
                      style={{ color: checked ? 'var(--brand-accent)' : 'var(--text-muted)' }}
                    >
                      {checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                          {emp.full_name}
                        </p>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--brand-accent)',
                          }}
                        >
                          {emp.department}
                        </span>
                      </div>
                      <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {emp.role_title}
                      </p>
                      <p dir="ltr" className="text-[11px] truncate rtl:text-right" style={{ color: 'var(--text-muted)' }}>
                        {emp.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {typeof score === 'number' && (
                      <div
                        className="text-center px-2.5 py-1.5 rounded-xl"
                        style={{ backgroundColor: 'var(--status-success-bg)' }}
                      >
                        <p className="text-[10px] font-medium" style={{ color: 'var(--status-success-text)' }}>
                          {L.latestRating}
                        </p>
                        <p
                          className="text-xs font-bold inline-flex items-center gap-1"
                          style={{ color: 'var(--status-success-text)' }}
                        >
                          <Award className="w-3 h-3" />
                          {score.toFixed(1)}/5
                        </p>
                      </div>
                    )}
                    <span
                      className="hr-btn-secondary px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1 font-semibold"
                      style={{ color: 'var(--brand-accent)' }}
                    >
                      <span>
                        {lang === 'ar'
                          ? 'استعراض'
                          : lang === 'tr'
                            ? 'İncele'
                            : 'Inspect'}
                      </span>
                      <ArrowLeft className="w-3 h-3 ltr:rotate-180" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <AddTeamMemberModal
        open={showAddMember}
        initialDepartment={selectedDept === 'ALL' ? '' : selectedDept}
        onClose={() => setShowAddMember(false)}
      />

      {/* Rename Department Icy Glass Modal */}
      {renamingDept && (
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
            if (e.target === e.currentTarget) setRenamingDept(null);
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (deptBusy || !renameValue.trim()) return;
              const old = renamingDept;
              const next = renameValue.trim();
              setDeptBusy(true);
              setErrorMsg('');
              try {
                await renameDepartment(old, next);
                if (selectedDept === old) setSelectedDept(next);
                setRenamingDept(null);
                showToast(L.deptRenamed);
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
              } finally {
                setDeptBusy(false);
              }
            }}
            className="hr-glass-modal hr-animate-in w-full max-w-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {L.editDept}
              </h3>
              <button
                type="button"
                onClick={() => setRenamingDept(null)}
                className="p-1 rounded-lg hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenamingDept(null)}
                className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button type="submit" className="hr-btn-primary px-4 py-2 text-xs cursor-pointer">
                {t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Department Icy Glass Confirmation Modal */}
      {deletingDept && (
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
            if (e.target === e.currentTarget) setDeletingDept(null);
          }}
        >
          <div className="hr-glass-modal hr-animate-in w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold" style={{ color: 'var(--status-danger-text)' }}>
                {L.deleteDept}: {deletingDept}
              </h3>
              <button
                type="button"
                onClick={() => setDeletingDept(null)}
                className="p-1 rounded-lg hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {L.deleteConfirmDesc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingDept(null)}
                className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deptBusy}
                onClick={async () => {
                  if (deptBusy) return;
                  const target = deletingDept;
                  setDeptBusy(true);
                  setErrorMsg('');
                  try {
                    await deleteDepartment(target);
                    if (selectedDept === target) setSelectedDept('ALL');
                    setDeletingDept(null);
                    showToast(L.deptDeleted);
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
                  } finally {
                    setDeptBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger-text)',
                }}
              >
                {L.deleteDept}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
