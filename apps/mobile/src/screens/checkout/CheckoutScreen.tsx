import {
  bookingAmountCents,
  clockOffsetMs,
  formatCountdown,
  formatPrice,
  reservationSecondsLeft,
} from '@repo/shared';
import { PaymentSheet, PaymentSheetError, useStripe } from '@stripe/stripe-react-native';
import { Stack, useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { Button, EmptyState, LoadError, Skeleton, Text } from '@/components/ui';
import { Perforation } from '@/components/vouchers/Perforation';
import { cancelPolicyText, offerWhenText } from '@/features/offers/feed-logic';
import { useOffer, useSettings } from '@/features/offers/queries';
import type { StartedPaidBooking } from '@/features/payments/api';
import {
  checkoutPhase,
  isTimerUrgent,
  shouldReleaseOnLeave,
} from '@/features/payments/checkout-logic';
import {
  useCancelPaidBooking,
  useLivePaidBooking,
  useRefreshAfterBooking,
  useStartPaidBooking,
} from '@/features/payments/queries';
import { paymentsAvailable, stripeReturnUrl } from '@/features/payments/stripe-provider';
import { askForPushAfterClaim } from '@/features/push/push';
import { seatsText } from '@/features/vouchers/voucher-logic';
import { errorMessage } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, blocks, colors, layout, radii, radius, soft, space, textStyle } from '@/theme';

/** Sekündlich tickende Uhr, solange `active` ist (für den Reservierungs-Timer). */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/**
 * Bezahlen (Variante B): Plätze reservieren, Timer, PaymentSheet, dann live auf die
 * Bestätigung durch den Webhook warten und zum Code springen.
 */
export function CheckoutScreen({ offerId, seats }: { offerId: string; seats: number }) {
  const router = useRouter();
  const { t, locale } = useT();
  const m = t.parts.pay;
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { data: offer, error: offerError, isPending, refetch } = useOffer(offerId);
  const { data: settings } = useSettings();
  const start = useStartPaidBooking();
  const { mutate: releaseSeats } = useCancelPaidBooking();
  const refresh = useRefreshAfterBooking();

  const [started, setStarted] = useState<StartedPaidBooking | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const bookingId = started?.booking_id ?? null;
  const live = useLivePaidBooking(bookingId, { poll: submitted });
  const booking = live.data ?? null;
  const reservedUntil = booking?.reserved_until ?? started?.reserved_until ?? null;
  const now = useNow(reservedUntil !== null && !submitted);
  const secondsLeft = reservedUntil ? reservationSecondsLeft(reservedUntil, now, offsetMs) : 0;
  // Bis die Zeile per Realtime/Abfrage da ist, gilt die Antwort der Function (reserviert).
  const phase = checkoutPhase({
    booking: booking ?? (started ? { status: 'reserviert', cancel_reason: null } : null),
    submitted,
    secondsLeft,
  });

  // Verlässt jemand den Screen mit offener Reservierung, werden die Plätze sofort frei
  // (sonst erst nach Ablauf des Timers per Cron).
  const leaveRef = useRef<{ bookingId: string | null; release: boolean }>({
    bookingId: null,
    release: false,
  });
  useEffect(() => {
    leaveRef.current = { bookingId, release: shouldReleaseOnLeave(phase) };
  }, [bookingId, phase]);
  const left = useRef(false);
  useEffect(() => {
    const leave = leaveRef;
    left.current = false;
    return () => {
      left.current = true;
      const { bookingId: id, release } = leave.current;
      // Lädt danach auch das Angebot neu: Beim letzten Platz stünde dort sonst weiter „Ausgebucht“.
      if (id && release) releaseSeats(id);
    };
  }, [releaseSeats]);

  // Bezahlt: Code anzeigen.
  const voucherId = booking?.voucher_id ?? null;
  useEffect(() => {
    if (phase !== 'bezahlt') return;
    haptics.success();
    void refresh();
    const id = setTimeout(() => {
      if (voucherId) router.replace({ pathname: '/code/[id]', params: { id: voucherId } });
      else router.dismissTo('/codes');
      void askForPushAfterClaim();
    }, 1200);
    return () => clearTimeout(id);
  }, [phase, voucherId, refresh, router]);

  const openPaymentSheet = async (booking: StartedPaidBooking) => {
    setPresenting(true);
    setPayError(null);
    try {
      const init = await initPaymentSheet({
        paymentIntentClientSecret: booking.client_secret,
        merchantDisplayName: 'Hereinspaziert',
        returnURL: stripeReturnUrl(),
        allowsDelayedPaymentMethods: false,
        primaryButtonLabel: m.payNow(formatPrice(booking.amount_cents, { locale })),
        // Die App ist nur hell. Ohne feste Textfarben nimmt Stripe im Dark Mode weiße
        // Schrift, auf unseren weißen Feldern war dann nichts zu sehen.
        style: 'alwaysLight',
        // Link (Stripes „mit E-Mail speichern“) verwirrt im MVP nur. Karte reicht.
        link: { display: PaymentSheet.LinkDisplay.NEVER },
        appearance: {
          colors: {
            primary: colors.accent.strong,
            background: colors.surface.raised,
            componentBackground: colors.surface.default,
            componentBorder: colors.border.default,
            componentDivider: colors.border.default,
            primaryText: colors.text.primary,
            secondaryText: colors.text.secondary,
            componentText: colors.text.primary,
            placeholderText: colors.text.tertiary,
            icon: colors.text.secondary,
            error: colors.status.error.text,
          },
          shapes: { borderRadius: radius.input },
          primaryButton: {
            colors: { background: colors.background.inverse, text: colors.text.inverse },
            // radius.button ist „rund“ (9999); im PaymentSheet wirkt ein fester Wert sauberer.
            shapes: { borderRadius: radii.xl },
          },
        },
      });
      if (init.error) {
        setPayError(m.failed);
        return;
      }
      const { error } = await presentPaymentSheet();
      if (!error) {
        setSubmitted(true);
        return;
      }
      // Abbruch im Sheet: Reservierung bleibt, man kann innerhalb des Timers weitermachen.
      if (error.code !== PaymentSheetError.Canceled) {
        haptics.error();
        setPayError(m.failed);
      }
    } finally {
      setPresenting(false);
    }
  };

  const reserve = async () => {
    let result: StartedPaidBooking;
    try {
      result = await start.mutateAsync({ offerId, seats });
    } catch {
      // Den Text zeigt `start.error`.
      if (!left.current) haptics.error();
      return;
    }
    // Schon zurückgegangen, bevor die Antwort kam: Plätze freigeben statt 10 Minuten blockieren.
    if (left.current) {
      releaseSeats(result.booking_id);
      return;
    }
    setStarted(result);
    setOffsetMs(clockOffsetMs(result.server_now));
    void refresh();
    void openPaymentSheet(result);
  };

  const pay = () => void (started ? openPaymentSheet(started) : reserve());

  const restart = () => {
    setStarted(null);
    setSubmitted(false);
    setPayError(null);
    start.reset();
    void refresh();
  };

  // Die Plätze gibt der Effekt oben frei, sobald der Screen weg ist.
  const abort = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const header = <Stack.Screen options={{ title: t.common.screens.checkout }} />;

  if (isPending) {
    return (
      <View style={[styles.screen, styles.content]} accessible accessibilityLabel={m.loading}>
        {header}
        <Skeleton height={160} radius={radius.card} />
        <Skeleton height={56} />
      </View>
    );
  }

  if (offerError || !offer) {
    return (
      <View style={styles.screen}>
        {header}
        <LoadError error={offerError} onRetry={() => void refetch()} />
      </View>
    );
  }

  if (!paymentsAvailable) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState figure="pause" title={m.unavailableTitle} message={m.unavailableText} />
      </View>
    );
  }

  const total = started?.amount_cents ?? bookingAmountCents(offer.deal_price_cents, seats);
  const totalText = formatPrice(total, { locale });
  const ended = phase === 'abgelaufen' || phase === 'zu_spaet' || phase === 'abgebrochen';

  if (ended) {
    const info =
      phase === 'abgelaufen'
        ? { figure: 'pause' as const, title: m.expiredTitle, text: m.expiredText }
        : phase === 'zu_spaet'
          ? { figure: 'ausguck' as const, title: m.lateTitle, text: m.lateText }
          : { figure: 'pause' as const, title: m.cancelledTitle, text: m.cancelledText };
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState
          figure={info.figure}
          title={info.title}
          message={info.text}
          actionLabel={phase === 'zu_spaet' ? m.backToOffer : m.tryAgain}
          onAction={phase === 'zu_spaet' ? () => router.back() : restart}
        />
      </View>
    );
  }

  if (phase === 'bezahlt') {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState figure="jubel" title={m.paidTitle} message={m.paidText} />
      </View>
    );
  }

  const urgent = isTimerUrgent(secondsLeft);
  const countdown = formatCountdown(secondsLeft);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      {header}

      {/* Die Buchung sieht schon aus wie das Ticket, das danach unter „Buchungen“ liegt. */}
      <View style={styles.ticket}>
        <View style={styles.main}>
          <Text variant="bodyStrong">{offerWhenText(offer, new Date(), locale)}</Text>
          <Text variant="title2">{offer.title}</Text>
          <Text variant="body">{offer.location_name || offer.company_name}</Text>
        </View>
        <Perforation color={colors.background.default} />
        <View style={styles.stub} accessible>
          <View style={styles.stubText}>
            <Text variant="bodyStrong">{m.total}</Text>
            <Text variant="footnote">
              {m.seatsTimes(
                seatsText(seats, locale),
                formatPrice(offer.deal_price_cents, { locale }),
              )}
            </Text>
          </View>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.total}>
            {totalText}
          </Text>
        </View>
      </View>

      {phase === 'reserviert' ? (
        <View
          style={styles.timer}
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={m.timerAria(countdown)}
        >
          <Text style={[styles.timerValue, urgent && styles.timerValueUrgent]}>{countdown}</Text>
          <View style={styles.timerText}>
            <Text variant="bodyStrong">{m.reserved}</Text>
            <Text variant="footnote" color="secondary">
              {m.reservedHint}
            </Text>
          </View>
        </View>
      ) : null}

      {phase === 'bestaetigen' ? (
        <View style={styles.confirming} accessible accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.accent.strong} />
          <View style={styles.timerText}>
            <Text variant="bodyStrong">{m.confirming}</Text>
            <Text variant="footnote" color="secondary">
              {m.confirmingHint}
            </Text>
          </View>
        </View>
      ) : null}

      {phase === 'start' ? (
        <Text variant="footnote" color="secondary">
          {m.cancelRule(cancelPolicyText(offer.type, settings?.cancel_deadline_hours, locale))}
        </Text>
      ) : null}

      {start.error || payError ? (
        <Text
          variant="callout"
          align="center"
          accessibilityLiveRegion="polite"
          style={{ color: colors.status.error.text }}
        >
          {payError ?? errorMessage(start.error)}
        </Text>
      ) : null}

      {phase === 'start' || phase === 'reserviert' ? (
        <View style={styles.actions}>
          <Button
            label={phase === 'reserviert' ? m.payAgain : m.payNow(totalText)}
            icon={Lock}
            size="lg"
            fullWidth
            haptic
            loading={start.isPending || presenting}
            onPress={pay}
          />
          {phase === 'reserviert' ? (
            <Button label={m.abort} variant="ghost" fullWidth onPress={abort} />
          ) : null}
          <Text variant="footnote" color="tertiary" align="center" style={styles.secure}>
            {m.secure}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.default },
  content: {
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: space[4],
    paddingBottom: space[12],
    gap: space[5],
  },
  ticket: { backgroundColor: blocks.gold.bg, overflow: 'hidden', ...arcCorners('lg') },
  // Rechts Platz für den Bogen.
  main: { gap: space[1], padding: space[5], paddingRight: space[12], paddingBottom: space[3] },
  stub: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[4],
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[5],
  },
  stubText: { flex: 1, gap: space[0.5] },
  total: { ...textStyle('title1'), fontVariant: ['tabular-nums'] },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    padding: space[4],
    borderRadius: radius.card,
    backgroundColor: soft.tint,
  },
  timerValue: { ...textStyle('title1'), fontVariant: ['tabular-nums'] },
  // Koralle für das, was drängt, wie bei knappen Plätzen.
  timerValueUrgent: { color: colors.spark.text },
  timerText: { flex: 1, gap: space[0.5] },
  confirming: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    padding: space[4],
    borderRadius: radius.card,
    backgroundColor: soft.tint,
  },
  actions: { gap: space[3] },
  // Schmal, damit die zweite Zeile nicht nur aus einem Wort besteht.
  secure: { alignSelf: 'center', maxWidth: 260 },
});
