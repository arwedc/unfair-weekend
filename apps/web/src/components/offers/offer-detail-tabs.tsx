'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { Segmented } from '@/components/segmented';
import { useT } from '@/lib/i18n/context';

/**
 * Gästeliste und Formular eines Angebots. Beide bleiben beim Wechsel im Dokument, damit
 * angefangene Änderungen nicht verloren gehen. Der Reiter steht als `?ansicht=bearbeiten` in der
 * Adresse.
 */
export function OfferDetailTabs({
  offerId,
  guestCount,
  guests,
  edit,
}: {
  offerId: string;
  guestCount: number;
  guests: ReactNode;
  edit: ReactNode;
}) {
  const { t } = useT();
  const m = t.offers.detail;
  const editing = useSearchParams().get('ansicht') === 'bearbeiten';
  const path = `/angebote/${offerId}`;
  return (
    <>
      <div className="mb-5">
        <Segmented
          label={m.tabs}
          active={editing ? 'bearbeiten' : 'gaeste'}
          onSelect={({ href }) => window.history.pushState(null, '', href)}
          segments={[
            { key: 'gaeste', href: path, label: m.guests, count: guestCount },
            { key: 'bearbeiten', href: `${path}?ansicht=bearbeiten`, label: m.edit },
          ]}
        />
      </div>
      <div hidden={editing}>{guests}</div>
      <div hidden={!editing}>{edit}</div>
    </>
  );
}
