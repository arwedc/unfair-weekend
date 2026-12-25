'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { Segmented } from '@/components/segmented';

export interface Tab {
  key: string;
  label: string;
  count?: number;
  content: ReactNode;
}

/**
 * Reiter, deren Inhalte alle schon geladen sind. Der offene steht als `?<param>=<key>` in der
 * Adresse, der erste ohne Zusatz. Alle bleiben beim Wechsel im Dokument, damit angefangene
 * Eingaben nicht verloren gehen.
 */
export function Tabs({
  label,
  param,
  tabs,
  id,
}: {
  label: string;
  param: string;
  tabs: readonly Tab[];
  /** Sprungziel für `TabLink`. */
  id?: string;
}) {
  const pathname = usePathname();
  const requested = useSearchParams().get(param);
  const active = tabs.some(({ key }) => key === requested) ? requested : tabs[0]?.key;
  return (
    <div id={id} tabIndex={id ? -1 : undefined} className="scroll-mt-6 focus:outline-none">
      <div className="mb-5">
        <Segmented
          label={label}
          active={active ?? ''}
          onSelect={({ href }) => window.history.pushState(null, '', href)}
          segments={tabs.map(({ key, label: name, count }, index) => ({
            key,
            label: name,
            count,
            href: index === 0 ? pathname : `${pathname}?${param}=${key}`,
          }))}
        />
      </div>
      {tabs.map(({ key, content }) => (
        <div key={key} hidden={key !== active}>
          {content}
        </div>
      ))}
    </div>
  );
}

/** Link auf einen Reiter derselben Seite: öffnet ihn ohne Anfrage an den Server und springt hin. */
export function TabLink({
  param,
  tab,
  target,
  className,
  children,
}: {
  param: string;
  tab: string;
  /** `id` der Reiter. */
  target: string;
  className?: string;
  children: ReactNode;
}) {
  const href = `${usePathname()}?${param}=${tab}`;
  return (
    <Link
      href={href}
      prefetch={false}
      className={className}
      onNavigate={(event) => {
        event.preventDefault();
        window.history.pushState(null, '', href);
        const tabs = document.getElementById(target);
        tabs?.scrollIntoView();
        tabs?.focus({ preventScroll: true });
      }}
    >
      {children}
    </Link>
  );
}
