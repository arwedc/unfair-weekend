import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Figure } from '@/components/figures/figure';
import { crew, megafon } from '@/components/figures/figures.generated';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { LegalLinks } from '@/components/legal/legal-links';
import { Logo, LogoLink } from '@/components/logo';
import { buttonClass } from '@/components/ui';
import { CONTACT_EMAIL } from '@/lib/contact';
import type { Messages } from '@/lib/i18n/messages';
import type { AppStores } from '@/lib/launch/stores';
import { JoinLink } from './join-link';
import { AppLink, StoreButtons } from './open/store-buttons';

interface SectionProps {
  t: Messages;
  /** Links zur App, sobald der Laden auf hat. `null` davor: Dann geht es in die Schlange. */
  app: AppStores | null;
}

/** Kopf der Startseite für Nutzer. Der Weg in die Schlange oder zur App ist immer da. */
export function StartHeader({ t, app }: SectionProps) {
  const m = t.start;
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-default">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 sm:px-8 lg:min-h-[4.5rem]">
        <LogoLink href="/" label={t.shell.toHome} />
        <nav aria-label={m.nav.label} className="ml-6 hidden gap-1 md:flex">
          <a href="#ablauf" className={buttonClass('ghost', '', 'sm')}>
            {m.nav.how}
          </a>
          <a href="#fragen" className={buttonClass('ghost', '', 'sm')}>
            {m.nav.faq}
          </a>
          <Link href="/partner" className={buttonClass('ghost', '', 'sm')}>
            {m.nav.business}
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden sm:block">
            <LocaleSwitcher />
          </span>
          {app ? (
            <AppLink stores={app} size="sm">
              {m.open.getApp}
            </AppLink>
          ) : (
            <JoinLink size="sm" own={m.street.yourSpot}>
              {m.join}
            </JoinLink>
          )}
        </div>
      </div>
    </header>
  );
}

/** Weg für Unternehmen, die zufällig hier landen. */
export function BusinessBand({ t }: { t: Messages }) {
  const m = t.start.business;
  return (
    <section
      aria-labelledby="unternehmen"
      className="grid grid-cols-1 items-end gap-x-10 overflow-hidden rounded-2xl rounded-tr-arc-xl bg-block-coral px-6 pt-10 text-ink sm:px-12 md:grid-cols-[minmax(0,1fr)_16rem]"
    >
      <div className="pb-2 md:py-12">
        <h2 id="unternehmen" className="text-section">
          {m.title}
        </h2>
        <p className="mt-3 max-w-xl text-lead">{m.text}</p>
        <Link href="/partner" className={buttonClass('primary', 'mt-6', 'lg')}>
          {m.link}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <Figure figure={megafon} className="mx-auto mt-8 w-56 md:w-full" />
    </section>
  );
}

/** Goldene Fläche vor dem Fuß: noch einmal der Weg in die Schlange oder zur App. */
export function StartClosing({ t, app }: SectionProps) {
  const m = app ? t.start.open.closing : t.start.closing;
  return (
    <section
      aria-labelledby="letzter-aufruf"
      className="relative grid grid-cols-1 gap-x-8 rounded-2xl rounded-tr-arc-xl bg-accent-solid px-6 pt-12 text-ink sm:px-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:pt-0"
    >
      <div className="max-w-2xl lg:py-20">
        <h2 id="letzter-aufruf" className="text-section">
          {m.title}
        </h2>
        <p className="mt-4 text-lead">{m.text}</p>
        {app ? (
          <StoreButtons stores={app} className="mt-8" />
        ) : (
          <JoinLink size="lg" className="mt-8" own={t.start.street.yourSpot}>
            {t.start.join}
            <ArrowRight aria-hidden />
          </JoinLink>
        )}
      </div>
      <Figure
        figure={crew}
        className="mx-auto mt-10 w-full max-w-md self-end lg:-mt-10 lg:mr-0 lg:max-w-lg"
      />
    </section>
  );
}

export function StartFooter({ t }: { t: Messages }) {
  const m = t.start;
  const link = 'text-callout font-medium text-text-secondary hover:text-text-primary';
  return (
    <footer className="border-t border-border-subtle">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-5 px-4 py-8 sm:px-8">
        <div className="flex items-center gap-4">
          <Logo />
          <span className="text-callout text-text-tertiary">{t.home.footer}</span>
        </div>
        <nav
          aria-label={t.home.nav.footerLabel}
          className="flex flex-wrap gap-x-6 gap-y-2 sm:ml-auto"
        >
          <Link href="/partner" className={link}>
            {m.nav.business}
          </Link>
          {CONTACT_EMAIL ? (
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {t.home.contact}
            </a>
          ) : null}
        </nav>
        <LocaleSwitcher />
        <LegalLinks className="basis-full" />
      </div>
    </footer>
  );
}
