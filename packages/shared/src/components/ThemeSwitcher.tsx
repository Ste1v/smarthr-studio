import React from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n/I18nProvider';

interface ThemeSwitcherProps {
  compact?: boolean;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ compact = false }) => {
  const { theme, toggleTheme, colorMode, toggleColorMode } = useTheme();
  const { t, lang } = useI18n();

  const label =
    theme === 'macos-indigo' ? t.common.themeMacosIndigo : t.common.themeEmeraldNavy;

  const isDark = colorMode === 'dark';
  const modeTitle =
    lang === 'ar'
      ? isDark
        ? 'التبديل إلى الوضع الفاتح'
        : 'التبديل إلى الوضع الداكن'
      : lang === 'tr'
        ? isDark
          ? 'Açık moda geç'
          : 'Koyu moda geç'
        : isDark
          ? 'Switch to Light Mode'
          : 'Switch to Dark Mode';

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={toggleTheme}
        title={`${t.common.theme}: ${label}`}
        className="hr-btn-secondary inline-flex items-center gap-2 px-2.5 py-1.5 text-xs cursor-pointer"
      >
        <span
          className="w-3 h-3 rounded-full shrink-0"
          style={{
            background:
              theme === 'macos-indigo'
                ? 'linear-gradient(135deg, #2E2A85, #818CF8)'
                : 'linear-gradient(135deg, #0B1F3A, #10B981)',
          }}
        />
        {!compact && <span className="hidden sm:inline">{label}</span>}
        <Palette className="w-3.5 h-3.5 opacity-75" />
      </button>

      <button
        type="button"
        onClick={toggleColorMode}
        title={modeTitle}
        aria-label={modeTitle}
        className="hr-btn-secondary inline-flex items-center justify-center p-1.5 cursor-pointer"
      >
        {isDark ? (
          <Sun className="w-3.5 h-3.5" style={{ color: '#FBBF24' }} />
        ) : (
          <Moon className="w-3.5 h-3.5" style={{ color: 'var(--brand-primary)' }} />
        )}
      </button>
    </div>
  );
};
