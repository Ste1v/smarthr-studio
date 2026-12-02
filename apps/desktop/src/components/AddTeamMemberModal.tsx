import React, { useEffect, useState } from 'react';
import { FolderPlus, Loader2, Plus, UserPlus, X } from 'lucide-react';
import { useI18n } from '@smarthr/shared';
import { useWorkspace } from '../context/WorkspaceContext';

interface AddTeamMemberModalProps {
  open: boolean;
  initialDepartment?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AddTeamMemberModal: React.FC<AddTeamMemberModalProps> = ({
  open,
  initialDepartment = '',
  onClose,
  onSuccess,
}) => {
  const { t, lang } = useI18n();
  const { departments, addEmployee, addDepartment } = useWorkspace();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [department, setDepartment] = useState(initialDepartment || departments[0] || '');
  const [addingNewDept, setAddingNewDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setDepartment(initialDepartment || departments[0] || '');
      setAddingNewDept(departments.length === 0);
      setNewDeptName('');
      setErrorMsg('');
    }
    // Only reset modal form defaults when the modal opens or initialDepartment changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialDepartment]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const L = {
    selectDept: lang === 'ar' ? 'اختر القسم' : lang === 'tr' ? 'Departman Seçin' : 'Select Department',
    addNewDeptBtn: lang === 'ar' ? '+ قسم جديد' : lang === 'tr' ? '+ Yeni Departman' : '+ New Department',
    newDeptPlaceholder:
      lang === 'ar'
        ? 'مثال: التصميم، الهندسة، الموارد البشرية'
        : lang === 'tr'
          ? 'Örn: Tasarım, Mühendislik'
          : 'e.g. Design, Engineering, HR',
    createDept: lang === 'ar' ? 'إضافة القسم' : lang === 'tr' ? 'Ekle' : 'Add',
  };

  async function handleQuickAddDept() {
    const clean = newDeptName.trim();
    if (!clean) return;
    try {
      await addDepartment(clean);
      setDepartment(clean);
      setNewDeptName('');
      setAddingNewDept(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    setBusy(true);
    setErrorMsg('');

    try {
      let chosenDept = department.trim();
      if (addingNewDept && newDeptName.trim()) {
        chosenDept = newDeptName.trim();
        await addDepartment(chosenDept);
      }
      if (!chosenDept) {
        chosenDept = 'General';
      }

      await addEmployee({
        full_name: fullName.trim(),
        email: email.trim(),
        role_title: roleTitle.trim() || (lang === 'ar' ? 'عضو فريق' : 'Team Member'),
        department: chosenDept,
      });

      setFullName('');
      setEmail('');
      setRoleTitle('');
      setNewDeptName('');
      onSuccess?.();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-team-member-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'var(--glass-modal-overlay)',
        backdropFilter: 'blur(26px) saturate(180%)',
        WebkitBackdropFilter: 'blur(26px) saturate(180%)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="hr-glass-modal hr-animate-in w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--brand-primary-soft)', color: 'var(--brand-accent)' }}
            >
              <UserPlus className="w-4 h-4" />
            </div>
            <h2
              id="add-team-member-title"
              className="text-base font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {t.desktop.newEmployeeTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-1.5 rounded-xl hover:opacity-70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            className="px-3.5 py-2.5 rounded-xl text-xs font-medium"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              color: 'var(--status-danger-text)',
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.web.fullName} *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm"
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm rtl:text-right"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.roleTitle}
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="hr-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Company Department Selector + Quick Add New Department */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {t.desktop.department}
              </label>
              <button
                type="button"
                onClick={() => setAddingNewDept((prev) => !prev)}
                className="text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline"
                style={{ color: 'var(--brand-accent)' }}
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {L.addNewDeptBtn}
              </button>
            </div>

            {!addingNewDept && departments.length > 0 ? (
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="hr-input w-full px-3.5 py-2.5 text-sm cursor-pointer"
              >
                <option value="" disabled>
                  {L.selectDept}
                </option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-2 hr-tab-panel">
                <input
                  type="text"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder={L.newDeptPlaceholder}
                  className="hr-input flex-1 px-3.5 py-2.5 text-sm"
                />
                {departments.length > 0 && (
                  <button
                    type="button"
                    onClick={handleQuickAddDept}
                    className="hr-btn-secondary px-3 py-2.5 text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {L.createDept}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="hr-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
              {t.desktop.addEmployee}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
