import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { LegalDocumentContent, useI18n, type LegalDocType } from '@smarthr/shared';

export const LegalPage: React.FC<{ docType: LegalDocType }> = ({ docType }) => {
  const { t } = useI18n();
  const navigate = useNavigate();

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6 text-start">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
        style={{ color: 'var(--brand-primary)' }}
      >
        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" />
        <span>{t.web.navHome}</span>
      </Link>

      <div className="hr-card p-6 sm:p-10">
        <LegalDocumentContent
          docType={docType}
          onSwitchDoc={(next) => navigate(next === 'privacy' ? '/privacy' : '/terms')}
        />
      </div>
    </main>
  );
};
