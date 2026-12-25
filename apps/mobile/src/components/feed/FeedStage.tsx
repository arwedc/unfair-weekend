import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Figure, figureHeight } from '@/components/figures';
import { Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { arc, colors, layout, space, textStyle } from '@/theme';

export interface FeedStageProps {
  greeting: string;
  question: string;
  /** Platz für den schwebenden Kopf mit Stadt und Suche. */
  topInset: number;
}

/** So weit ragt die Figur unten aus der Bühne heraus. */
const STEP_OUT = 26;
/** Gold auch beim Überziehen nach unten (Aktualisieren). */
const OVERSCROLL = 600;

/**
 * Bühne von „Entdecken“: goldene Fläche mit Bogen, große Frage und der Kiepenkerl, der winkt und
 * unten aus der Fläche tritt. Ein Tipp auf die Figur lässt sie noch einmal winken.
 */
export function FeedStage({ greeting, question, topInset }: FeedStageProps) {
  const { width } = useWindowDimensions();
  const [wave, setWave] = useState(0);
  // Größe folgt dem Bildschirm, damit Schrift und Figur sich nie in die Quere kommen.
  const figureWidth = Math.min(300, width * 0.63);
  const headline = Math.min(48, width * 0.113);

  // Auch beim Zurückkommen in den Tab kurz grüßen.
  useFocusEffect(useCallback(() => setWave((count) => count + 1), []));

  return (
    <View style={[styles.stage, { paddingTop: topInset + space[5] }]}>
      <View style={styles.plane} />
      <View style={{ minHeight: figureHeight('kiepe', figureWidth) - space[2] }}>
        <Pressable
          accessible={false}
          onPress={() => {
            haptics.selection();
            setWave((count) => count + 1);
          }}
          style={[styles.figure, { right: -figureWidth * 0.085 }]}
        >
          <Figure name="kiepe" width={figureWidth} waveKey={wave} />
        </Pressable>
        {/* Die Breite endet vor dem Korb: So bricht die Frage um, statt hineinzulaufen. */}
        <View style={[styles.text, { width: width * 0.49 }]} pointerEvents="none">
          <Text variant="bodyStrong" numberOfLines={2} maxFontSizeMultiplier={1.2}>
            {greeting}
          </Text>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1}
            style={[textStyle('display'), { fontSize: headline, lineHeight: headline * 0.98 }]}
          >
            {question}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { paddingHorizontal: layout.screenPaddingX },
  plane: {
    position: 'absolute',
    top: -OVERSCROLL,
    left: 0,
    right: 0,
    bottom: STEP_OUT,
    backgroundColor: colors.accent.solid,
    borderBottomRightRadius: arc.xl,
  },
  figure: { position: 'absolute', bottom: 0 },
  text: { gap: space[2] },
});
