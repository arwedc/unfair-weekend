import { Categories } from '@/components/home/categories';
import { Faq } from '@/components/home/faq';
import { getT } from '@/lib/i18n/locale';
import { WaitlistProvider } from '@/lib/waitlist/store';
import type { Waiter, Waitlist } from '@/lib/waitlist/types';
import { BusinessBand, StartClosing, StartFooter, StartHeader } from './page-sections';
import { PeopleSprite } from './people-sprite';
import { Race } from './race';
import { Stage } from './stage';
import { TryIt } from './try-it';

/** Die ganze Startseite für Nutzer. Einladungslinks (`/platz/42`) zeigen sie mit offenem Automaten. */
export async function StartView({
  waitlist,
  serverNow,
  invitedBy = null,
  demo = false,
}: {
  waitlist: Waitlist | null;
  serverNow: number;
  invitedBy?: Waiter | null;
  demo?: boolean;
}) {
  const i18n = await getT();
  const { t } = i18n;
  return (
    <WaitlistProvider initial={waitlist} invitedBy={invitedBy} demo={demo}>
      <div className="bg-surface-default">
        <a
          href="#inhalt"
          className="btn sr-only bg-ink text-text-inverse focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
        >
          {t.shell.skip}
        </a>
        <PeopleSprite />
        <StartHeader t={t} />
        <main id="inhalt" tabIndex={-1} className="overflow-x-clip focus:outline-none">
          <Stage serverNow={serverNow} />
          <div className="mx-auto max-w-7xl space-y-20 px-4 py-20 sm:px-8 lg:space-y-32 lg:py-28">
            <TryIt />
            <Race />
            <Categories i18n={i18n} texts={t.start} />
            <BusinessBand t={t} />
            <Faq texts={t.start.faq} />
            <StartClosing t={t} />
          </div>
        </main>
        <StartFooter t={t} />
      </div>
    </WaitlistProvider>
  );
}
