import Link from 'next/link';
import { logoColors, logoWordmark } from '@repo/shared/tokens';

/**
 * Schriftzug „Kiepn“ für helle Flächen: Das K trägt Kappe und Kiepe. Die Zeichenpfade kommen aus
 * `@repo/shared`, wie in der App.
 */
export function Logo() {
  const { width, height, letter, cap, basket, weave, letters } = logoWordmark;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Kiepn"
      className="h-10 w-auto shrink-0 text-text-primary"
    >
      <path d={basket} fill={logoColors.basket} />
      <path d={weave} fill={logoColors.weave} />
      <path d={letter + cap + letters} fill="currentColor" fillRule="evenodd" />
    </svg>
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
