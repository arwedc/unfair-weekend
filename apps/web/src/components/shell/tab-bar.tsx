'use client';

import { ChevronRight, Ellipsis, LogOut, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useRef, type ReactNode } from 'react';
import { logout } from '@/app/actions';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { useT } from '@/lib/i18n/context';
import { activeHref, NAV, TAB_ACTION, type NavItem, type ShellArea } from './nav';

const tabClass =
  'flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-0.5 pt-1.5 text-[11px] font-semibold leading-4 tracking-tight transition-colors focus-visible:-outline-offset-2';

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const { t } = useT();
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`${tabClass} ${active ? 'text-text-primary' : 'text-text-tertiary'}`}
    >
      <span
        className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${
          active ? 'bg-accent-solid text-accent-on-solid' : ''
        }`}
      >
        <Icon aria-hidden className="size-5" strokeWidth={active ? 2.25 : 2} />
      </span>
      {item.label(t)}
    </Link>
  );
}

function ActionTab({ item }: { item: NavItem }) {
  const { t } = useT();
  const Icon = item.icon;
  return (
    <Link href={item.href} className={`${tabClass} text-text-primary`}>
      <span className="-mt-4 grid size-11 place-items-center rounded-full border-4 border-surface-default bg-accent-solid text-accent-on-solid">
        <Icon aria-hidden className="size-5" strokeWidth={2.75} />
      </span>
      {item.label(t)}
    </Link>
  );
}

function Tabs({
  area,
  pathname,
  account,
}: {
  area: ShellArea;
  pathname: string | null;
  account?: ReactNode;
}) {
  const { t } = useT();
  const sheet = useRef<HTMLDialogElement>(null);
  const close = () => sheet.current?.close();

  const action = TAB_ACTION[area];
  const tabs = NAV[area].filter((item) => item.tab);
  const rest = NAV[area].filter((item) => !item.tab);
  const active = activeHref(pathname, action ? [...NAV[area], action] : NAV[area]);
  const restActive = rest.some((item) => item.href === active);
  // Die Aktion steht in der Mitte: nach den ersten beiden Einträgen.
  const before = action ? tabs.slice(0, 2) : tabs;
  const after = action ? tabs.slice(2) : [];

  return (
    <>
      <nav
        aria-label={area === 'admin' ? t.common.nav.admin : t.common.nav.portal}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface-default pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg [&>li]:flex-1">
          {before.map((item) => (
            <li key={item.href}>
              <Tab item={item} active={item.href === active} />
            </li>
          ))}
          {action ? (
            <li>
              <ActionTab item={action} />
            </li>
          ) : null}
          {after.map((item) => (
            <li key={item.href}>
              <Tab item={item} active={item.href === active} />
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => sheet.current?.showModal()}
              className={`${tabClass} ${restActive ? 'text-text-primary' : 'text-text-tertiary'}`}
            >
              <span
                className={`grid h-7 w-12 place-items-center rounded-full ${
                  restActive ? 'bg-accent-solid text-accent-on-solid' : ''
                }`}
              >
                <Ellipsis aria-hidden className="size-5" />
              </span>
              {t.shell.more}
            </button>
          </li>
        </ul>
      </nav>

      <dialog
        ref={sheet}
        aria-label={t.shell.moreTitle}
        onClick={(event) => {
          // Klick auf den abgedunkelten Bereich neben dem Menü schließt es.
          if (event.target === event.currentTarget) close();
        }}
        className="mx-auto mb-0 mt-auto w-full max-w-lg rounded-t-sheet bg-surface-default text-text-primary backdrop:bg-surface-overlay motion-safe:open:animate-sheet-in motion-safe:open:backdrop:animate-fade-in lg:hidden"
      >
        <div className="px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          <div className="mb-3 flex items-center justify-between pl-2">
            <h2 className="text-title3">{t.shell.moreTitle}</h2>
            <button
              type="button"
              onClick={close}
              aria-label={t.shell.close}
              className="grid size-11 place-items-center rounded-full text-text-secondary hover:bg-background-muted hover:text-text-primary"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {account ? <div className="mb-2">{account}</div> : null}
          <ul>
            {rest.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onNavigate={close}
                    aria-current={item.href === active ? 'page' : undefined}
                    className={`flex min-h-14 items-center gap-3 rounded-input px-2 text-body-strong ${
                      item.href === active ? 'bg-accent-subtle' : 'hover:bg-background-muted'
                    }`}
                  >
                    <span className="grid size-9 place-items-center rounded-[10px] bg-background-muted text-text-secondary">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    {item.label(t)}
                    <ChevronRight aria-hidden className="ml-auto size-4 text-text-tertiary" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-border-subtle px-2 pt-4">
            <LocaleSwitcher />
            <form action={logout}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 rounded-button px-4 text-subhead font-semibold text-text-secondary hover:bg-background-muted hover:text-text-primary"
              >
                <LogOut aria-hidden className="size-[18px]" />
                {t.common.nav.logout}
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}

function ActiveTabs(props: { area: ShellArea; account?: ReactNode }) {
  return <Tabs {...props} pathname={usePathname()} />;
}

/** Leiste am unteren Rand auf Handy und Tablet, mit „Mehr“ für alle übrigen Bereiche. */
export function TabBar(props: { area: ShellArea; account?: ReactNode }) {
  return (
    <Suspense fallback={<Tabs {...props} pathname={null} />}>
      <ActiveTabs {...props} />
    </Suspense>
  );
}
