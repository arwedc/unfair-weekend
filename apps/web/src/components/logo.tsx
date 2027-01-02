import Link from 'next/link';
import { logoColors, logoWordmark } from '@repo/shared/tokens';

/**
 * Schriftzug „hereinspaziert“ für helle Flächen: Durch das h geht jemand hinein. Die Zeichenpfade
 * kommen aus `@repo/shared`, wie in der App.
 */
export function Logo() {
  const { width, height, door, wall, person } = logoWordmark;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Hereinspaziert"
      className="h-7 w-auto shrink-0 text-text-primary max-[21.5rem]:h-6 sm:h-8"
    >
      <path d={door} fill={logoColors.door} />
      <path d={wall} fill="currentColor" />
      <path d={person} fill={logoColors.person} />
    </svg>
  );
}

/** Logo als Link. Vorgelesen wird zuerst das sichtbare Wort: „Hereinspaziert: Zur Übersicht“. */
export function LogoLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={`Hereinspaziert: ${label}`} className="rounded-[12px]">
      <Logo />
    </Link>
  );
}
