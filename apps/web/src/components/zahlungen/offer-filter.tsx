'use client';

import { useRouter } from 'next/navigation';
import { useRef, useTransition } from 'react';
import { Select } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { useEarlyInput } from '@/lib/use-early-input';

/** Buchungen auf ein Angebot eingrenzen. Wechselt sofort, ohne eigenen Knopf. */
export function OfferFilter({
  offers,
  selected,
}: {
  offers: { id: string; title: string }[];
  selected: string;
}) {
  const { t } = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLLabelElement>(null);
  useEarlyInput(ref);
  return (
    <label ref={ref} className="block min-w-0 max-sm:w-full sm:max-w-72">
      <span className="sr-only">{t.payments.offer}</span>
      <Select
        // Ohne key bliebe die alte Auswahl stehen, wenn die Adresse den Filter ändert.
        key={selected}
        defaultValue={selected}
        aria-busy={pending}
        onChange={(event) => {
          const id = event.target.value;
          startTransition(() =>
            router.push(id ? `/auszahlungen?angebot=${id}` : '/auszahlungen', { scroll: false }),
          );
        }}
      >
        <option value="">{t.payments.allOffers}</option>
        {offers.map((offer) => (
          <option key={offer.id} value={offer.id}>
            {offer.title}
          </option>
        ))}
      </Select>
    </label>
  );
}
