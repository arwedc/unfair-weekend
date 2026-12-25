import type { RpcRow } from '@repo/shared';
import type { EnumLabels } from '@repo/shared/i18n';
import { Badge, type Tone } from '@/components/ui';

type Booking = Pick<
  RpcRow<'get_location_bookings'>,
  'status' | 'refund_status' | 'transfer_status'
>;

const BOOKING_TONE: Record<Booking['status'], Tone> = {
  reserviert: 'neutral',
  abgelaufen: 'neutral',
  bezahlt: 'accent',
  storniert: 'neutral',
  erstattet: 'neutral',
  eingeloest: 'accent',
  no_show: 'warning',
  ausgezahlt: 'success',
};

export const REFUND_TONE: Record<NonNullable<Booking['refund_status']>, Tone> = {
  offen: 'warning',
  angefragt: 'warning',
  erstattet: 'neutral',
  fehlgeschlagen: 'error',
};

export const TRANSFER_TONE: Record<NonNullable<Booking['transfer_status']>, Tone> = {
  ueberwiesen: 'success',
  zurueckholen: 'warning',
  zurueckgeholt: 'neutral',
  fehlgeschlagen: 'error',
};

/** Ein Schild je Buchung: Erstattung und Überweisung sagen mehr als der Status der Buchung. */
export function BookingStatusBadge({ booking, labels }: { booking: Booking; labels: EnumLabels }) {
  if (booking.refund_status) {
    return (
      // „Erstattung fehlgeschlagen“ ist länger als eine halbe Handybreite.
      <Badge tone={REFUND_TONE[booking.refund_status]} className="!whitespace-normal">
        {labels.refundStatus[booking.refund_status]}
      </Badge>
    );
  }
  if (booking.transfer_status) {
    return (
      <Badge tone={TRANSFER_TONE[booking.transfer_status]}>
        {labels.transferStatus[booking.transfer_status]}
      </Badge>
    );
  }
  return <Badge tone={BOOKING_TONE[booking.status]}>{labels.bookingStatus[booking.status]}</Badge>;
}
