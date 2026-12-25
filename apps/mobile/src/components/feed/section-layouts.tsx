/**
 * Die Reihen in „Entdecken“ sehen nicht alle gleich aus: Rangliste, Prozent-Kacheln, kleine
 * Quadrate, Zeilen und die Crew-Bühne wechseln sich mit den großen Karten ab. So hat der Feed einen
 * Rhythmus, und jede Reihe zeigt zuerst, worum es in ihr geht.
 */
import { formatDiscount, formatPrice } from '@repo/shared';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Figure } from '@/components/figures';
import { COMPACT_CARD_WIDTH, OfferCard } from '@/components/offers/OfferCard';
import { OfferListRow } from '@/components/offers/OfferListRow';
import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { OfferPressable } from '@/components/offers/OfferPressable';
import { PriceTag } from '@/components/offers/PriceTag';
import { Appear, Text } from '@/components/ui';
import { offerWhenText } from '@/features/offers/feed-logic';
import type { FeedOffer } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { arcCorners, blocks, colors, displayFont, layout, radii, space, type Block } from '@/theme';

interface RowProps {
  offers: readonly FeedOffer[];
}

function Row({ children, snap }: { children: React.ReactNode; snap: number }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
      decelerationRate="fast"
      snapToInterval={snap + space[4]}
      snapToAlignment="start"
    >
      {children}
    </ScrollView>
  );
}

/** Große Karten zum Wischen, die Grundform. */
export function CardRow({ offers }: RowProps) {
  return (
    <Row snap={COMPACT_CARD_WIDTH}>
      {offers.map((offer, index) => (
        <Appear key={offer.id} index={index}>
          <OfferCard offer={offer} variant="compact" />
        </Appear>
      ))}
    </Row>
  );
}

const RANK_PHOTO = 140;
const RANK_INDENT = 46;

/** Rangliste: riesige Zahl, halb hinter dem Foto. */
export function RankedRow({ offers }: RowProps) {
  return (
    <Row snap={RANK_PHOTO + RANK_INDENT}>
      {offers.map((offer, index) => (
        <OfferPressable
          key={offer.id}
          offer={offer}
          prefix={String(index + 1)}
          style={styles.ranked}
        >
          <Text style={styles.rank} maxFontSizeMultiplier={1} numberOfLines={1}>
            {index + 1}
          </Text>
          <View style={styles.rankedBody}>
            <View>
              <OfferPhoto offer={offer} arc="md" figureWidth={130} style={styles.rankedPhoto} />
              <PriceTag offer={offer} size="sm" style={styles.rankedTag} />
            </View>
            <Text variant="bodyStrong" numberOfLines={2} style={styles.rankedTitle}>
              {offer.title}
            </Text>
          </View>
        </OfferPressable>
      ))}
    </Row>
  );
}

const PERCENT_WIDTH = 172;
const PERCENT_BLOCKS: readonly Block[] = ['coral', 'gold', 'sky'];

/** Mega-Rabatte: Die Prozentzahl ist das Bild, das Foto liegt darunter im selben Bogen. */
export function PercentRow({ offers }: RowProps) {
  const { locale } = useT();
  return (
    <Row snap={PERCENT_WIDTH}>
      {offers.map((offer, index) => {
        const block = blocks[PERCENT_BLOCKS[index % PERCENT_BLOCKS.length] ?? 'gold'];
        return (
          <OfferPressable key={offer.id} offer={offer} style={styles.percent}>
            <View style={[styles.percentBlock, { backgroundColor: block.bg }]}>
              <Text
                maxFontSizeMultiplier={1.1}
                numberOfLines={1}
                style={[styles.percentNumber, { color: block.on }]}
              >
                {formatDiscount(offer.discount_percent, locale)}
              </Text>
              <OfferPhoto
                offer={offer}
                arc="md"
                corner={radii.lg}
                figureWidth={118}
                style={styles.percentPhoto}
              />
            </View>
            <PriceLine offer={offer} />
            <Text variant="bodyStrong" numberOfLines={2}>
              {offer.title}
            </Text>
          </OfferPressable>
        );
      })}
    </Row>
  );
}

/**
 * Preis im Text, wenn das Schild zu viel wäre. Er steht direkt unter dem Bild: So liegen alle Preise
 * einer Reihe auf einer Linie, und lange Titel dürfen darunter umbrechen.
 */
function PriceLine({ offer }: { offer: FeedOffer }) {
  const { locale } = useT();
  const options = { omitZeroCents: true, locale } as const;
  return (
    <View style={styles.priceLine}>
      <Text variant="headline">{formatPrice(offer.deal_price_cents, options)}</Text>
      <Text variant="footnote" color="tertiary" style={styles.strike}>
        {formatPrice(offer.original_price_cents, options)}
      </Text>
    </View>
  );
}

const MINI_WIDTH = 152;

/** Neues: kleine Quadrate, schnell zu überfliegen. */
export function MiniRow({ offers }: RowProps) {
  const { locale } = useT();
  return (
    <Row snap={MINI_WIDTH}>
      {offers.map((offer) => (
        <OfferPressable key={offer.id} offer={offer} style={styles.mini}>
          <OfferPhoto
            offer={offer}
            arc="md"
            corner={radii.lg}
            figureWidth={130}
            style={styles.miniPhoto}
          />
          <PriceLine offer={offer} />
          <Text variant="bodyStrong" numberOfLines={2}>
            {offer.title}
          </Text>
          <Text variant="footnote" color="secondary" numberOfLines={1} style={styles.miniWhen}>
            {offerWhenText(offer, undefined, locale)}
          </Text>
        </OfferPressable>
      ))}
    </Row>
  );
}

/** Schnäppchen: Zeilen untereinander, ohne Wischen vergleichbar. */
export function ListRows({ offers }: RowProps) {
  return (
    <View style={styles.list}>
      {offers.slice(0, 4).map((offer) => (
        <OfferListRow key={offer.id} offer={offer} />
      ))}
    </View>
  );
}

/** „Bring deine Crew“: Titel und drei Freunde auf einer blauen Fläche, darunter die Karten. */
export function CrewStage({ title }: { title: string }) {
  const { width } = useWindowDimensions();
  const figureWidth = Math.min(236, width * 0.57);
  return (
    <View style={styles.crew}>
      <View style={styles.crewPlane} />
      <Text
        variant="title1"
        accessibilityRole="header"
        maxFontSizeMultiplier={1.2}
        style={[styles.crewTitle, { width: width * 0.36 }]}
      >
        {title}
      </Text>
      <Figure name="crew" width={figureWidth} plane={false} style={styles.crewFigure} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { overflow: 'visible' },
  row: { flexDirection: 'row', paddingHorizontal: layout.screenPaddingX, gap: space[4] },

  ranked: { width: RANK_PHOTO + RANK_INDENT, alignItems: 'flex-end' },
  // Steht auf der Unterkante des Fotos, das Foto verdeckt den rechten Teil.
  rank: {
    position: 'absolute',
    left: -space[1],
    top: 52,
    fontFamily: displayFont(800),
    fontSize: 136,
    lineHeight: 146,
    letterSpacing: -10,
    color: colors.accent.solid,
  },
  rankedBody: { width: RANK_PHOTO },
  rankedPhoto: { width: RANK_PHOTO, height: 180 },
  rankedTag: { position: 'absolute', left: space[2], bottom: -space[2] },
  rankedTitle: { marginTop: space[4] },

  percent: { width: PERCENT_WIDTH },
  percentBlock: {
    height: 212,
    justifyContent: 'space-between',
    ...arcCorners('md'),
  },
  percentNumber: {
    paddingTop: space[4],
    paddingLeft: space[4],
    fontFamily: displayFont(800),
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.6,
    fontVariant: ['tabular-nums'],
  },
  percentPhoto: {
    height: 132,
    marginRight: space[3],
    borderBottomLeftRadius: radii.xl,
    borderTopLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space[1.5],
    marginTop: space[2],
  },
  strike: { textDecorationLine: 'line-through' },

  mini: { width: MINI_WIDTH },
  miniPhoto: { width: MINI_WIDTH, height: MINI_WIDTH },
  miniWhen: { marginTop: space[0.5] },

  list: { paddingHorizontal: layout.screenPaddingX, gap: space[4] },

  crew: { height: 196, justifyContent: 'flex-end' },
  crewPlane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 158,
    backgroundColor: blocks.sky.bg,
    borderTopRightRadius: 160,
  },
  crewTitle: { position: 'absolute', left: layout.screenPaddingX, bottom: space[5] },
  crewFigure: { position: 'absolute', right: space[4], bottom: 0 },
});
