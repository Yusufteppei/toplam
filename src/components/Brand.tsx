import type { CSSProperties } from 'react';

interface BrandProps {
  compact?: boolean;
  light?: boolean;
  role?: string;
  onClick?: () => void;
}

export function Brand({ compact = false, light = false, role, onClick }: BrandProps) {
  const content = (
    <>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" role="presentation">
          <rect width="40" height="40" rx="12" fill="currentColor" />
          <path
            d="M10 23.4h6.2l2.2-7.1 3.3 10.4 2.2-5.7H30"
            fill="none"
            stroke="#fffdf6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="29.4" cy="12.2" r="2.6" fill="#e7a05b" />
        </svg>
      </span>
      {!compact && (
        <span className="brand-copy">
          <span className="brand-word">toplam</span>
          <span className="brand-sub">health intelligence</span>
        </span>
      )}
    </>
  );

  const style = {
    '--brand-color': light ? '#b7e4cc' : 'var(--brand-mark-color, #0c4a34)',
    '--brand-text': light ? '#f9f6ee' : 'var(--brand-word-color, #0b3d2e)',
    '--brand-sub': light
      ? 'rgba(249,246,238,.58)'
      : 'var(--brand-sub-color, #698076)',
  } as CSSProperties;

  if (onClick) {
    return (
      <button
        type="button"
        className={`brand ${compact ? 'brand--compact' : ''}`}
        style={style}
        onClick={onClick}
        aria-label="Toplam home"
      >
        {content}
        {role && <span className="brand-role">{role}</span>}
      </button>
    );
  }

  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`} style={style}>
      {content}
      {role && <span className="brand-role">{role}</span>}
    </div>
  );
}
