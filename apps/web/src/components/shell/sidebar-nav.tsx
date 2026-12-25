'use client';

import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { useT } from '@/lib/i18n/context';
import { activeHref, NAV, type NavItem, type ShellArea } from './nav';

/** Punkt am rechten Rand, solange die Seite noch lädt. Erscheint erst nach kurzer Zeit. */
function PendingDot() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`ml-auto size-2 shrink-0 rounded-full bg-accent-solid transition-opacity ${
        pending ? 'animate-pulse opacity-100 delay-150' : 'opacity-0'
      }`}
    />
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const { t } = useT();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`group flex min-h-12 items-center gap-3 rounded-[14px] py-1.5 pl-2 pr-3 text-callout font-semibold transition-colors ${
        active
          ? 'bg-accent-subtle text-text-primary'
          : 'text-text-secondary hover:bg-background-muted hover:text-text-primary'
      }`}
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-[10px] transition-colors ${
          active
            ? 'bg-accent-solid text-accent-on-solid'
            : 'text-text-tertiary group-hover:text-text-primary'
        }`}
      >
        <Icon aria-hidden className="size-5" strokeWidth={active ? 2.25 : 2} />
      </span>
      {item.label(t)}
      <PendingDot />
    </Link>
  );
}

function SidebarList({ area, pathname }: { area: ShellArea; pathname: string | null }) {
  const { t } = useT();
  const active = activeHref(pathname, NAV[area]);
  return (
    <nav aria-label={area === 'admin' ? t.common.nav.admin : t.common.nav.portal}>
      <ul className="space-y-1">
        {NAV[area].map((item) => (
          <li key={item.href}>
            <SidebarLink item={item} active={item.href === active} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ActiveSidebarList({ area }: { area: ShellArea }) {
  return <SidebarList area={area} pathname={usePathname()} />;
}

/** Menü der Seitenleiste. Bis der Pfad feststeht (Seiten mit ID), ist noch nichts markiert. */
export function SidebarNav({ area }: { area: ShellArea }) {
  return (
    <Suspense fallback={<SidebarList area={area} pathname={null} />}>
      <ActiveSidebarList area={area} />
    </Suspense>
  );
}
