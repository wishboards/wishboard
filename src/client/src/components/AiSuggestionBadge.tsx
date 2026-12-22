import React from 'react';

export interface AiSuggestionBadgeProps {
  count?: number;
  onClick: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export default function AiSuggestionBadge({
  count = 0,
  onClick,
  className = '',
  style,
}: Readonly<AiSuggestionBadgeProps>) {
  if (count <= 0) {
    return null;
  }

  return (
    <button
      type="button"
      className={`ai-suggestion-badge ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        fontSize: '0.8rem',
        fontWeight: 600,
        borderRadius: '9999px',
        border: '1px solid var(--wb-accent-primary, #8b5cf6)',
        backgroundColor: 'var(--wb-accent-subtle, rgba(139, 92, 246, 0.1))',
        color: 'var(--wb-accent-hover, #6d28d9)',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        ...style,
      }}
      onClick={onClick}
      aria-label={`View ${count} AI suggestion${count === 1 ? '' : 's'}`}
      title={`${count} AI attribute suggestion${count === 1 ? '' : 's'} ready to review`}
    >
      <span aria-hidden="true" style={{ fontSize: '0.9rem' }}>
        ✨
      </span>
      <span>AI Suggestions</span>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '18px',
          height: '18px',
          padding: '0 5px',
          borderRadius: '9999px',
          backgroundColor: 'var(--wb-accent-primary, #8b5cf6)',
          color: 'var(--wb-accent-contrast, #ffffff)',
          fontSize: '0.75rem',
        }}
      >
        {count}
      </span>
    </button>
  );
}
