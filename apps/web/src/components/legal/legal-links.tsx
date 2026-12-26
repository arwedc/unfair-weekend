'use client';

import Link from 'next/link';
import { LEGAL_PAGES, LEGAL_TITLES } from '@repo/shared/legal';
import { useT } from '@/lib/i18n/context';

/** Impressum, Datenschutz und Bedingungen. Müssen von jeder Seite aus erreichbar sein. */
export function LegalLinks({ className = '' }: { className?: string }) {
  const { locale, t } = useT();
  const links = [
    ...LEGAL_PAGES.map((page) => ({ href: `/${page}`, label: LEGAL_TITLES[locale][page] })),
    { href: '/konto-loeschen', label: t.legal.deletion.title },
  ];
  return (
    <nav aria-label={t.legal.navLabel} className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className="py-1 text-footnote text-text-secondary hover:text-text-primary hover:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
