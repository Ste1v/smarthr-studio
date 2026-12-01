import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ThemeId } from '../types';

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'macos-indigo',
  setTheme: () => {},
  toggleTheme: () => {},
});

const STORAGE_KEY = 'smarthr_theme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'macos-indigo' || saved === 'emerald-navy') {
        return saved;
      }
    }
    return 'macos-indigo';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = (next: ThemeId) => setThemeState(next);
  const toggleTheme = () =>
    setThemeState((prev) => (prev === 'macos-indigo' ? 'emerald-navy' : 'macos-indigo'));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  return useContext(ThemeContext);
}
