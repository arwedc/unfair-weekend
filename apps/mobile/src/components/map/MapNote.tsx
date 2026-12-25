import { X } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';

import { Figure } from '@/components/figures';
import { Button, IconButton, Text } from '@/components/ui';
import { arcCorners, colors, duration, layout, shadow, space } from '@/theme';

/** Breite der Figur und wie viel von ihr hinter der Karte verschwindet. */
const FIGURES = {
  /** Die Hand zeigt nach oben auf die Nadeln. */
  zeig: { width: 88, hidden: 40, left: space[3] },
  /** Der Ausguck im Korb hält Ausschau, wenn es hier gerade nichts gibt. */
  ausguck: { width: 156, hidden: 52, left: 0 },
  /** Stecker gezogen: Angebote nicht geladen. */
  kabel: { width: 156, hidden: 30, left: 0 },
} as const;

export interface MapNoteProps {
  figure: keyof typeof FIGURES;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
  /** Mit Kreuz zum Schließen, z. B. für den Tipp beim ersten Besuch. */
  close?: { label: string; onPress: () => void };
}

/** Hinweis über der Karte, an der Stelle der Angebotskachel. Dahinter schaut eine Figur hervor. */
export function MapNote({ figure, title, text, action, close }: MapNoteProps) {
  const pose = FIGURES[figure];

  return (
    <Animated.View
      entering={FadeInDown.duration(duration.base).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(duration.fast).reduceMotion(ReduceMotion.System)}
      style={styles.wrap}
    >
      <View
        pointerEvents="none"
        style={[styles.figure, { left: pose.left, marginBottom: -pose.hidden }]}
      >
        <Figure name={figure} width={pose.width} plane={false} />
      </View>
      <View style={styles.card} accessibilityLiveRegion="polite">
        <View style={styles.copy}>
          <Text variant="headline">{title}</Text>
          {text ? (
            <Text variant="footnote" color="secondary">
              {text}
            </Text>
          ) : null}
        </View>
        {action ? <Button size="sm" label={action.label} onPress={action.onPress} /> : null}
        {close ? (
          <IconButton
            icon={X}
            variant="plain"
            accessibilityLabel={close.label}
            onPress={close.onPress}
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: layout.screenPaddingX, marginTop: space[5], marginBottom: space[5] },
  figure: { position: 'absolute', bottom: '100%' },
  card: {
    minHeight: space[16],
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[3],
    paddingLeft: space[4],
    paddingRight: space[3],
    paddingVertical: space[3],
    borderCurve: 'continuous',
    backgroundColor: colors.surface.raised,
    boxShadow: shadow.floating,
    ...arcCorners('sm'),
  },
  copy: { flex: 1, minWidth: space[20] * 2, gap: space[0.5] },
});
