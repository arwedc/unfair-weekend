import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { FadeEdge, IconButton, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { layout, space } from '@/theme';

export interface VenueTopBarProps {
  title?: string;
  scrollY?: SharedValue<number>;
  /** Ab hier ist das Foto weg: Die Statusleiste wird dunkel, der Verlauf blendet ein. */
  photoEnd?: number;
  /** Ab hier ist die große Überschrift weg: Der Titel erscheint klein in der Leiste. */
  titleEnd?: number;
  onShare?: () => void;
}

/** Zurück und Teilen über dem Foto. Nach dem Foto wird daraus eine ruhige Leiste mit Titel. */
export function VenueTopBar({ title, scrollY, photoEnd, titleEnd, onShare }: VenueTopBarProps) {
  const router = useRouter();
  const { t } = useT();
  const v = t.screens.venue;
  const insets = useSafeAreaInsets();
  const top = insets.top + space[1];
  const height = top + layout.minTouchTarget + space[1];
  const [onPhoto, setOnPhoto] = useState(true);

  useAnimatedReaction(
    // Umschalten in der Mitte des Übergangs, damit die Uhr nie auf gleicher Farbe steht.
    () =>
      scrollY && photoEnd !== undefined
        ? scrollY.get() < photoEnd - (height + insets.top) / 2
        : true,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(setOnPhoto, now);
    },
  );
  const fade = useAnimatedStyle(() => ({
    opacity:
      scrollY && photoEnd !== undefined
        ? interpolate(
            scrollY.get(),
            [photoEnd - height, photoEnd - insets.top],
            [0, 1],
            Extrapolation.CLAMP,
          )
        : 0,
  }));
  const label = useAnimatedStyle(() => {
    const at = (titleEnd ?? 0) - height;
    const y = scrollY && titleEnd ? scrollY.get() : -1;
    return {
      opacity: interpolate(y, [at, at + 24], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(y, [at, at + 24], [8, 0], Extrapolation.CLAMP) }],
    };
  });

  return (
    <View style={[styles.bar, { paddingTop: top }]} pointerEvents="box-none">
      {scrollY ? <StatusBar style={onPhoto ? 'light' : 'dark'} /> : null}
      <Animated.View pointerEvents="none" style={[styles.fade, fade]}>
        <FadeEdge edge="top" hold={0.8} style={styles.fill} />
      </Animated.View>
      <IconButton
        icon={ChevronLeft}
        iconSize={28}
        accessibilityLabel={v.back}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.title, label]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text variant="headline" align="center" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {title ?? ''}
        </Text>
      </Animated.View>
      {onShare ? (
        <IconButton icon={Share2} accessibilityLabel={v.share} onPress={onShare} />
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: layout.screenPaddingX,
    paddingBottom: space[1],
  },
  fade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: -space[6] },
  fill: { flex: 1 },
  title: { flex: 1 },
  spacer: { width: layout.minTouchTarget },
});
