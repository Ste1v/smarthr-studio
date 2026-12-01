import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Language } from '../types';
import { en, type TranslationDict } from './en';
import { tr } from './tr';
import { ar } from './ar';

const dictionaries: Record<Language, TranslationDict> = { en, tr, ar };

interface I18nContextValue {
  lang: Language;
  dir: 'ltr' | 'rtl';
  setLang: (lang: Language) => void;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  dir: 'ltr',
  setLang: () => {},
  t: en,
});

const STORAGE_KEY = 'smarthr_lang';

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'tr' || saved === 'ar') {
        return saved;
      }
    }
    return 'en';
  });

  const dir: 'ltr' | 'rtl' = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang, dir]);

  const setLang = (next: Language) => setLangState(next);

  return (
    <I18nContext.Provider value={{ lang, dir, setLang, t: dictionaries[lang] }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  return useContext(I18nContext);
}
