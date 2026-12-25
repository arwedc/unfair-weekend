import { Ban, CircleCheck, CircleDot, Clock } from 'lucide-react';
import { type Enums, type Tables } from '@repo/shared';
import { getLabels, type Locale } from '@repo/shared/i18n';
import { formatDateRange, formatTimeRange } from '@repo/shared/utils';
import { Badge } from '@/components/ui';
import { getMessages } from '@/lib/i18n/messages';
import { keepTogether } from '@/lib/keep-together';
import { isOfferEnded } from '@/lib/offers/archive';

export function OfferTime({
  offer,
  locale,
}: {
  offer: Pick<Tables<'offers'>, 'type' | 'starts_at' | 'ends_at'>;
  locale: Locale;
}) {
  return offer.type === 'einzeltermin'
    ? keepTogether(formatTimeRange(offer.starts_at, offer.ends_at, undefined, locale))
    : formatDateRange(offer.starts_at, offer.ends_at, undefined, locale);
}

type StatusFields = Pick<
  Tables<'offers'>,
  'status' | 'type' | 'starts_at' | 'ends_at' | 'capacity' | 'seats_taken'
>;

/**
 * Status eines Angebots als Schild. „Beendet“, „Läuft gerade“ und „Ausgebucht“ ergeben sich aus
 * Zeit und Plätzen. Läuft alles normal, zeigt `quiet` gar kein Schild (Listen).
 */
export function OfferStatusBadge({
  offer,
  now,
  locale,
  quiet = false,
}: {
  offer: StatusFields;
  now: Date;
  locale: Locale;
  quiet?: boolean;
}) {
  const t = getMessages(locale);
  const label = getLabels(locale).offerStatus[offer.status satisfies Enums<'offer_status'>];

  if (offer.status === 'abgesagt') {
    return (
      <Badge tone="error" icon={Ban}>
        {label}
      </Badge>
    );
  }
  if (offer.status === 'entfernt') return <Badge icon={Ban}>{label}</Badge>;
  if (isOfferEnded(offer, now)) return <Badge icon={Clock}>{t.offers.views.ended}</Badge>;
  if (offer.seats_taken >= offer.capacity) {
    return (
      <Badge tone="success" icon={CircleCheck}>
        {t.overview.soldOut}
      </Badge>
    );
  }
  if (offer.type === 'einzeltermin' && Date.parse(offer.starts_at) <= now.getTime()) {
    return (
      <Badge tone="accent" icon={CircleDot}>
        {t.overview.running}
      </Badge>
    );
  }
  return quiet ? null : (
    <Badge tone="success" icon={CircleDot}>
      {label}
    </Badge>
  );
}
