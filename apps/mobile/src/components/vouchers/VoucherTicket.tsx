import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { OfferImage } from '@/components/offers/OfferImage';
import { PressableScale, Text } from '@/components/ui';
import {
  pastSummary,
  seatsText,
  voucherStatusInfo,
  voucherWhenText,
  type Voucher,
} from '@/features/vouchers/voucher-logic';
import { useT } from '@/lib/i18n/context';
import {
  arc,
  arcCorners,
  blocks,
  colors,
  layout,
  radii,
  space,
  textStyle,
  type Block,
} from '@/theme';

import { Perforation } from './Perforation';

export interface VoucherTicketProps {
  voucher: Voucher;
  /** Farbe des Tickets, damit man mehrere auseinanderhält. */
  block?: Block;
  /** Das nächste Erlebnis: groß, mit Foto. */
  featured?: boolean;
}

function useOpenVoucher(voucher: Voucher) {
  const router = useRouter();
  return () => router.push({ pathname: '/code/[id]', params: { id: voucher.id } });
}

/**
 * Aktive Buchung als Eintrittskarte mit Abrisskante. Groß mit Foto für das nächste Erlebnis,
 * sonst flach mit dem Code hochkant auf dem Abriss.
 */
export function VoucherTicket({ voucher, block = 'gold', featured = false }: VoucherTicketProps) {
  const { t, locale } = useT();
  const open = useOpenVoucher(voucher);
  const { bg, on } = blocks[block];
  const when = voucherWhenText(voucher, undefined, locale);
  const place = `${seatsText(voucher.seats, locale)} · ${voucher.company_name}`;
  const label = `${voucher.offer_title}, ${when}, ${place}`;
  const ink = { color: on };

  if (!featured) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t.screens.codes.openHint}
        onPress={open}
        pressedScale={0.98}
        style={[styles.flat, { backgroundColor: bg }]}
      >
        <View style={styles.flatMain}>
          <Text variant="subhead" style={ink} numberOfLines={1}>
            {when}
          </Text>
          <Text variant="title3" style={ink} numberOfLines={2}>
            {voucher.offer_title}
          </Text>
          <Text variant="subhead" style={ink} numberOfLines={1}>
            {place}
          </Text>
        </View>
        <Perforation vertical color={colors.background.default} />
        <View style={styles.flatStub}>
          <Text
            maxFontSizeMultiplier={1}
            numberOfLines={1}
            align="center"
            style={[styles.flatCode, ink]}
          >
            {voucher.short_code}
          </Text>
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t.screens.codes.openHint}
      onPress={open}
      pressedScale={0.98}
      style={[styles.ticket, { backgroundColor: bg }]}
    >
      {voucher.cover_image_path ? (
        <OfferImage path={voucher.cover_image_path} priority="high" style={styles.photo} />
      ) : null}
      <View style={styles.main}>
        <Text variant="bodyStrong" style={ink}>
          {when}
        </Text>
        <Text variant="title2" style={ink} numberOfLines={3}>
          {voucher.offer_title}
        </Text>
        <Text variant="body" style={ink}>
          {place}
        </Text>
      </View>
      <Perforation color={colors.background.default} />
      <View style={styles.stub}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.code, ink]}>
          {voucher.short_code}
        </Text>
        <View style={styles.open}>
          <Text variant="bodyStrong" maxFontSizeMultiplier={1.1} style={styles.openLabel}>
            {t.screens.codes.show}
          </Text>
          <ArrowRight size={18} strokeWidth={2.5} color={colors.text.inverse} />
        </View>
      </View>
    </PressableScale>
  );
}

/** Vergangene Buchung als ruhige Zeile: Foto, Titel und was daraus wurde. */
export function PastVoucherRow({ voucher }: { voucher: Voucher }) {
  const { locale } = useT();
  const open = useOpenVoucher(voucher);
  const summary =
    pastSummary(voucher, undefined, locale) || voucherStatusInfo(voucher, locale).label;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${voucher.offer_title}, ${summary}`}
      onPress={open}
      pressedScale={0.99}
      style={styles.past}
    >
      <OfferImage
        path={voucher.cover_image_path}
        style={[styles.pastPhoto, arcCorners('xs', radii.md)]}
      />
      <View style={styles.pastText}>
        <Text variant="headline" numberOfLines={2}>
          {voucher.offer_title}
        </Text>
        <Text variant="subhead" color="tertiary" numberOfLines={2}>
          {summary}
        </Text>
      </View>
    </PressableScale>
  );
}

const STUB_WIDTH = 60;
/** Länge des hochkant gestellten Codes. */
const CODE_LENGTH = 132;
const CODE_LINE = 26;

const styles = StyleSheet.create({
  ticket: {
    borderRadius: radii['2xl'],
    borderTopRightRadius: arc.lg,
    overflow: 'hidden',
  },
  photo: { width: '100%', aspectRatio: 16 / 10 },
  main: { padding: space[5], paddingBottom: space[3], gap: space[1] },
  stub: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
    paddingHorizontal: space[5],
    paddingTop: space[2],
    paddingBottom: space[5],
  },
  code: { ...textStyle('voucherCode'), letterSpacing: 1 },
  open: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderRadius: radii.full,
    backgroundColor: colors.background.inverse,
  },
  openLabel: { color: colors.text.inverse },

  flat: {
    minHeight: CODE_LENGTH + space[4],
    flexDirection: 'row',
    borderRadius: radii['2xl'],
    overflow: 'hidden',
  },
  flatMain: { flex: 1, justifyContent: 'center', gap: space[1], padding: space[5] },
  flatStub: { width: STUB_WIDTH, justifyContent: 'center' },
  // Hochkant: Der Text behält seine Breite im Layout, deshalb liegt er frei über dem Abriss.
  flatCode: {
    ...textStyle('title3'),
    position: 'absolute',
    left: (STUB_WIDTH - CODE_LENGTH) / 2 - space[1],
    width: CODE_LENGTH,
    lineHeight: CODE_LINE,
    letterSpacing: 1,
    transform: [{ rotate: '-90deg' }],
  },

  past: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  pastPhoto: { width: 72, height: 72, opacity: 0.75 },
  pastText: { flex: 1, gap: space[0.5] },
});
