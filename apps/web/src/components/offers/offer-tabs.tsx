'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { Segmented } from '@/components/segmented';
import { useT } from '@/lib/i18n/context';
import { parseOfferView, type OfferView } from '@/lib/offers/archive';

/**
 * Aktuelle Angebote und Archiv. Beide Listen kommen mit der Seite, der Wechsel braucht deshalb
 * keine neue Anfrage und steht trotzdem in der Adresse (`?ansicht=archiv`).
 */
export function OfferTabs({
  counts,
  current,
  archive,
}: {
  counts: Record<OfferView, number>;
  current: ReactNode;
  archive: ReactNode;
}) {
  const { t } = useT();
  const v = t.offers.views;
  const view = parseOfferView(useSearchParams().get('ansicht') ?? undefined);
  return (
    <>
      <div className="mb-4">
        <h2 className="sr-only">{t.overview.listTitle}</h2>
        <Segmented
          label={v.label}
          active={view}
          onSelect={({ href }) => window.history.pushState(null, '', href)}
          segments={[
            { key: 'aktuell', href: '/angebote', label: v.current, count: counts.aktuell },
            {
              key: 'archiv',
              href: '/angebote?ansicht=archiv',
              label: v.archive,
              count: counts.archiv,
            },
          ]}
        />
      </div>
      {view === 'archiv' ? archive : current}
    </>
  );
}
