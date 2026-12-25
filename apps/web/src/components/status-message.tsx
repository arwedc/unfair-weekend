import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { Logo } from '@/components/logo';

/** Fehlerseite oder „Nicht gefunden“: großes Bildzeichen, ein Satz dazu und der nächste Schritt. */
export function StatusMessage({
  icon: Icon,
  sticker,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  /** Kurzer Aufkleber auf dem Bild, z. B. „404“. */
  sticker?: string;
  title: string;
  text: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-10 text-center sm:py-16">
      <div aria-hidden className="relative mx-auto mb-10 size-32">
        <span className="absolute inset-0 -translate-x-4 -translate-y-1 -rotate-12 rounded-[32px] bg-gold-200" />
        <span className="absolute inset-0 rotate-6 rounded-[32px] bg-accent-solid" />
        <Icon className="absolute inset-0 m-auto size-14 text-accent-on-solid" strokeWidth={1.75} />
        {sticker ? (
          <span className="absolute -bottom-4 -right-10 -rotate-6 rounded-[14px] border border-border-subtle bg-surface-default px-3.5 py-1.5 font-display text-title2 font-black text-text-primary">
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

/** Rahmen für solche Seiten außerhalb von Portal und Admin: nur Logo und Sprache. */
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
        <Link href="/" aria-label={homeLabel} className="rounded-[12px]">
          <Logo />
        </Link>
        <LocaleSwitcher />
      </header>
      <main className="grid flex-1 place-items-center pb-16">{children}</main>
    </div>
  );
}
