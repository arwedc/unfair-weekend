import Link from 'next/link';
import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { Logo } from '@/components/logo';

/**
 * Rahmen für Login und Registrierung: oben Logo und Sprache, darunter das Formular. Am Rechner
 * steht rechts eine goldene Fläche mit `aside`. Auf dem Handy fällt sie weg, damit das Formular
 * sofort zu sehen ist.
 */
export function SplitLayout({
  homeLabel,
  actions,
  aside,
  wide = false,
  children,
}: {
  /** Beschriftung des Logos, es führt zur Startseite. */
  homeLabel: string;
  /** Weitere Knöpfe neben der Sprache, z. B. „Abmelden“. */
  actions?: ReactNode;
  aside: ReactNode;
  /** Mehr Platz für längere Formulare. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-surface-default lg:grid lg:grid-cols-2">
      <div className="flex min-h-dvh min-w-0 flex-col px-4 sm:px-8 lg:px-12">
        <header className="flex min-h-16 items-center justify-between gap-3 py-3 lg:min-h-20">
          <Link href="/" aria-label={homeLabel} className="rounded-[12px]">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            {actions}
            <LocaleSwitcher />
          </div>
        </header>
        <main
          className={`mx-auto flex w-full flex-1 flex-col pb-12 pt-6 sm:justify-center sm:py-10 ${
            wide ? 'max-w-xl' : 'max-w-md'
          }`}
        >
          {children}
        </main>
      </div>
      <div className="sticky top-0 hidden h-dvh p-3 lg:block">
        <div className="relative size-full overflow-hidden rounded-[28px] bg-accent-solid text-accent-on-solid">
          {aside}
        </div>
      </div>
    </div>
  );
}
