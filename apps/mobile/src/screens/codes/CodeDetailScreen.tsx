import { formatPrice } from '@repo/shared';
import * as Brightness from 'expo-brightness';
import { Stack, useRouter } from 'expo-router';
import { Navigation, Star, Ticket } from 'lucide-react-native';
import { useEffect, useRef, type ComponentRef } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Figure, figureHeight } from '@/components/figures';
import {
  Button,
  EmptyState,
  HEADER_BAR,
  type Fact,
  FactList,
  LoadError,
  Sheet,
  type SheetRef,
  Skeleton,
  Text,
} from '@/components/ui';
import { Perforation } from '@/components/vouchers/Perforation';
import { ReviewSheet } from '@/components/reviews/ReviewSheet';
import { Stars } from '@/components/reviews/Stars';
import { StaleCodesNotice } from '@/components/vouchers/StaleCodesNotice';
import { useAuth } from '@/features/auth/auth-context';
import { bookingForVoucher } from '@/features/payments/checkout-logic';
import { useCancelPaidBooking, useMyPaidBookings } from '@/features/payments/queries';
import { useMyReviewForLocation } from '@/features/reviews/queries';
import { useCancelVoucher, useMyCodes } from '@/features/vouchers/queries';
import {
  cancelHint,
  pastSummary,
  seatsText,
  voucherQrValue,
  voucherStatusInfo,
  voucherWhenText,
} from '@/features/vouchers/voucher-logic';
import { errorMessage } from '@/lib/api-error';
import { env } from '@/lib/env';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { openInMaps } from '@/lib/open-external';
import { usePullRefresh } from '@/lib/use-pull-refresh';
import { arc, arcCorners, blocks, colors, layout, radii, space, textStyle } from '@/theme';

const QR_SIZE = 216;
/** Breite des Kiepenkerls, der hinter dem Ticket hervorschaut. */
const PEEK_WIDTH = 252;

/** Bildschirm hell stellen, solange der QR-Code gezeigt wird, damit der Scanner ihn gut liest. */
function useMaxBrightness(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let previous: number | null = null;
    let cancelled = false;
    void (async () => {
      try {
        previous = await Brightness.getBrightnessAsync();
        if (!cancelled) await Brightness.setBrightnessAsync(1);
      } catch {
        // Helligkeit ist nur Komfort. Wenn es nicht geht, bleibt alles wie es ist.
      }
    })();
    return () => {
      cancelled = true;
      const restore =
        Platform.OS === 'android'
          ? Brightness.restoreSystemBrightnessAsync()
          : previous !== null
            ? Brightness.setBrightnessAsync(previous)
            : Promise.resolve();
      void restore.catch(() => undefined);
    };
  }, [enabled]);
}

/** Ein Code im Detail: großer QR-Code, Kurzcode, Status und Stornieren. */
export function CodeDetailScreen({ voucherId }: { voucherId: string }) {
  const router = useRouter();
  const { t, locale } = useT();
  const m = t.screens.code;
  const cancelSheet = useRef<SheetRef>(null);
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { ready, userId } = useAuth();
  const { vouchers, error, isPending, staleSince, isRefetching, refetch } = useMyCodes();
  const pull = usePullRefresh(refetch);
  const cancelCode = useCancelVoucher();
  const cancelPaid = useCancelPaidBooking();
  const { data: paidBookings } = useMyPaidBookings();
  const paidBooking = bookingForVoucher(paidBookings, voucherId);
  // Bezahlte Codes storniert die Function: Sie erstattet sofort statt erst per Worker.
  const cancel = paidBooking ? cancelPaid : cancelCode;

  const voucher = vouchers?.find((entry) => entry.id === voucherId) ?? null;
  const reviewSheet = useRef<SheetRef>(null);
  const myReview = useMyReviewForLocation(voucher?.location_id ?? '');
  const active = voucher?.status === 'aktiv';
  useMaxBrightness(active);

  const header = <Stack.Screen options={{ title: t.common.screens.code }} />;

  if (ready && userId === null) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState
          figure="ticket"
          title={m.signInTitle}
          message={m.signInText}
          actionLabel={t.common.signIn}
          onAction={() => router.push('/anmelden')}
        />
      </View>
    );
  }

  // Laden und Fehler nur, solange der Code fehlt. Wer ihn gerade vorzeigt, soll ihn behalten,
  // auch wenn das Netz vor Ort schlecht ist.
  // `isRefetching`: Ein gerade geholter Code fehlt noch in der alten Liste.
  if (!voucher && (!ready || isPending || isRefetching)) {
    return (
      <View style={[styles.screen, styles.content]} accessible accessibilityLabel={m.loading}>
        {header}
        <Skeleton height={520} style={arcCorners('md', radii['2xl'])} />
      </View>
    );
  }

  if (!voucher && error) {
    return (
      <View style={styles.screen}>
        {header}
        <LoadError error={error} onRetry={() => void refetch()} />
      </View>
    );
  }

  if (!voucher) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState
          figure="ausguck"
          title={m.notFoundTitle}
          message={m.notFoundText}
          actionLabel={m.toCodes}
          onAction={() => router.dismissTo('/codes')}
        />
      </View>
    );
  }

  const status = voucherStatusInfo(voucher, locale);
  const hint = cancelHint(voucher, undefined, locale);

  const paidAmount = paidBooking ? formatPrice(paidBooking.amount_cents, { locale }) : null;
  const place = voucher.location_name || voucher.company_name;
  // Hinter dem gültigen Code steht Gold, vergangene Codes liegen ruhig auf Weiß.
  const page = active ? colors.accent.solid : colors.background.default;

  const facts: Fact[] = [
    { label: m.factWhen, value: voucherWhenText(voucher, undefined, locale) },
    { label: m.factPlace, value: place, note: voucher.address },
    { label: m.factSeats, value: seatsText(voucher.seats, locale) },
    ...(paidBooking && paidAmount
      ? [
          {
            label: paidBooking.status === 'erstattet' ? m.factRefunded : m.factPaid,
            value: paidAmount,
          },
        ]
      : []),
  ];

  const confirmCancel = () => {
    cancel.mutate(paidBooking?.id ?? voucher.id, {
      onSuccess: () => {
        haptics.success();
        cancelSheet.current?.dismiss();
        // Oben steht jetzt, dass storniert ist.
        scroll.current?.scrollTo({ y: Platform.OS === 'ios' ? -insets.top - HEADER_BAR : 0 });
      },
      onError: () => {
        haptics.error();
      },
    });
  };

  return (
    <ScrollView
      ref={scroll}
      style={[styles.screen, { backgroundColor: page }]}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          {...pull}
          tintColor={colors.accent.strong}
          colors={[colors.accent.strong]}
        />
      }
    >
      <Stack.Screen
        options={{ title: t.common.screens.code, headerStyle: { backgroundColor: page } }}
      />

      <View style={active && { paddingTop: figureHeight('lugt', PEEK_WIDTH) + space[1] }}>
        {active ? (
          <Figure name="lugt" width={PEEK_WIDTH} plane={false} style={styles.peek} />
        ) : null}

        <View style={[styles.ticket, !active && styles.ticketPast]}>
          {active ? (
            <View style={styles.top}>
              <View accessible accessibilityRole="image" accessibilityLabel={m.qrAria}>
                <QRCode
                  value={voucherQrValue(voucher.token, env.webUrl)}
                  size={QR_SIZE}
                  color={colors.text.primary}
                  backgroundColor={colors.surface.default}
                  ecl="M"
                />
              </View>
              <Text
                selectable
                style={styles.shortCode}
                accessibilityLabel={m.shortCodeAria(voucher.short_code.split('').join(' '))}
              >
                {voucher.short_code}
              </Text>
              <Text variant="subhead" color="secondary" align="center" style={styles.hint}>
                {m.showOnSite}
              </Text>
            </View>
          ) : (
            <View style={styles.pastTop}>
              <Text variant="headline">
                {pastSummary(voucher, undefined, locale) || status.label}
              </Text>
            </View>
          )}

          {staleSince !== null ? (
            <View style={styles.stale}>
              <StaleCodesNotice
                error={error}
                since={staleSince}
                hint={active ? m.staleHint : undefined}
              />
            </View>
          ) : null}

          <Perforation color={page} />

          <View style={styles.stub}>
            <Text variant="title3" accessibilityRole="header">
              {voucher.offer_title}
            </Text>
            <FactList facts={facts} />
            <View style={styles.actions}>
              <Button
                label={m.route}
                icon={Navigation}
                variant="secondary"
                style={[styles.action, !active && styles.actionPast]}
                onPress={() =>
                  void openInMaps({
                    label: place,
                    address: voucher.address,
                    lat: voucher.lat,
                    lng: voucher.lng,
                  })
                }
              />
              <Button
                label={m.toOffer}
                icon={Ticket}
                variant="secondary"
                style={[styles.action, !active && styles.actionPast]}
                onPress={() =>
                  router.push({ pathname: '/angebot/[id]', params: { id: voucher.offer_id } })
                }
              />
            </View>
          </View>
        </View>

        {active ? (
          <Figure name="griff" width={PEEK_WIDTH} ghost={false} style={styles.hands} />
        ) : null}
      </View>

      {voucher.status === 'eingeloest' ? (
        <View style={styles.review}>
          <Figure name="jubel" width={REVIEW_FIGURE} plane={false} style={styles.reviewFigure} />
          <View style={styles.reviewText}>
            {myReview ? (
              <>
                <Stars value={myReview.rating} size={22} />
                <Text variant="body">{m.thanks(place)}</Text>
              </>
            ) : (
              <>
                <Text variant="title2">{m.howWasIt}</Text>
                <Text variant="body">{m.helpOthers(place)}</Text>
              </>
            )}
          </View>
          {myReview ? null : (
            <Button
              label={m.rateNow}
              icon={Star}
              style={styles.reviewButton}
              onPress={() => reviewSheet.current?.present()}
            />
          )}
        </View>
      ) : null}

      {active ? (
        <View style={styles.cancelBlock}>
          {hint ? (
            <Text variant="subhead" align="center">
              {hint}
            </Text>
          ) : null}
          {voucher.can_cancel ? (
            <Button
              label={m.cancelCode}
              variant="ghost"
              onPress={() => {
                cancelCode.reset();
                cancelPaid.reset();
                cancelSheet.current?.present();
              }}
            />
          ) : null}
        </View>
      ) : null}

      {voucher.status === 'eingeloest' && !myReview ? (
        <ReviewSheet sheetRef={reviewSheet} voucherId={voucher.id} locationName={place} />
      ) : null}

      <Sheet ref={cancelSheet} title={m.cancelTitle}>
        <Text variant="body" color="secondary">
          {m.cancelText(seatsText(voucher.seats, locale), voucher.offer_title, voucher.seats === 1)}
          {paidAmount ? ` ${m.refundText(paidAmount)}` : ''}
        </Text>
        {cancel.error ? (
          <Text
            variant="callout"
            accessibilityLiveRegion="polite"
            style={{ color: colors.status.error.text }}
          >
            {errorMessage(cancel.error)}
          </Text>
        ) : null}
        <Button
          label={m.confirmCancel}
          variant="danger"
          size="lg"
          fullWidth
          loading={cancel.isPending}
          onPress={confirmCancel}
        />
        <Button
          label={m.keep}
          variant="secondary"
          fullWidth
          disabled={cancel.isPending}
          onPress={() => cancelSheet.current?.dismiss()}
        />
      </Sheet>
    </ScrollView>
  );
}

const REVIEW_FIGURE = 176;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.default },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: space[3],
    paddingBottom: space[12],
    gap: space[6],
  },
  peek: { position: 'absolute', top: space[1], left: space[5] },
  // Die Finger liegen genau auf der Ticketkante.
  hands: { position: 'absolute', top: figureHeight('lugt', PEEK_WIDTH) + space[1], left: space[5] },
  ticket: {
    borderRadius: radii['2xl'],
    borderTopRightRadius: arc.md,
    backgroundColor: colors.surface.default,
    overflow: 'hidden',
  },
  ticketPast: { backgroundColor: colors.background.muted },
  top: { alignItems: 'center', gap: space[3], paddingTop: space[10], paddingBottom: space[3] },
  shortCode: { ...textStyle('voucherCode'), fontSize: 34, lineHeight: 40, paddingTop: space[2] },
  hint: { maxWidth: 260 },
  stale: { paddingHorizontal: space[5], paddingVertical: space[2] },
  pastTop: { padding: space[5], paddingRight: arc.md, paddingBottom: space[3] },
  stub: { gap: space[2], padding: space[5], paddingTop: space[3] },
  actions: { flexDirection: 'row', gap: space[2], paddingTop: space[2] },
  action: { flex: 1, paddingHorizontal: space[3] },
  actionPast: { backgroundColor: colors.background.default },

  review: {
    ...arcCorners('md', radii['2xl']),
    minHeight: 172,
    padding: space[5],
    gap: space[4],
    backgroundColor: blocks.sky.bg,
  },
  reviewText: { gap: space[1], paddingRight: REVIEW_FIGURE * 0.74 },
  reviewFigure: { position: 'absolute', right: -space[2], top: -space[6] },
  reviewButton: { alignSelf: 'flex-start' },
  cancelBlock: { alignItems: 'center', gap: space[1] },
});
