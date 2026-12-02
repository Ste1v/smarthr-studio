import React from 'react';
import { Award, Briefcase, CheckCircle2, FileText, Sparkles, TrendingUp } from 'lucide-react';
import type { ATRubricBreakdown, Language } from '../types';

interface RubricBreakdownCardProps {
  rubric: ATRubricBreakdown;
  lang: Language;
  compact?: boolean;
}

const LABELS: Record<
  Language,
  {
    title: string;
    skills: string;
    experience: string;
    impact: string;
    education: string;
    formatting: string;
    evidenceLabel: string;
  }
> = {
  ar: {
    title: 'تفصيل درجة الذكاء الاصطناعي (معايير ATS الموزونة)',
    skills: 'تطابق المهارات الأساسية',
    experience: 'ملاءمة الخبرة والمستوى',
    impact: 'الإنجازات الرقمية والأثر',
    education: 'المؤهل والشهادات',
    formatting: 'وضوح التنسيق و ATS',
    evidenceLabel: 'دليل التقييم',
  },
  en: {
    title: 'Weighted ATS Rubric Breakdown (100 pts)',
    skills: 'Core & Technical Skills',
    experience: 'Experience Relevance',
    impact: 'Quantified Impact',
    education: 'Education & Certifications',
    formatting: 'ATS Structure & Clarity',
    evidenceLabel: 'Key Evidence',
  },
  tr: {
    title: 'Ağırlıklı ATS Puan Dağılımı (100 Puan)',
    skills: 'Temel ve Teknik Yetkinlikler',
    experience: 'Deneyim Uyumu',
    impact: 'Ölçülebilir Başarı ve Etki',
    education: 'Eğitim ve Sertifikalar',
    formatting: 'ATS Formatı ve Netlik',
    evidenceLabel: 'Değerlendirme Kanıtı',
  },
};

export const RubricBreakdownCard: React.FC<RubricBreakdownCardProps> = ({
  rubric,
  lang,
  compact = false,
}) => {
  const L = LABELS[lang] || LABELS.en;

  const items = [
    { key: 'skills', label: L.skills, value: rubric.skills, max: 40, icon: Sparkles },
    { key: 'experience', label: L.experience, value: rubric.experience, max: 25, icon: Briefcase },
    { key: 'impact', label: L.impact, value: rubric.impact, max: 15, icon: TrendingUp },
    { key: 'education', label: L.education, value: rubric.education, max: 10, icon: Award },
    { key: 'formatting', label: L.formatting, value: rubric.formatting, max: 10, icon: FileText },
  ];

  return (
    <div
      className={`rounded-2xl border ${compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'}`}
      style={{
        background: 'var(--bg-app)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-xs font-semibold inline-flex items-center gap-1.5"
          style={{ color: 'var(--text-primary)' }}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
          {L.title}
        </span>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2 gap-2.5' : 'sm:grid-cols-2 lg:grid-cols-5 gap-3'}`}>
        {items.map((item) => {
          const Icon = item.icon;
          const pct = Math.max(0, Math.min(100, Math.round((item.value / item.max) * 100)));
          const barColor =
            pct >= 80 ? '#10b981' : pct >= 60 ? 'var(--brand-accent)' : '#f59e0b';
          return (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span
                  className="inline-flex items-center gap-1 truncate font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Icon className="w-3 h-3 shrink-0 opacity-75" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="font-bold shrink-0" dir="ltr" style={{ color: 'var(--text-primary)' }}>
                  {item.value}/{item.max}
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--border-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {rubric.evidence && (
        <p
          className="text-[11px] leading-relaxed pt-1 border-t"
          style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>{L.evidenceLabel}:</strong> {rubric.evidence}
        </p>
      )}
    </div>
  );
};
