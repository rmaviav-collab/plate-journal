import { useState } from 'react';
import { THEME_LABEL, applyTheme, loadTheme, nextTheme, type ThemeChoice } from '../lib/theme';
import './ThemeToggle.css';

const ICON: Record<ThemeChoice, string> = {
  system: 'M12 3a9 9 0 1 0 0 18V3z',
  light:
    'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  dark: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z',
};

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeChoice>(loadTheme);

  function cycle() {
    const next = nextTheme(theme);
    applyTheme(next);
    setTheme(next);
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={cycle}
      aria-label={`מצב תצוגה: ${THEME_LABEL[theme]}. לחיצה להחלפה`}
      title={`מצב תצוגה: ${THEME_LABEL[theme]}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path
          d={ICON[theme]}
          fill={theme === 'light' ? 'none' : 'currentColor'}
          stroke="currentColor"
          strokeWidth={theme === 'light' ? 2 : 0}
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
