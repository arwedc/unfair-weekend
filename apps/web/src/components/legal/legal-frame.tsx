import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { LogoLink } from '@/components/logo';
import { getT } from '@/lib/i18n/locale';
import { LegalLinks } from './legal-links';

/** Rahmen der Rechtstexte: Logo, Sprache und unten die übrigen Seiten. Ohne Bilder. */
export async function LegalFrame({ children }: { children: ReactNode }) {
  const { t } = await getT();
  return (
    <div className="bg-surface-default">
      <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-8">
        <header className="flex min-h-16 items-center justify-between gap-3 py-3 lg:min-h-20 print:hidden">
          <LogoLink href="/" label={t.shell.toHome} />
          <LocaleSwitcher />
        </header>
        <main className="flex-1 pb-16 pt-6 sm:pt-10">{children}</main>
        <footer className="border-t border-border-subtle py-6 print:hidden">
          <LegalLinks />
        </footer>
      </div>
    </div>
  );
}
