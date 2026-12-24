import { useEffect, useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Figure, naturalWidth } from '@/components/figures';
import type { FeedOffer } from '@/features/offers/types';
import {
  frontIndex,
  layoutPins,
  snapRotation,
  stepAngle,
} from '@/features/onboarding/onboarding-logic';
import {
  bubbleCenter,
  cameraAt,
  clamp01,
  lerp,
  mapTransform,
  PIN_HEIGHT,
  PIN_SIZE,
  stageGeometry,
} from '@/features/onboarding/stage-math';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arc, colors, space } from '@/theme';

import { Carrier, Turntable } from './Carrier';
import { CityMapArt } from './CityMapArt';
import { CoachHand, PhotoPin, type CameraValues } from './PhotoPin';
import { StageCard, type StageValues } from './StageCard';

const MAX_CARD_WIDTH = 300;
/** Grobe Höhe unter dem Foto, bis die echte Karte gemessen ist. */
const CARD_INFO_ESTIMATE = 138;
/** Ein Wisch über die ganze Bühne dreht den Kreis um so viele Grad. */
const SWIPE_DEGREES = 210;
const SNAP_SPRING = { damping: 22, stiffness: 95, mass: 1 } as const;
/** So lange wird aus dem Willkommen der Stadtplan. Erst dann fallen die Pins, dann kommt die Hand. */
const PINS_DELAY = 620;
const HAND_DELAY = { first: 1900, next: 900 } as const;

interface OnboardingStageProps {
  step: number;
  /** Willkommen ist vorbei, der Stadtplan ist zu sehen. */
  started: boolean;
  /** 0 = Willkommen (Fläche füllt den Bildschirm), 1 = der Stadtplan steht. */
  start: SharedValue<number>;
  /** So weit reicht die goldene Fläche nach oben über die Bühne hinaus (Kopf, Statusleiste). */
  bleedTop: number;
  screenHeight: number;
  pins: readonly FeedOffer[];
  /** Es gibt wirklich nichts zu zeigen, nicht nur „lädt noch“. */
  nothingFound: boolean;
  /** Karten im Kreis, das gewählte Angebot zuerst. */
  wheel: readonly FeedOffer[];
  selectedId: string | null;
  reduceMotion: boolean;
  /** false, während das Onboarding sich schließt: dann reagiert nichts mehr auf Tippen. */
  interactive: boolean;
  progress: SharedValue<number>;
  rotation: SharedValue<number>;
  heroIntro: SharedValue<number>;
  onSelect: (offer: FeedOffer) => void;
  /** Tipp auf die Vorschau im Schritt 1: weiter zum großen Angebot. */
  onOpen: () => void;
}

/**
 * Bühne des Onboardings. Eine durchgehende Szene statt drei Bildern: Aus der goldenen Fläche
 * wird der Stadtplan, die Kamera fliegt zum gewählten Ort, das Angebot wächst aus dem Pin und
 * wird schließlich zur vorderen Karte im Kreis um den Kiepenkerl.
 */
export function OnboardingStage(props: OnboardingStageProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  return (
    <View
      style={styles.stage}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) setSize({ width, height });
      }}
    >
      {size ? (
        <Scene {...props} width={size.width} height={size.height} />
      ) : (
        // Vor dem Messen schon gold, sonst blitzt beim Öffnen kurz Weiß auf.
        <View style={[styles.plane, { top: -props.bleedTop, height: props.screenHeight }]} />
      )}
    </View>
  );
}

function Scene({
  step,
  started,
  start,
  bleedTop,
  screenHeight,
  pins,
  nothingFound,
  wheel,
  selectedId,
  reduceMotion,
  interactive,
  progress,
  rotation,
  heroIntro,
  onSelect,
  onOpen,
  width,
  height,
}: OnboardingStageProps & { width: number; height: number }) {
  const { t } = useT();
  const cardWidth = Math.min(MAX_CARD_WIDTH, width - space[16]);
  const imageHeight = Math.round(cardWidth * 0.6);
  const [cardHeight, setCardHeight] = useState<number | null>(null);
  const geometry = stageGeometry({
    width,
    height,
    cardWidth,
    cardHeight: cardHeight ?? imageHeight + CARD_INFO_ESTIMATE,
  });

  const points = layoutPins(
    pins.map((offer) => ({ lat: offer.lat, lng: offer.lng })),
    {
      aspect: width / height,
      padTop: (PIN_HEIGHT + space[3]) / height,
      padBottom: space[6] / height,
      padX: (PIN_SIZE / 2 + space[4]) / width,
      minDistance: (PIN_SIZE + space[4]) / height,
      corner: arc.xl / height,
    },
  );
  const world = points.map((point) => ({ x: point.x * width, y: point.y * height }));
  const selectedIndex = pins.findIndex((offer) => offer.id === selectedId);
  const selectedPoint = selectedIndex >= 0 ? points[selectedIndex] : undefined;
  const selectedWorld = selectedIndex >= 0 ? world[selectedIndex] : undefined;
  const middleWorld = world.reduce<{ x: number; y: number; distance: number } | undefined>(
    (middle, point) => {
      const dx = point.x - width / 2;
      const dy = point.y - height / 2;
      const distance = dx * dx + dy * dy;
      return !middle || distance < middle.distance ? { ...point, distance } : middle;
    },
    undefined,
  );
  const guideTarget = selectedWorld
    ? bubbleCenter(selectedWorld.x, selectedWorld.y, geometry)
    : middleWorld
      ? { x: middleWorld.x, y: middleWorld.y - PIN_HEIGHT + PIN_SIZE / 2 }
      : undefined;

  const selected = useSharedValue(0);
  const pop = useSharedValue(0);
  const coachTap = useSharedValue(0);
  const focusU = useSharedValue(0.5);
  const focusV = useSharedValue(0.5);
  const camera: CameraValues = { progress, selected, focusU, focusV };
  const values: StageValues = { ...camera, rotation, pop, heroIntro, coachTap };

  // Neue Auswahl. Beim ersten Mal springt die Vorschau aus dem Pin. Danach gleitet sie
  // ruhig zum neuen Pin, die Karte selbst bleibt stehen.
  const focusX = selectedPoint?.x;
  const focusY = selectedPoint?.y;
  useEffect(() => {
    if (!selectedId || focusX === undefined || focusY === undefined) return;
    const first = pop.get() < 0.5;
    if (reduceMotion || first) {
      focusU.set(focusX);
      focusV.set(focusY);
    } else {
      const glide = { duration: 380, easing: Easing.out(Easing.cubic) };
      focusU.set(withTiming(focusX, glide));
      focusV.set(withTiming(focusY, glide));
    }
    if (reduceMotion) {
      selected.set(1);
      pop.set(1);
      return;
    }
    selected.set(withTiming(1, { duration: 300 }));
    if (first) pop.set(withSpring(1, { damping: 18, stiffness: 240 }));
  }, [focusU, focusV, focusX, focusY, pop, reduceMotion, selected, selectedId]);

  const count = wheel.length;
  const wheelActive = interactive && step === 2 && count > 1;
  const [front, setFront] = useState(0);
  const manualSpin = useSharedValue(false);
  // haptics drosselt selbst, schnelles Drehen verschmilzt also nicht zu einem Brummen.
  const tick = haptics.selection;

  // Haptik nur für echte Wischbewegungen, nicht während sich der Kreis selbst dreht.
  useAnimatedReaction(
    () =>
      manualSpin.get() && progress.get() > 1.4 && count > 1
        ? Math.round(rotation.get() / stepAngle(count))
        : null,
    (current, previous) => {
      if (current === null || previous === null || previous === undefined) return;
      if (current === previous) return;
      // Kein React-Render pro Kartenwechsel während der Einführung, das hält den Spin flüssig.
      scheduleOnRN(tick);
    },
  );

  const dragOrigin = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const degreesPerPx = SWIPE_DEGREES / width;

  const pan = usePanGesture({
    enabled: wheelActive,
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onActivate: (event) => {
      'worklet';
      cancelAnimation(rotation);
      manualSpin.set(true);
      dragOrigin.set(rotation.get());
      dragStart.set(event.translationX);
    },
    onUpdate: (event) => {
      'worklet';
      rotation.set(dragOrigin.get() + (event.translationX - dragStart.get()) * degreesPerPx);
    },
    onDeactivate: (event) => {
      'worklet';
      const velocity = event.velocityX * degreesPerPx;
      const target = snapRotation(rotation.get(), count, velocity, 0.28, 900);
      manualSpin.set(false);
      rotation.set(reduceMotion ? target : withSpring(target, { ...SNAP_SPRING, velocity }));
      scheduleOnRN(setFront, frontIndex(target, count));
    },
  });

  const tap = useTapGesture({
    enabled: wheelActive,
    onActivate: (event) => {
      'worklet';
      // Tipp links holt die linke Karte nach vorne, Tipp rechts die rechte.
      const direction = event.x < width * 0.38 ? 1 : event.x > width * 0.62 ? -1 : 0;
      if (direction === 0) return;
      const target = snapRotation(rotation.get(), count) + direction * stepAngle(count);
      rotation.set(reduceMotion ? target : withSpring(target, SNAP_SPRING));
      scheduleOnRN(tick);
      scheduleOnRN(setFront, frontIndex(target, count));
    },
  });
  const wheelGesture = useCompetingGestures(pan, tap);

  const turnBy = (direction: 1 | -1) => {
    const target = snapRotation(rotation.get(), count) + direction * stepAngle(count);
    rotation.set(reduceMotion ? target : withSpring(target, SNAP_SPRING));
    tick();
    setFront(frontIndex(target, count));
  };

  // Die goldene Fläche: füllt beim Willkommen alles, fährt dann bis zum Bogen der Bühne hoch.
  const planeHeight = bleedTop + height;
  const planeStyle = useAnimatedStyle(() => ({
    height: lerp(screenHeight, planeHeight, start.get()),
    borderBottomRightRadius: lerp(0, arc.xl, start.get()),
  }));
  const planStyle = useAnimatedStyle(() => ({
    opacity:
      clamp01((start.get() - 0.35) / 0.65) *
      lerp(1, 0.45, clamp01(progress.get())) *
      (1 - clamp01((progress.get() - 1) * 1.6)),
  }));
  const worldStyle = useAnimatedStyle(() => {
    const cam = cameraAt(progress.get(), focusU.get() * width, focusV.get() * height, geometry);
    const { translateX, translateY, scale } = mapTransform(cam, geometry);
    return { transform: [{ translateX }, { translateY }, { scale }] };
  });

  const frontOffer = wheel[front] ?? wheel[0];
  const leadOffer = wheel[0];

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[styles.plane, { top: -bleedTop }, planeStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {/* Gleiche Maße wie die Bühne, damit Plan, Pins und Kamera dasselbe Raster haben. */}
        <Animated.View style={[styles.plan, { top: bleedTop, height }, planStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, worldStyle]}>
            <View style={[styles.plan, { top: -bleedTop, height: planeHeight }]}>
              <CityMapArt width={width} height={planeHeight} />
            </View>
          </Animated.View>
        </Animated.View>
      </Animated.View>

      {count > 0 ? <Turntable geometry={geometry} progress={progress} /> : null}

      {/* Ebenen fest getrennt (collapsable={false}): Pins liegen immer unter dem Angebot,
          die Hand immer ganz oben. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none" collapsable={false}>
        {started
          ? pins.map((offer, index) => {
              const point = world[index];
              if (!point) return null;
              return (
                <PhotoPin
                  key={offer.id}
                  offer={offer}
                  index={index}
                  worldX={point.x}
                  worldY={point.y}
                  isSelected={offer.id === selectedId}
                  interactive={interactive && step === 0}
                  camera={camera}
                  geometry={geometry}
                  reduceMotion={reduceMotion}
                  dropDelay={PINS_DELAY}
                  onPress={onSelect}
                />
              );
            })
          : null}
      </View>

      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
        collapsable={false}
        accessible={step === 1 && Boolean(leadOffer)}
        accessibilityLabel={
          leadOffer ? t.parts.onboarding.pinLabel(leadOffer.company_name, leadOffer.title) : ''
        }
      >
        {count > 0 ? (
          <Carrier geometry={geometry} progress={progress} waveKey={step === 2 ? 1 : 0} />
        ) : null}
        {wheel.map((offer, index) => (
          <StageCard
            key={offer.id}
            offer={offer}
            index={index}
            count={count}
            geometry={geometry}
            values={values}
            imageHeight={imageHeight}
            onMeasure={
              index === 0
                ? (measured) => {
                    if (cardHeight === null || Math.abs(measured - cardHeight) > 0.5) {
                      setCardHeight(measured);
                    }
                  }
                : undefined
            }
            onOpen={index === 0 && interactive && step === 0 ? onOpen : undefined}
          />
        ))}
      </View>

      {started && guideTarget && !reduceMotion ? (
        <CoachHand
          key={selectedId ?? 'pin'}
          cycle={coachTap}
          targetX={guideTarget.x}
          targetY={guideTarget.y}
          visible={step === 0}
          showTapRing={!selectedId}
          delay={selectedId ? HAND_DELAY.next : HAND_DELAY.first}
        />
      ) : null}

      {started && nothingFound ? (
        <View pointerEvents="none" style={styles.empty}>
          <Figure
            name="ausguck"
            width={Math.min(naturalWidth('ausguck'), height * 0.7)}
            plane={false}
          />
        </View>
      ) : null}

      <GestureDetector gesture={wheelGesture}>
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={wheelActive ? 'auto' : 'none'}
          accessible={wheelActive}
          accessibilityRole="adjustable"
          accessibilityLabel={t.parts.onboarding.carousel}
          accessibilityHint={t.parts.onboarding.carouselHint}
          accessibilityValue={
            frontOffer
              ? { text: t.parts.onboarding.wheelValue(front + 1, count, frontOffer.title) }
              : undefined
          }
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event: AccessibilityActionEvent) => {
            if (event.nativeEvent.actionName === 'increment') turnBy(-1);
            if (event.nativeEvent.actionName === 'decrement') turnBy(1);
          }}
        />
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  // Nichts abschneiden: Die Fläche reicht bis unter die Statusleiste, Hände ragen heraus.
  stage: { flex: 1, minHeight: 260 },
  plane: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    backgroundColor: colors.accent.solid,
  },
  plan: { position: 'absolute', left: 0, right: 0 },
  empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
