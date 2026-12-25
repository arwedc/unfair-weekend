import Link from 'next/link';

const sizes = {
  md: { icon: 'size-9 rounded-[10px]', text: 'text-title3', gap: 'gap-2.5' },
  lg: { icon: 'size-12 rounded-[14px]', text: 'text-title1', gap: 'gap-3' },
} as const;

/**
 * Bildzeichen von Kiepn: ein K aus Kartennadel, Fuß und Winkel. Gleiche Zeichenpfade wie in der
 * App (apps/mobile/src/features/brand/logo-mark.ts, dort im Raster 100 × 111,25).
 */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`shrink-0 bg-accent-solid text-accent-on-solid ${className}`}
    >
      <g
        transform="translate(21 17.7) scale(0.58)"
        fill="currentColor"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          fillRule="evenodd"
          strokeWidth="0"
          d="M5.62 39.09A23.75 23.75 0 1 1 41.88 39.09L25.17 58.82Q23.75 60.5 22.33 58.82Z M33 24.75A9.5 9.5 0 1 0 14 24.75A9.5 9.5 0 1 0 33 24.75Z"
        />
        <path strokeWidth="5" d="M6.25 108.25L6.25 71Q6.25 68 9.5 68Q29 82 34.3 108.25Z" />
        <path strokeWidth="5" d="M76 27.75L95.1 27.75L61 68.9L94 109L74 109L40.5 69Z" />
      </g>
    </svg>
  );
}

export function Logo({ size = 'md' }: { size?: keyof typeof sizes }) {
  const s = sizes[size];
  return (
    <span className={`inline-flex items-center ${s.gap}`}>
      <LogoMark className={s.icon} />
      <span className={`${s.text} font-black tracking-tight text-text-primary`}>Kiepn</span>
    </span>
  );
}

/** Logo als Link. Der Name fürs Vorlesen beginnt mit dem sichtbaren Wort: „Kiepn: Zur Übersicht“. */
export function LogoLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={`Kiepn: ${label}`} className="rounded-[12px]">
      <Logo />
    </Link>
  );
}
