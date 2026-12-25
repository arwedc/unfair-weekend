/**
 * „Deine Kiepe“: Jedes eingelöste Erlebnis landet als Gegenstand seiner Kategorie im Korb
 * (Baguette, Schläger, Pinsel …). Sind fünf drin, steigt man eine Stufe auf und fängt neu an.
 *
 * Neue Erlebnisse seit dem letzten Besuch fallen sichtbar hinein. Ist die Kiepe dabei voll
 * geworden, feiert ein Sheet den Aufstieg. Tippen öffnet `/stufen`.
 */
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import {
  CATEGORY_FIGURES,
  Figure,
  figureHeight,
  LEVEL_FIGURES,
  type FigureName,
} from '@/components/figures';
import { Button, PressableScale, Sheet, Text, type SheetRef } from '@/components/ui';
import {
  currentCard,
  EXPLORER_LEVELS,
  levelProgress,
  levelUpSince,
  STAMPS_PER_CARD,
  type LevelProgress,
} from '@/features/profile/profile-logic';
import type { Stamp } from '@/features/profile/use-profile-stats';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, layout, space } from '@/theme';

/** Jeder Gegenstand steht etwas anders, wie hineingesteckt. */
const TILTS = [-9, 3, -4, 7, 11] as const;
/** Reihenfolge der Umrisse, solange noch nichts drin ist. */
const EMPTY_GOODS: readonly FigureName[] = [
  'wareKochen',
  'wareSport',
  'wareSonstiges',
  'wareKreativ',
  'wareKultur',
];
/** Wartezeit bis zum ersten Gegenstand und Abstand zwischen zweien (ms). */
const DROP_DELAY = 450;
const DROP_STAGGER = 320;

/** Maße im Verhältnis zur Breite des Korbs, abgestimmt auf die Zeichnungen in `scripts/figures/goods`. */
const GOOD_WIDTH = 0.2;
const GOOD_STEP = 0.165;
/** So viel vom Gegenstand schaut über den Rand, der Rest steckt in der Kiepe. */
const GOOD_VISIBLE = 0.72;

export interface BasketEntry {
  stamp: Stamp;
  number: number;
}

/** Ein Gegenstand. `freshIndex` ≠ null: fällt animiert als n-ter neuer in die Kiepe. */
function Good({
  figure,
  width,
  tilt,
  freshIndex,
}: {
  figure: FigureName;
  width: number;
  tilt: number;
  freshIndex: number | null;
}) {
  const reduceMotion = useReducedMotion();
  const landed = useSharedValue(freshIndex === null || reduceMotion ? 1 : 0);

  useEffect(() => {
    if (freshIndex === null || reduceMotion) {
      landed.set(1);
      return;
    }
    const delay = DROP_DELAY + freshIndex * DROP_STAGGER;
    landed.set(0);
    landed.set(withDelay(delay, withSpring(1, { damping: 13, stiffness: 170 })));
    // Ein weiches Aufsetzen, wenn der Gegenstand im Korb ankommt.
    const timer = setTimeout(haptics.land, delay + 160);
    return () => clearTimeout(timer);
  }, [freshIndex, landed, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    const value = landed.get();
    return {
      opacity: Math.min(1, value * 3),
      transform: [
        { translateY: (value - 1) * width * 1.6 },
        { rotate: `${tilt + (1 - value) * 24}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.good, animatedStyle]}>
      <Figure name={figure} width={width} />
    </Animated.View>
  );
}

/** Die Kiepe mit bis zu fünf Gegenständen; freie Plätze zeigen blasse Umrisse. */
export function Basket({
  entries,
  seen,
  width,
  outline = colors.border.default,
}: {
  entries: readonly BasketEntry[];
  seen: number;
  width: number;
  /** Farbe der Umrisse, passend zur Fläche dahinter. */
  outline?: string;
}) {
  const firstFresh = entries.find((entry) => entry.number >= seen)?.number ?? 0;
  const goodWidth = width * GOOD_WIDTH;
  const visible = figureHeight('wareKochen', goodWidth) * GOOD_VISIBLE;

  return (
    <View
      style={{ width, height: visible + figureHeight('kiepeVorn', width) }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Figure
        name="kiepeInnen"
        width={width}
        ghost={false}
        style={[styles.layer, { top: visible }]}
      />
      {Array.from({ length: STAMPS_PER_CARD }, (_, slot) => {
        const entry = entries[slot];
        const left = width * (0.5 + (slot - (STAMPS_PER_CARD - 1) / 2) * GOOD_STEP) - goodWidth / 2;
        // Die mittleren stehen etwas tiefer, weil der Rand vorn durchhängt.
        const top = [0.04, 0.1, 0.12, 0.1, 0.04][slot] ?? 0;
        return (
          <View key={slot} style={[styles.layer, { left, top: visible * top }]}>
            {entry ? (
              <Good
                key={entry.stamp.id}
                figure={
                  entry.stamp.category
                    ? CATEGORY_FIGURES[entry.stamp.category].good
                    : 'wareSonstiges'
                }
                width={goodWidth}
                tilt={TILTS[slot] ?? 0}
                freshIndex={entry.number >= seen ? entry.number - firstFresh : null}
              />
            ) : (
              <View style={[styles.good, { transform: [{ rotate: `${TILTS[slot] ?? 0}deg` }] }]}>
                <Figure
                  name={EMPTY_GOODS[slot] ?? 'wareSonstiges'}
                  width={goodWidth}
                  silhouette={outline}
                />
              </View>
            )}
          </View>
        );
      })}
      <Figure
        name="kiepeVorn"
        width={width}
        ghost={false}
        style={[styles.layer, { top: visible }]}
      />
    </View>
  );
}

/** Name der Stufe, „Stufe 2 von 4“ und der Satz, wie viel bis zur nächsten fehlt. */
export function useLevelTexts(level: LevelProgress, stampCount: number) {
  const { t } = useT();
  const p = t.common.profile;
  let hint: string = p.topLevel;
  if (stampCount === 0) hint = p.firstStamp;
  else if (level.next !== null && level.left !== null) {
    hint = p.stampsLeft(level.left, p.levels[level.next]);
  }
  return {
    name: p.levels[level.level],
    step: p.levelStep(level.index + 1, EXPLORER_LEVELS.length),
    hint,
  };
}

/**
 * Bühne im Profil: Stufe und Kiepe auf Gold. `seen` = Erlebnisse beim letzten Besuch
 * (aus `useSeenStamps`); alles darüber fällt animiert hinein.
 */
export function BasketStage({ stamps, seen }: { stamps: readonly Stamp[]; seen: number }) {
  const { t } = useT();
  const p = t.common.profile;
  const router = useRouter();
  const { width } = useWindowDimensions();
  const levelUpSheet = useRef<SheetRef>(null);
  /** Index der Stufe, die gerade gefeiert wird. */
  const [celebrating, setCelebrating] = useState<number | null>(null);

  const level = levelProgress(stamps.length);
  const card = currentCard(stamps);
  const { name, step, hint } = useLevelTexts(level, stamps.length);
  const levelUpIndex = levelUpSince(seen, stamps.length)?.index ?? null;
  const celebratedLevel =
    celebrating === null ? null : levelProgress(EXPLORER_LEVELS[celebrating]?.from ?? 0);

  // Nur beim Erreichen einer neuen Stufe, nicht bei jedem neuen Erlebnis.
  useEffect(() => {
    if (levelUpIndex === null) return;
    const timer = setTimeout(() => {
      setCelebrating(levelUpIndex);
      levelUpSheet.current?.present();
    }, 400);
    return () => clearTimeout(timer);
  }, [levelUpIndex]);

  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={p.stampCardA11y(step, name, card.stamps.length, STAMPS_PER_CARD, hint)}
        accessibilityHint={p.levelShowAll}
        onPress={() => router.push('/stufen')}
        pressedScale={0.985}
        style={styles.stage}
      >
        <View style={styles.stageText}>
          <Text variant="subhead">{p.basketTitle}</Text>
          <Text variant="title2" numberOfLines={2}>
            {name}
          </Text>
        </View>
        <Basket
          entries={card.stamps}
          seen={seen}
          width={Math.min(340, width - layout.screenPaddingX * 2 - space[10])}
          outline={colors.accent.solidPressed}
        />
        <View style={styles.stageFoot}>
          <Text variant="subhead" style={styles.hint}>
            {hint}
          </Text>
          <ChevronRight size={20} color={colors.text.primary} strokeWidth={2.25} />
        </View>
      </PressableScale>

      <Sheet ref={levelUpSheet} onDismiss={() => setCelebrating(null)}>
        {celebratedLevel ? (
          <LevelUpContent
            level={celebratedLevel}
            stamps={stamps}
            seen={seen}
            onDone={() => levelUpSheet.current?.dismiss()}
          />
        ) : null}
      </Sheet>
    </>
  );
}

/** Abzeichen der neuen Stufe, ploppt auf, sobald der letzte Gegenstand gelandet ist. */
function PopBadge({ level, delay }: { level: LevelProgress; delay: number }) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      haptics.success();
      return;
    }
    scale.set(withDelay(delay, withSpring(1, { damping: 9, stiffness: 160 })));
    const timer = setTimeout(() => haptics.success(), delay);
    return () => clearTimeout(timer);
  }, [delay, reduceMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={animatedStyle}>
      <Figure name={LEVEL_FIGURES[level.level]} width={120} />
    </Animated.View>
  );
}

/** Inhalt des Aufstiegs: die volle Kiepe, in die die letzten Erlebnisse fallen, dann das Abzeichen. */
function LevelUpContent({
  level,
  stamps,
  seen,
  onDone,
}: {
  level: LevelProgress;
  stamps: readonly Stamp[];
  seen: number;
  onDone: () => void;
}) {
  const { t } = useT();
  const p = t.common.profile;
  const end = EXPLORER_LEVELS[level.index]?.from ?? stamps.length;
  const start = Math.max(0, end - STAMPS_PER_CARD);
  const entries = stamps
    .slice(start, end)
    .map((stamp, offset) => ({ stamp, number: start + offset }));
  const fresh = entries.filter((entry) => entry.number >= seen).length;

  return (
    <>
      <View style={styles.levelUp}>
        <PopBadge level={level} delay={DROP_DELAY + fresh * DROP_STAGGER + 150} />
        <Text variant="title1" align="center" accessibilityRole="header">
          {p.levelUpTitle}
        </Text>
        <Text variant="body" color="secondary" align="center">
          {p.levelUpText(p.levels[level.level])}
        </Text>
        <Basket entries={entries} seen={seen} width={260} />
      </View>
      <Button label={p.levelUpButton} size="lg" fullWidth onPress={onDone} />
    </>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0 },
  good: { transformOrigin: 'bottom' },
  stage: {
    alignItems: 'center',
    paddingTop: space[5],
    paddingBottom: space[4],
    gap: space[4],
    backgroundColor: colors.accent.solid,
    ...arcCorners('lg'),
  },
  stageText: {
    alignSelf: 'stretch',
    paddingLeft: space[5],
    // Der Bogen nimmt rechts oben Platz weg.
    paddingRight: space[20],
  },
  stageFoot: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[5],
    gap: space[2],
  },
  hint: { flex: 1 },
  levelUp: { alignItems: 'center', gap: space[2] },
});
