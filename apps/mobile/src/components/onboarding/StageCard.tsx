import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { LogoMark } from '@/components/brand/LogoMark';
import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { PriceTag } from '@/components/offers/PriceTag';
import { PressableScale, Text } from '@/components/ui';
import { offerWhenText } from '@/features/offers/feed-logic';
import type { FeedOffer } from '@/features/offers/types';
import {
  cameraAt,
  clamp01,
  leadCardPose,
  orbitCardPose,
  project,
  type StageGeometry,
} from '@/features/onboarding/stage-math';
import { useT } from '@/lib/i18n/context';
import {
  arcCorners,
  blocks,
  colors,
  figureGhost,
  radii,
  space,
  textStyle,
  type Block,
} from '@/theme';

import type { CameraValues } from './PhotoPin';

/** Die Karten sind eine Illustration: Schrift wächst mit, aber nicht unbegrenzt. */
const CARD_FONT_SCALE = 1.2;
/** So weit hängt das Preisschild über die untere Fotokante. */
const TAG_OVERHANG = space[3];
/** Farben der Karten im Kreis. Das gewählte Angebot (Karte 0) ist weiß. */
const ORBIT_BLOCKS: readonly Block[] = ['coral', 'sky', 'cream', 'blue'];

export interface StageValues extends CameraValues {
  rotation: SharedValue<number>;
  /** Vorschau springt aus dem Pin (0 → 1). */
  pop: SharedValue<number>;
  /** Auftritt des großen Angebots: Das Preisschild klappt auf (0 → 1). */
  heroIntro: SharedValue<number>;
  /** Tippzyklus der Hand, damit der Rand der Vorschau synchron aufklappt. */
  coachTap: SharedValue<number>;
}

interface StageCardProps {
  offer: FeedOffer;
  /** 0 = das gewählte Angebot, das durch alle Schritte wandert. */
  index: number;
  count: number;
  geometry: StageGeometry;
  values: StageValues;
  imageHeight: number;
  onMeasure?: (height: number) => void;
  /** Nur Karte 0 im Schritt 1: Tipp auf die Vorschau öffnet das Angebot. */
  onOpen?: () => void;
}

/**
 * Angebotskarte auf der Onboarding-Bühne. Karte 0 ist erst die Vorschau am Pin, dann das
 * große Angebot und schließlich die vordere Karte im 3D-Kreis. Die anderen Karten liegen
 * bis dahin versteckt dahinter und fächern sich dann in den Kreis auf.
 *
 * Die Vorschau hängt am Fokus der Kamera, nicht direkt am Pin: Beim Wechsel des Pins gleitet
 * sie hinüber, statt zu springen.
 */
export function StageCard({
  offer,
  index,
  count,
  geometry: g,
  values,
  imageHeight,
  onMeasure,
  onOpen,
}: StageCardProps) {
  const { t, locale } = useT();
  const [tagWidth, setTagWidth] = useState(0);
  const lead = index === 0;
  const inviting = lead && Boolean(onOpen);
  const block = ORBIT_BLOCKS[(index - 1) % ORBIT_BLOCKS.length] ?? 'cream';
  const paint = lead
    ? { bg: colors.surface.raised, on: colors.text.primary }
    : { bg: blocks[block].bg, on: blocks[block].on };

  const pose = useDerivedValue(() => {
    const progress = values.progress.get();
    const rotation = values.rotation.get();
    if (!lead) return orbitCardPose(index, count, progress, rotation, g);
    const focusX = values.focusU.get() * g.width;
    const focusY = values.focusV.get() * g.height;
    const pin = project(focusX, focusY, cameraAt(progress, focusX, focusY, g));
    return leadCardPose(progress, values.pop.get(), pin.x, pin.y, rotation, count, g);
  });

  const placeStyle = useAnimatedStyle(() => {
    const p = pose.get();
    return {
      opacity: p.opacity,
      zIndex: Math.round(p.depth * 100) + 10,
      transform: [
        { translateX: p.x - g.cardWidth / 2 },
        { translateY: p.y - g.cardHeight / 2 },
        { scale: p.scale },
        { rotateZ: `${p.rotateZ}deg` },
      ],
    };
  });
  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1100 }, { rotateY: `${pose.get().rotateY}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1100 }, { rotateY: `${pose.get().rotateY + 180}deg` }],
  }));
  // Hintere Karten treten in die Farbe der Bühne zurück, das gibt dem Kreis Tiefe.
  const fogStyle = useAnimatedStyle(() => ({
    opacity: (1 - pose.get().depth) * 0.45 * clamp01(values.progress.get() - 1),
  }));
  // Versetzter Schatten wie bei den Figuren, solange die Karte flach liegt.
  const ghostStyle = useAnimatedStyle(() => ({
    opacity: figureGhost.opacity * (1 - clamp01((values.progress.get() - 1) * 3)),
  }));
  // Auftritt des großen Angebots: Das Preisschild klappt von links auf.
  const tagStyle = useAnimatedStyle(() => {
    const intro = lead ? values.heroIntro.get() : 1;
    return {
      transform: [
        { translateX: (-tagWidth * (1 - intro)) / 2 },
        { scaleX: interpolate(intro, [0, 1], [0.02, 1]) },
        { scaleY: interpolate(intro, [0, 0.4, 1], [0.6, 1, 1], Extrapolation.CLAMP) },
      ],
      opacity: interpolate(intro, [0, 0.12], [0, 1], Extrapolation.CLAMP),
    };
  });
  const haloStyle = useAnimatedStyle(() => {
    const amount = interpolate(values.coachTap.get(), [2, 3], [0, 1], Extrapolation.CLAMP);
    const atPreview = clamp01(1 - values.progress.get()) * clamp01(values.pop.get());
    return {
      opacity: inviting ? atPreview * (1 - amount) : 0,
      transform: [{ scale: 1 + amount * 0.2 }],
    };
  });

  return (
    <Animated.View
      pointerEvents={onOpen ? 'box-none' : 'none'}
      style={[styles.place, { width: g.cardWidth }, placeStyle]}
    >
      <PressableScale
        disabled={!onOpen}
        accessible={Boolean(onOpen)}
        accessibilityRole="button"
        accessibilityLabel={t.parts.onboarding.pinLabel(offer.company_name, offer.title)}
        accessibilityHint={t.parts.card.openHint}
        pressedScale={0.98}
        onPress={onOpen}
      >
        {lead ? (
          <>
            <Animated.View pointerEvents="none" style={[styles.ghost, ghostStyle]} />
            <Animated.View pointerEvents="none" style={[styles.halo, haloStyle]} />
          </>
        ) : null}
        <Animated.View style={[styles.face, frontStyle]}>
          <View
            style={[styles.card, { backgroundColor: paint.bg }]}
            onLayout={lead ? (event) => onMeasure?.(event.nativeEvent.layout.height) : undefined}
          >
            <OfferPhoto
              offer={offer}
              arc="lg"
              corner={0}
              figureWidth={imageHeight * 0.92}
              priority={lead ? 'high' : 'normal'}
              style={{ height: imageHeight }}
            />
            <View style={styles.info}>
              <Text
                numberOfLines={2}
                style={[styles.title, { color: paint.on }]}
                maxFontSizeMultiplier={CARD_FONT_SCALE}
              >
                {offer.title}
              </Text>
              <Text
                variant="subhead"
                numberOfLines={1}
                style={{ color: paint.on }}
                maxFontSizeMultiplier={CARD_FONT_SCALE}
              >
                {offerWhenText(offer, undefined, locale)}
              </Text>
              <Text
                variant="subhead"
                numberOfLines={1}
                style={{ color: paint.on }}
                maxFontSizeMultiplier={CARD_FONT_SCALE}
              >
                {offer.company_name}
              </Text>
            </View>
            <Animated.View style={[styles.fog, fogStyle]} />
          </View>
          <Animated.View
            onLayout={(event) => setTagWidth(event.nativeEvent.layout.width)}
            style={[styles.tag, { top: imageHeight - TAG_HEIGHT + TAG_OVERHANG }, tagStyle]}
          >
            <PriceTag offer={offer} />
          </Animated.View>
        </Animated.View>

        <Animated.View style={[styles.back, { backgroundColor: paint.bg }, backStyle]}>
          <LogoMark size={64} color={paint.on} />
          <Animated.View style={[styles.fog, fogStyle]} />
        </Animated.View>
      </PressableScale>
    </Animated.View>
  );
}

/** Höhe von `PriceTag` in der mittleren Größe. */
const TAG_HEIGHT = 38;
const shape = arcCorners('lg', radii['2xl']);
const title = textStyle('title3');

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, top: 0 },
  face: { backfaceVisibility: 'hidden' },
  card: { ...shape, overflow: 'hidden' },
  ghost: {
    ...StyleSheet.absoluteFill,
    ...shape,
    left: space[5],
    right: -space[5],
    top: -space[3],
    bottom: space[3],
    backgroundColor: figureGhost.color,
  },
  halo: {
    position: 'absolute',
    left: -space[3],
    right: -space[3],
    top: -space[3],
    bottom: -space[3],
    ...arcCorners('lg', radii['2xl'] + space[3]),
    borderWidth: space[1.5],
    borderColor: colors.surface.raised,
  },
  // Immer Platz für zwei Titelzeilen, damit alle Karten gleich hoch sind. Kurze Titel stehen mittig.
  info: {
    justifyContent: 'center',
    minHeight: (title.lineHeight ?? 0) * 2 + space[20] + space[1],
    paddingTop: TAG_OVERHANG + space[3],
    paddingHorizontal: space[5],
    paddingBottom: space[4],
    gap: space[0.5],
  },
  title,
  tag: { position: 'absolute', left: space[5] },
  fog: { ...StyleSheet.absoluteFill, ...shape, backgroundColor: colors.accent.solid },
  back: {
    ...StyleSheet.absoluteFill,
    ...arcCorners('lg', radii['2xl']),
    // Von hinten gesehen liegt der Bogen auf der anderen Seite.
    borderTopLeftRadius: shape.borderTopRightRadius,
    borderTopRightRadius: radii['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
  },
});
