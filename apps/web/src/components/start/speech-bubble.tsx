import type { CSSProperties, ReactNode } from 'react';

/** Sprechblase für die Leute in der Schlange. Der Zipfel zeigt nach unten auf den, der spricht. */
export function SpeechBubble({
  tail = 50,
  className = '',
  style,
  children,
}: {
  /** Wo der Zipfel sitzt, in Prozent der Breite. */
  tail?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={`block rounded-xl px-3 py-2 font-display font-black leading-[1.1] tracking-[-0.01em] text-ink ${className}`}
      style={style}
    >
      {children}
      <svg
        viewBox="0 0 24 16"
        className="absolute top-[calc(100%-1px)] h-4 w-6 -translate-x-1/2"
        style={{ left: `${tail}%`, fill: 'var(--bubble)' }}
      >
        <path d="M2 0h20c-4 5-6 10-5 16C9 14 4 8 2 0z" />
      </svg>
    </span>
  );
}
