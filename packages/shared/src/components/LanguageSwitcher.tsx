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
      className="inline-flex items-center shrink-0 p-0.5 rounded-xl hr-glass-pill"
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
              background: active ? 'var(--glass-pill-active-bg)' : 'transparent',
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: active ? 'var(--sidebar-active-shadow)' : 'none',
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};
