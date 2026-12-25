'use client';

import { Check } from 'lucide-react';
import type { RedeemedCode } from '@/app/(portal)/einloesen/actions';
import { DotList } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

/**
 * Grüne Bestätigung nach dem Einlösen: wer, wie viele Plätze, welches Angebot. Gehört in einen
 * Bereich mit `role="status"`, der schon vorher auf der Seite steht. Nur dann wird sie vorgelesen.
 */
export function RedeemedNotice({ code }: { code: RedeemedCode }) {
  const { t } = useT();
  return (
    <div className="flex items-center gap-4 rounded-card bg-status-success-subtle p-4 text-status-success-on-subtle motion-safe:animate-rise sm:p-5">
      <span
        aria-hidden
        className="grid size-12 shrink-0 place-items-center rounded-full bg-status-success-solid text-status-success-on-solid"
      >
        <Check className="size-6" strokeWidth={3} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-caption font-semibold">{t.checkin.redeemed}</p>
        <p className="text-wrap text-title3">
          {code.guest}, <span className="whitespace-nowrap">{t.checkin.seats(code.seats)}</span>
        </p>
        <DotList className="mt-0.5 text-footnote">
          {code.offerTitle}
          {code.shortCode}
        </DotList>
      </div>
    </div>
  );
}
