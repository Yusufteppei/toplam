import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({
  theme,
  onToggle,
  compact = false,
  className = '',
}: ThemeToggleProps) {
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className={`theme-toggle ${compact ? 'theme-toggle--compact' : ''} ${className}`}
      onClick={onToggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {dark ? <Sun size={15} /> : <Moon size={15} />}
      {!compact && <span>{dark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
