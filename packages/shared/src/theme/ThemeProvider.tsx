import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ColorMode, ThemeId } from '../types';

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  toggleColorMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'macos-indigo',
  setTheme: () => {},
  toggleTheme: () => {},
  colorMode: 'light',
  setColorMode: () => {},
  toggleColorMode: () => {},
});

const THEME_STORAGE_KEY = 'smarthr_theme';
const MODE_STORAGE_KEY = 'smarthr_color_mode';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'macos-indigo' || saved === 'emerald-navy') {
        return saved;
      }
    }
    return 'macos-indigo';
  });

  const [colorMode, setColorModeState] = useState<ColorMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', colorMode);
    window.localStorage.setItem(MODE_STORAGE_KEY, colorMode);
  }, [colorMode]);

  const setTheme = (next: ThemeId) => setThemeState(next);
  const toggleTheme = () =>
    setThemeState((prev) => (prev === 'macos-indigo' ? 'emerald-navy' : 'macos-indigo'));

  const setColorMode = (next: ColorMode) => setColorModeState(next);
  const toggleColorMode = () =>
    setColorModeState((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, toggleTheme, colorMode, setColorMode, toggleColorMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  return useContext(ThemeContext);
}
