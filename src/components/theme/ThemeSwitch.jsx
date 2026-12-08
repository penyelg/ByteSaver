import React from 'react';
import { Moon, Sun, SunMoon } from 'lucide-react';
import { useTheme } from './ThemeContext';

export default function ThemeSwitch({ className = '', variant = 'icon' }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const Icon = nextTheme === 'light' ? Sun : Moon;

  if (variant === 'setting') {
    return (
      <button
        className={`theme-switch theme-switch-setting ${className}`.trim()}
        type="button"
        role="switch"
        aria-checked={theme === 'light'}
        aria-label={`Switch to ${nextTheme} mode`}
        onClick={toggleTheme}
      >
        <SunMoon className="theme-switch-setting-icon" aria-hidden="true" />
        <span className="theme-switch-setting-copy">
          <strong>Appearance</strong>
          <small>{theme === 'light' ? 'Light mode' : 'Dark mode'}</small>
        </span>
        <span className="theme-switch-track" aria-hidden="true">
          <span className="theme-switch-knob">
            <Sun className="theme-switch-sun" />
            <Moon className="theme-switch-moon" />
          </span>
        </span>
      </button>
    );
  }

  return (
    <button
      className={`theme-switch ${className}`.trim()}
      type="button"
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === 'light'}
      title={`Switch to ${nextTheme} mode`}
      onClick={toggleTheme}
    >
      <Icon aria-hidden="true" />
      <span>{nextTheme === 'light' ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}
