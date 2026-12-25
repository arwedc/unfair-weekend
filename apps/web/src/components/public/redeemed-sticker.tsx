import { CircleCheck } from 'lucide-react';
import type { getT } from '@/lib/i18n/locale';

/** Kleiner Aufkleber „Gast ist da“, wie ihn die Gästeliste nach dem Einlösen zeigt. */
export function RedeemedSticker({
  i18n,
  className = '',
}: {
  i18n: Awaited<ReturnType<typeof getT>>;
  className?: string;
}) {
  const { guests } = i18n.t.home.features;
  const [guest] = guests.sample;
  if (!guest) return null;
  return (
    <span
      aria-hidden
      className={`flex items-center gap-3 rounded-xl border border-border-default bg-surface-default py-2.5 pl-2.5 pr-5 text-left text-text-primary ${className}`}
    >
      <span className="grid size-10 place-items-center rounded-full bg-status-success-solid text-status-success-on-solid">
        <CircleCheck className="size-5" />
      </span>
      <span>
        <span className="block text-body-strong">{guest.name}</span>
        <span className="block text-footnote text-text-secondary">
          {guest.seats}, {guests.redeemed.toLowerCase()}
        </span>
      </span>
    </span>
  );
}
