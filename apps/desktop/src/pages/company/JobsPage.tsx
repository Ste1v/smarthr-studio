import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Copy,
  Link2,
  MapPin,
  Plus,
  Power,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useI18n, WEB_APP_URL } from '@smarthr/shared';
import { useWorkspace } from '../../context/WorkspaceContext';

interface JobsPageProps {
  onViewApplicants?: (jobId: string) => void;
}

export const JobsPage: React.FC<JobsPageProps> = ({ onViewApplicants }) => {
  const { t } = useI18n();
  const { company, jobs, applications, createJob, toggleJobActive, deleteJob } = useWorkspace();

  const [showModal, setShowModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [saving, setSaving] = useState(false);

  const companyApplyUrl = company ? `${WEB_APP_URL}/apply/${company.slug}` : '';

  useEffect(() => {
    if (!showModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal]);

  async function copyLink(url: string, key: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await createJob({
        title: title.trim(),
        department: department.trim() || 'General',
        location: location.trim() || 'Remote',
        employment_type: employmentType.trim() || 'Full-time',
        description: description.trim(),
        requirements: requirements.trim(),
      });
      setTitle('');
      setDescription('');
      setRequirements('');
      setShowModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(job: (typeof jobs)[number]) {
    setErrorMsg('');
    try {
      await toggleJobActive(job);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    }
  }

  async function handleDelete(jobId: string) {
    setErrorMsg('');
    try {
      await deleteJob(jobId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorOccurred);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold ltr:tracking-tight rtl:tracking-normal" style={{ color: 'var(--text-primary)' }}>
            {t.desktop.navJobs}
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.desktop.jobsSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {company && (
            <button
              type="button"
              onClick={() => copyLink(companyApplyUrl, 'company')}
              className="hr-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedId === 'company' ? (
                <Check className="w-4 h-4" style={{ color: 'var(--status-success-text)' }} />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              {copiedId === 'company' ? t.common.copied : t.desktop.copyCompanyLink}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="hr-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.desktop.newJob}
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

      {/* Company Direct Link Banner */}
      {company && (
        <div className="hr-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {t.desktop.directPortalUrl}
            </p>
            <p dir="ltr" className="text-sm font-mono truncate rtl:text-right" style={{ color: 'var(--brand-primary)' }}>
              {companyApplyUrl}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyLink(companyApplyUrl, 'banner')}
            className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            {copiedId === 'banner' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedId === 'banner' ? t.common.copied : t.common.copy}
          </button>
        </div>
      )}

      {/* Job List */}
      {jobs.length === 0 ? (
        <div className="hr-card p-12 text-center space-y-2">
          <Briefcase className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {t.common.noDataYet}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {jobs.map((job) => {
            const count = applications.filter((a) => a.job_id === job.id).length;
            const jobUrl = `${companyApplyUrl}/${job.id}`;
            return (
              <div
                key={job.id}
                className="hr-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: job.is_active
                          ? 'var(--status-success-bg)'
                          : 'var(--status-warning-bg)',
                        color: job.is_active
                          ? 'var(--status-success-text)'
                          : 'var(--status-warning-text)',
                      }}
                    >
                      {job.is_active ? t.desktop.toggleActive : t.desktop.togglePaused}
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-secondary)' }}
                    >
                      {job.department}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <MapPin className="w-3 h-3" />
                      {job.location}
                    </span>
                    <span className="text-xs font-medium" style={{ color: 'var(--brand-accent)' }}>
                      · {count} {t.desktop.applicantsCount}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {job.title}
                  </h3>
                  {job.description && (
                    <p className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {job.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onViewApplicants && (
                    <button
                      type="button"
                      onClick={() => onViewApplicants(job.id)}
                      className="hr-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      {t.desktop.viewApplicantsBtn} ({count})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => copyLink(jobUrl, job.id)}
                    className="hr-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === job.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === job.id ? t.common.copied : t.desktop.copyJobLink}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggle(job)}
                    title={job.is_active ? t.common.paused : t.common.active}
                    aria-label={job.is_active ? t.common.paused : t.common.active}
                    className="hr-btn-secondary p-2 cursor-pointer"
                  >
                    <Power className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(job.id)}
                    title={t.common.delete}
                    aria-label={t.common.delete}
                    className="hr-btn-secondary p-2 cursor-pointer"
                    style={{ color: 'var(--status-danger-text)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Job Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-job-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="hr-card w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 id="create-job-title" className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.desktop.newJob}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label={t.common.close}
                className="p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.desktop.jobTitle} *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="hr-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.department}
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.location}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {t.desktop.employmentType}
                  </label>
                  <input
                    type="text"
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="hr-input w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.desktop.jobDescription}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="hr-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {t.desktop.jobRequirements}
                </label>
                <textarea
                  rows={3}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  className="hr-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="hr-btn-secondary px-4 py-2 text-xs cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="hr-btn-primary px-5 py-2 text-xs cursor-pointer"
                >
                  {t.desktop.createJob}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
