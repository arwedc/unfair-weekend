import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonClass } from '@/components/ui';
import type { Messages } from '@/lib/i18n/messages';
import type { QrPicture } from '@/lib/launch/qr';
import type { AppStores } from '@/lib/launch/stores';
import { StoreButtons } from '../open/store-buttons';
import { OpenInApp } from './open-in-app';

/**
 * Der Weg zum Platz: am Handy in die App, am Computer per QR-Code aufs Handy. Vor dem Start gibt es
 * die App nur für Testerinnen, alle anderen können sich anstellen.
 */
export function GetSeat({
  id,
  code,
  app,
  t,
}: {
  id: string;
  /** Diese Seite als QR-Code. `null`, wenn die Adresse dafür zu lang ist. */
  code: QrPicture | null;
  /** Links zur App, sobald der Laden auf hat. */
  app: AppStores | null;
  t: Messages;
}) {
  const m = t.offerPage;
  return (
    // `app` heißt das Ziel der Knöpfe „App holen“ (`APP_HREF`).
    <section
      id="app"
      className="scroll-mt-24 space-y-4 rounded-card bg-accent-solid p-5 text-ink sm:p-6"
    >
      <div className="space-y-3 lg:hidden">
        <OpenInApp id={id} stores={app} />
      </div>
      {code ? (
        <div className="hidden items-center gap-5 lg:flex">
          <svg
            role="img"
            aria-label={m.scanCode}
            viewBox={`-3 -3 ${code.size + 6} ${code.size + 6}`}
            shapeRendering="crispEdges"
            className="size-36 shrink-0 rounded-lg bg-surface-default fill-ink"
          >
            <path d={code.path} />
          </svg>
          <div>
            <h2 className="text-title3">{m.scanTitle}</h2>
            <p className="mt-1 text-callout">{m.scanText}</p>
          </div>
        </div>
      ) : null}
      {app ? (
        <div>
          <p className="text-callout">{m.noApp}</p>
          <StoreButtons stores={app} className="mt-3" />
        </div>
      ) : (
        <div>
          <h2 className="text-body-strong">{m.soonTitle}</h2>
          <p className="mt-0.5 text-callout">{m.soonText}</p>
          <Link href="/#anstellen" className={buttonClass('secondary', 'mt-3')}>
            {m.soonLink}
            <ArrowRight aria-hidden />
          </Link>
        </div>
      )}
    </section>
  );
}
