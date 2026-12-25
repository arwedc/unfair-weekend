import { claimVoucherSchema, formatPrice } from '@repo/shared';
import { useRouter } from 'expo-router';
import { useState, type RefObject } from 'react';

import { PriceButton } from '@/components/offers/BuyBar';
import { Button, Sheet, Text, type SheetRef } from '@/components/ui';
import { blockedNotice } from '@/features/auth/account';
import { useAuth } from '@/features/auth/auth-context';
import { cancelPolicyText } from '@/features/offers/feed-logic';
import { useSettings } from '@/features/offers/queries';
import { useBookingMode } from '@/features/payments/queries';
import type { OfferDetail } from '@/features/offers/types';
import { askForPushAfterClaim } from '@/features/push/push';
import { useClaimVoucher } from '@/features/vouchers/queries';
import { maxSelectableSeats, seatsText } from '@/features/vouchers/voucher-logic';
import { errorMessage } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors } from '@/theme';

import { SeatPicker } from './SeatPicker';

export interface ClaimSheetProps {
  ref: RefObject<SheetRef | null>;
  offer: OfferDetail;
}

/**
 * Platzwahl und „Code holen“. Ob es klappt, entscheidet der Server (`claim_voucher`).
 * Mit Zahlungen (Flag `payments_enabled`) geht es stattdessen weiter zum Checkout.
 */
export function ClaimSheet({ ref, offer }: ClaimSheetProps) {
  const router = useRouter();
  const { t, locale } = useT();
  const m = t.parts.claim;
  const { account } = useAuth();
  const { data: settings } = useSettings();
  const claim = useClaimVoucher();
  const paid = useBookingMode() === 'bezahlung';
  const [wanted, setWanted] = useState(1);

  const max = maxSelectableSeats(offer);
  const seats = Math.min(Math.max(wanted, 1), Math.max(max, 1));
  const chosen = seatsText(seats, locale);
  const price = (cents: number) => formatPrice(cents * seats, { omitZeroCents: true, locale });
  const blocked = account ? blockedNotice(account, locale) : null;

  const submit = () => {
    const parsed = claimVoucherSchema.safeParse({ offer_id: offer.id, seats });
    if (!parsed.success) return;
    if (paid) {
      ref.current?.dismiss();
      router.push({
        pathname: '/bezahlen/[id]',
        params: { id: parsed.data.offer_id, plaetze: String(parsed.data.seats) },
      });
      return;
    }
    claim.mutate(
      { offerId: parsed.data.offer_id, seats: parsed.data.seats },
      {
        onSuccess: (voucherId) => {
          haptics.success();
          ref.current?.dismiss();
          if (voucherId) router.push({ pathname: '/code/[id]', params: { id: voucherId } });
          else router.dismissTo('/codes');
          // Guter Moment für die Push-Erlaubnis: jetzt geht es um die Erinnerung vor dem Start.
          void askForPushAfterClaim();
        },
        onError: () => {
          haptics.error();
        },
      },
    );
  };

  if (blocked) {
    return (
      <Sheet ref={ref} title={m.blockedTitle}>
        <Text variant="body" color="secondary">
          {blocked}
        </Text>
        <Button label={m.gotIt} fullWidth onPress={() => ref.current?.dismiss()} />
      </Sheet>
    );
  }

  return (
    <Sheet ref={ref} title={m.howMany} onDismiss={() => claim.reset()}>
      <Text variant="callout" color="secondary">
        {max > 1 ? m.upTo(seatsText(max, locale)) : m.onePerPerson}
      </Text>

      <SeatPicker value={seats} max={Math.max(max, 1)} onChange={setWanted} label={m.seats} />

      {claim.error ? (
        <Text
          variant="callout"
          align="center"
          accessibilityLiveRegion="polite"
          style={{ color: colors.status.error.text }}
        >
          {errorMessage(claim.error)}
        </Text>
      ) : null}

      {/* Dasselbe Preisschild wie auf der Angebotsseite, jetzt mit der Summe. */}
      <PriceButton
        lead={price(offer.deal_price_cents)}
        was={price(offer.original_price_cents)}
        label={paid ? m.toCheckout : m.getCode}
        accessibilityLabel={[
          paid ? m.toCheckoutFor(chosen) : m.getCodeFor(chosen),
          t.parts.card.priceAria(price(offer.deal_price_cents), price(offer.original_price_cents)),
        ].join(', ')}
        loading={claim.isPending}
        disabled={max < 1}
        onPress={submit}
      />

      <Text variant="footnote" color="secondary" align="center">
        {paid ? m.payInApp : m.payOnSite}{' '}
        {cancelPolicyText(offer.type, settings?.cancel_deadline_hours, locale)}
      </Text>
    </Sheet>
  );
}
