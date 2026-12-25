import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui';
import { CONTACT_EMAIL } from '@/lib/contact';
import type { Messages } from '@/lib/i18n/messages';

/** Kopf der Startseite. Bleibt beim Scrollen stehen, damit Login und Antrag immer da sind. */
export function SiteHeader({ t }: { t: Messages }) {
  const m = t.home;
  const links = [
    { href: '#ablauf', label: m.nav.how },
    { href: '#funktionen', label: m.nav.features },
    { href: '#fragen', label: m.nav.faq },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-background-subtle">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-4 sm:px-8 lg:min-h-[4.5rem]">
        <Link href="/" aria-label={t.shell.toHome} className="rounded-[12px]">
          <Logo />
        </Link>
        <nav aria-label={t.home.nav.label} className="ml-6 hidden gap-1 lg:flex">
          {links.map(({ href, label }) => (
            <a key={href} href={href} className={buttonClass('ghost', '', 'sm')}>
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="mr-1 hidden sm:block">
            <LocaleSwitcher />
          </span>
          <Link href="/login" className={buttonClass('secondary', '', 'sm')}>
            {m.login}
          </Link>
          <Link href="/partner-werden" className={buttonClass('primary', 'max-sm:hidden', 'sm')}>
            {m.join}
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Goldene Fläche vor dem Fuß: noch einmal der Weg zum Antrag. */
export function Closing({ t }: { t: Messages }) {
  const m = t.home.closing;
  return (
    <section
      aria-labelledby="mitmachen"
      className="relative overflow-hidden rounded-[32px] bg-accent-solid px-6 py-12 text-accent-on-solid sm:px-14 sm:py-20"
    >
      <span
        aria-hidden
        className="absolute -right-20 -top-28 size-96 rotate-12 rounded-[72px] bg-gold-300"
      />
      <span
        aria-hidden
        className="absolute -bottom-52 right-[22%] size-80 -rotate-12 rounded-[64px] bg-gold-300"
      />
      <div className="relative max-w-2xl">
        <h2 id="mitmachen" className="text-section">
          {m.title}
        </h2>
        <p className="mt-4 text-lead">{m.text}</p>
        <Link
          href="/partner-werden"
          className="btn btn-lg mt-8 bg-surface-default text-text-primary transition-colors hover:bg-gold-50"
        >
          {t.home.join}
          <ArrowRight aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function SiteFooter({ t }: { t: Messages }) {
  const m = t.home;
  const link = 'text-callout font-medium text-text-secondary hover:text-text-primary';
  return (
    <footer className="border-t border-border-subtle">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-5 px-4 py-8 sm:px-8">
        <div className="flex items-center gap-4">
          <Logo />
          <span className="text-callout text-text-tertiary">{m.footer}</span>
        </div>
        <nav aria-label={m.nav.footerLabel} className="flex flex-wrap gap-x-6 gap-y-2 sm:ml-auto">
          <Link href="/partner-werden" className={link}>
            {m.join}
          </Link>
          <Link href="/login" className={link}>
            {m.login}
          </Link>
          {CONTACT_EMAIL ? (
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {m.contact}
            </a>
          ) : null}
        </nav>
        <LocaleSwitcher />
      </div>
    </footer>
  );
}
