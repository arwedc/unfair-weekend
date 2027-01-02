import { Suspense } from 'react';
import { Categories } from '@/components/home/categories';
import { Faq } from '@/components/home/faq';
import { getT } from '@/lib/i18n/locale';
import { qrPicture } from '@/lib/launch/qr';
import type { Start } from '@/lib/launch/start';
import { openFaq } from '@/lib/launch/texts';
import { publicSiteUrl } from '@/lib/site-url';
import { WaitlistProvider } from '@/lib/waitlist/store';
import type { Waiter } from '@/lib/waitlist/types';
import { Evening } from './evening/evening';
import { Offers } from './open/offers';
import { OpenStage } from './open/open-stage';
import { OpeningBell } from './open/opening-bell';
import { BusinessBand, StartClosing, StartFooter, StartHeader } from './page-sections';
import { PeopleSprite } from './people-sprite';
import { Race } from './race';
import { Stage } from './stage';
import { StructuredData } from './structured-data';

/**
 * Die ganze Startseite für Nutzer. Vor dem Start steht dort die Warteliste, danach der geöffnete
 * Laden mit dem Weg zur App. Einladungslinks (`/platz/42`) zeigen sie mit offenem Automaten.
 */
export async function StartView({
  start: { now, waitlist, stores, open, demo },
  invitedBy = null,
}: {
  start: Start;
  invitedBy?: Waiter | null;
}) {
  const i18n = await getT();
  const { t } = i18n;
  /** Links zur App, sobald der Laden auf hat. */
  const app = open ? stores : null;
  const faq = app ? openFaq(t, app, (waitlist?.status.people ?? 0) > 0) : t.start.faq;
  return (
    <WaitlistProvider initial={waitlist} invitedBy={invitedBy} open={open} demo={demo}>
      <StructuredData faq={faq} app={app} />
      <div className="bg-surface-default">
        <a
          href="#inhalt"
          className="btn sr-only bg-ink text-text-inverse focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
        >
          {t.shell.skip}
        </a>
        <PeopleSprite />
        <StartHeader t={t} app={app} />
        <main id="inhalt" tabIndex={-1} className="overflow-x-clip focus:outline-none">
          {app ? (
            <OpenStage stores={app} code={qrPicture(`${await publicSiteUrl()}/app`)} />
          ) : (
            <Stage serverNow={now} />
          )}
          {/* Ohne Links zur App bleibt es auch nach dem Start bei der Warteliste. */}
          {stores && !open ? <OpeningBell serverNow={now} demo={demo} /> : null}
          <div className="mx-auto max-w-7xl space-y-20 px-4 py-20 sm:px-8 lg:space-y-32 lg:py-28">
            {app ? (
              <Suspense>
                <Offers stores={app} now={now} />
              </Suspense>
            ) : null}
            <Evening text={app ? t.start.open.how : t.start.how.text} stores={app} />
            {app ? null : <Race />}
            <Categories i18n={i18n} texts={t.start} />
            <BusinessBand t={t} />
            <Faq texts={faq} />
            <StartClosing t={t} app={app} />
          </div>
        </main>
        <StartFooter t={t} />
      </div>
    </WaitlistProvider>
  );
}
