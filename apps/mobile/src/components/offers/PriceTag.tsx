import { formatDiscount, formatPrice } from '@repo/shared';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui';
import type { Offer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { colors, displayFont, fonts, radii, soft, space } from '@/theme';

type Size = 'sm' | 'md' | 'lg';

export interface PriceTagProps {
  offer: Pick<Offer, 'deal_price_cents' | 'original_price_cents' | 'discount_percent'>;
  size?: Size;
  style?: StyleProp<ViewStyle>;
}

const SIZES: Record<
  Size,
  { height: number; padding: number; price: number; small: number; percent: number; radius: number }
> = {
  sm: { height: 28, padding: space[2], price: 15, small: 11, percent: 12, radius: radii.sm },
  md: { height: 38, padding: space[3], price: 20, small: 13, percent: 14, radius: radii.md },
  lg: { height: 50, padding: space[4], price: 27, small: 15, percent: 17, radius: radii.lg },
};

/** Schrift im Schild wächst nur wenig mit, sonst sprengt sie das Foto. */
const MAX_SCALE = 1.2;

/**
 * Das Preisschild, überall gleich: links auf Gold der Deal-Preis mit dem alten Preis, rechts auf
 * Tinte der Rabatt. Liegt auf dem Foto über der unteren Kante oder steht in Listen im Text.
 * Vorgelesen wird es nicht, das übernimmt die Karte (`OfferPressable`).
 */
export function PriceTag({ offer, size = 'md', style }: PriceTagProps) {
  const { locale } = useT();
  const { height, padding, price, small, percent, radius } = SIZES[size];
  const options = { omitZeroCents: true, locale } as const;

  return (
    <View style={[styles.tag, { height, borderRadius: radius }, style]} accessible={false}>
      <View style={[styles.price, { paddingHorizontal: padding }]}>
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          style={[styles.deal, { fontSize: price, lineHeight: price * 1.2 }]}
        >
          {formatPrice(offer.deal_price_cents, options)}
        </Text>
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          style={[styles.original, { fontSize: small, lineHeight: small * 1.3 }]}
        >
          {formatPrice(offer.original_price_cents, options)}
        </Text>
      </View>
      <View style={[styles.discount, { paddingHorizontal: padding * 0.8 }]}>
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          style={[styles.percent, { fontSize: percent, lineHeight: percent * 1.3 }]}
        >
          {formatDiscount(offer.discount_percent, locale)}
        </Text>
      </View>
    </View>
  );
}

export interface PlaceTagProps {
  /** Freie Angebote an diesem Ort. */
  count: number;
  /** Günstigster Preis in Cent, `null` ohne freie Angebote. */
  fromCents: number | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * Dasselbe Schild für einen Ort: auf Gold der günstigste Preis, auf Tinte die Zahl der Angebote.
 * Ist gerade nichts frei, bleibt es ruhig in Sand.
 */
export function PlaceTag({ count, fromCents, style }: PlaceTagProps) {
  const { t, locale } = useT();
  const f = t.parts.favorites;
  const { height, padding, price, percent, radius } = SIZES.md;
  const shape = { height, borderRadius: radius };

  if (count === 0 || fromCents === null) {
    return (
      <View style={[styles.tag, styles.quiet, shape, { paddingHorizontal: padding }, style]}>
        <Text variant="subhead" maxFontSizeMultiplier={MAX_SCALE} style={styles.quietText}>
          {f.noOffers}
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.tag, shape, style]} accessible={false}>
      <View style={[styles.price, { paddingHorizontal: padding }]}>
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          style={[styles.deal, { fontSize: price, lineHeight: price * 1.2 }]}
        >
          {f.from(formatPrice(fromCents, { omitZeroCents: true, locale }))}
        </Text>
      </View>
      <View style={[styles.discount, { paddingHorizontal: padding * 0.8 }]}>
        <Text
          maxFontSizeMultiplier={MAX_SCALE}
          style={[styles.percent, { fontSize: percent, lineHeight: percent * 1.3 }]}
        >
          {f.offers(count)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.accent.solid,
  },
  quiet: { alignItems: 'center', backgroundColor: soft.tintStrong },
  quietText: { fontFamily: fonts.semibold },
  price: { flexDirection: 'row', alignItems: 'center', gap: space[1.5] },
  deal: {
    fontFamily: displayFont(800),
    letterSpacing: -0.4,
    color: colors.accent.onSolid,
    fontVariant: ['tabular-nums'],
  },
  original: {
    fontFamily: fonts.medium,
    color: colors.accent.onSolid,
    opacity: 0.72,
    textDecorationLine: 'line-through',
  },
  discount: { justifyContent: 'center', backgroundColor: colors.background.inverse },
  percent: {
    fontFamily: displayFont(700),
    color: colors.text.inverse,
    fontVariant: ['tabular-nums'],
  },
});
