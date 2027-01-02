import { Suspense, type ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/i18n/locale-switcher';
import { LegalLinks } from '@/components/legal/legal-links';
import { LogoLink } from '@/components/logo';
import { getT } from '@/lib/i18n/locale';
import { LogoutButton } from './logout-button';
import { AREA_HOME, type ShellArea } from './nav';
import { SidebarNav } from './sidebar-nav';
import { TabBar } from './tab-bar';
import { VenueBox, VenueBoxSkeleton, VenueChip } from './venue-box';

/**
 * Grundgerüst für Portal und Admin. Am Rechner Seitenleiste links, auf Handy und Tablet ein
 * schmaler Kopf und eine Leiste unten, auf Papier nur der Kopf. Die Menüpunkte stehen in `nav.ts`.
 */
export async function AppShell({ area, children }: { area: ShellArea; children: ReactNode }) {
  const { t } = await getT();
  const areaName = area === 'admin' ? t.shell.adminArea : t.shell.partnerArea;
  const homeLabel = t.common.nav.toOverview;
  const areaBadge = (
    <span className="rounded-badge bg-accent-subtle px-2 py-1 text-caption font-semibold text-accent-on-subtle">
      {areaName}
    </span>
  );

  return (
    <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] print:block">
      <a
        href="#inhalt"
        className="btn sr-only bg-accent-solid text-accent-on-solid focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        {t.shell.skip}
      </a>

      <header className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-border-subtle bg-surface-default px-4 py-6 lg:flex print:hidden">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3 pl-2">
          <LogoLink href={AREA_HOME[area]} label={homeLabel} />
          {area === 'admin' ? areaBadge : null}
        </div>
        {area === 'portal' ? (
          <Suspense fallback={<VenueBoxSkeleton />}>
            <VenueBox />
          </Suspense>
        ) : null}
        <SidebarNav area={area} />
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-4">
          <LogoutButton label={t.common.nav.logout} />
          <LocaleSwitcher />
        </div>
      </header>

      <div className="flex min-h-dvh min-w-0 flex-col print:block print:min-h-0">
        <header className="flex min-h-14 items-center justify-between gap-3 border-b border-border-subtle bg-surface-default px-4 sm:px-6 lg:hidden print:flex print:px-0">
          <LogoLink href={AREA_HOME[area]} label={homeLabel} />
          {area === 'portal' ? (
            <Suspense fallback={null}>
              <VenueChip />
            </Suspense>
          ) : (
            areaBadge
          )}
        </header>
        <main
          id="inhalt"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 focus:outline-none sm:px-6 sm:pt-8 lg:px-10 lg:pb-16 lg:pt-10 print:px-0 print:pb-0 print:pt-6"
        >
          {children}
          <LegalLinks className="mt-16 border-t border-border-subtle pt-4 print:hidden" />
        </main>
      </div>

      <TabBar
        area={area}
        account={
          area === 'portal' ? (
            <Suspense fallback={<VenueBoxSkeleton />}>
              <VenueBox />
            </Suspense>
          ) : undefined
        }
      />
    </div>
  );
}
