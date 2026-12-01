import React from 'react';
import { useI18n } from '../i18n/I18nProvider';
import type { Language } from '../types';

const LANGS: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'tr', label: 'TR' },
  { code: 'ar', label: 'AR' },
];

export const LanguageSwitcher: React.FC = () => {
  const { lang, setLang } = useI18n();

  return (
    <div
      dir="ltr"
      className="inline-flex items-center shrink-0 p-0.5 rounded-xl border"
      style={{
        backgroundColor: 'var(--bg-app)',
        borderColor: 'var(--border-subtle)',
      }}
      role="group"
      aria-label="Language Switcher"
    >
      {LANGS.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            aria-pressed={active}
            onClick={() => setLang(item.code)}
            className="px-2.5 py-1 text-xs font-semibold rounded-[9px] transition-all cursor-pointer"
            style={{
              backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
              color: active ? 'var(--brand-primary)' : 'var(--text-secondary)',
              boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};
