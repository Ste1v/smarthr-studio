import React from 'react';
import { Palette } from 'lucide-react';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n/I18nProvider';

interface ThemeSwitcherProps {
  compact?: boolean;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ compact = false }) => {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();

  const label =
    theme === 'macos-indigo' ? t.common.themeMacosIndigo : t.common.themeEmeraldNavy;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`${t.common.theme}: ${label}`}
      className="hr-btn-secondary inline-flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer"
    >
      <span
        className="w-3 h-3 rounded-full shrink-0"
        style={{
          background:
            theme === 'macos-indigo'
              ? 'linear-gradient(135deg, #2E2A85, #5B56D6)'
              : 'linear-gradient(135deg, #0B1F3A, #10B981)',
        }}
      />
      {!compact && <span className="hidden sm:inline">{label}</span>}
      <Palette className="w-3.5 h-3.5 opacity-70" />
    </button>
  );
};
