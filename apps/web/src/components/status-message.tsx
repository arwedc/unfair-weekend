import type { ReactNode } from 'react';
import { Figure } from '@/components/figures/figure';
import type { FigureData } from '@/components/figures/figures.generated';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { LegalLinks } from '@/components/legal/legal-links';
import { LogoLink } from '@/components/logo';

/** Fehlerseite oder „Nicht gefunden“: eine Figur, ein Satz dazu und der nächste Schritt. */
export function StatusMessage({
  figure,
  sticker,
  title,
  text,
  children,
}: {
  figure: FigureData;
  /** Kurzer Aufkleber auf dem Bild, z. B. „404“. */
  sticker?: string;
  title: string;
  text: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-10 text-center sm:py-16">
      <div aria-hidden className="relative mx-auto mb-8 mt-4 w-fit">
        <Figure figure={figure} plane scale={0.78} />
        {sticker ? (
          <span className="absolute -left-8 bottom-6 -rotate-6 rounded-[14px] bg-ink px-3.5 py-1.5 font-display text-title2 font-black text-text-inverse">
            {sticker}
          </span>
        ) : null}
      </div>
      <h1 className="text-title1 text-text-primary">{title}</h1>
      <div className="mx-auto mt-3 max-w-md text-body text-text-secondary">{text}</div>
      {children}
    </div>
  );
}

/** Rahmen für solche Seiten außerhalb von Portal und Admin: Logo, Sprache und Rechtliches. */
export function StandaloneFrame({
  homeLabel,
  children,
}: {
  homeLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-4 sm:px-8">
      <header className="flex min-h-16 items-center justify-between gap-3 py-3 lg:min-h-20">
        <LogoLink href="/" label={homeLabel} />
        <LocaleSwitcher />
      </header>
      <main className="grid flex-1 place-items-center pb-16">{children}</main>
      <LegalLinks className="border-t border-border-subtle py-4" />
    </div>
  );
}
