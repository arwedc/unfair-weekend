import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Figure, figureHeight, type FigureName } from '@/components/figures';
import { PressableScale, Stepper } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { colors, layout, space } from '@/theme';

/** Wer mitkommt. Bei mehr Plätzen geht die Reihe von vorn los. */
const GUESTS = [
  'gast1',
  'gast2',
  'gast3',
  'gast4',
  'gast5',
  'gast6',
] as const satisfies readonly FigureName[];
/** Mehr Personen passen nicht in die Reihe. Darüber hinaus zählt nur noch die Zahl. */
const MAX_GUESTS = 8;
const GUEST_WIDTH = 76;
const GUEST_HEIGHT = figureHeight('gast1', GUEST_WIDTH);
/** Freie Plätze sitzen: So viel tiefer schauen nur Kopf und Schultern über die Linie. */
const SINK = 30;
/** Luft über den Köpfen für Hut, Dutt und Schatten. */
const HEADROOM = space[5];
const STAND_UP = { damping: 13, stiffness: 210, mass: 0.8 } as const;

export interface SeatPickerProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  /** Was gezählt wird, für Screenreader, z. B. „Plätze“. */
  label: string;
}

/**
 * Platzwahl: Für jeden Platz steht eine Person auf, freie Plätze bleiben als Umriss sitzen.
 * Antippen einer Person wählt so viele Plätze. Für Screenreader zählt der Zähler darunter.
 */
export function SeatPicker({ value, max, onChange, label }: SeatPickerProps) {
  const { width: windowWidth } = useWindowDimensions();
  // Im nativen Sheet greifen weder Prozente noch `flex`, deshalb gemessen (bis dahin geschätzt).
  const [stageWidth, setStageWidth] = useState(
    windowWidth - (layout.screenPaddingX + space[2]) * 2,
  );
  const shown = Math.min(max, MAX_GUESTS);
  // Nebeneinander mit etwas Luft. Bei vielen Plätzen rücken alle zusammen.
  const step = Math.min(
    GUEST_WIDTH + space[1],
    (stageWidth - GUEST_WIDTH - space[2]) / Math.max(shown - 1, 1),
  );

  return (
    <View style={styles.wrapper}>
      <View
        style={styles.stage}
        onLayout={(event) => setStageWidth(event.nativeEvent.layout.width)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={{ width: GUEST_WIDTH + step * (shown - 1), height: '100%' }}>
          {Array.from({ length: shown }, (_, index) => (
            <Guest
              key={index}
              name={GUESTS[index % GUESTS.length] ?? 'gast1'}
              left={index * step}
              standing={index < value}
              onPress={() => {
                haptics.selection();
                onChange(index + 1);
              }}
            />
          ))}
        </View>
      </View>
      {max > 1 ? (
        <Stepper value={value} min={1} max={max} onChange={onChange} label={label} />
      ) : null}
    </View>
  );
}

function Guest({
  name,
  left,
  standing,
  onPress,
}: {
  name: FigureName;
  left: number;
  standing: boolean;
  onPress: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const sink = useSharedValue(standing ? 0 : SINK);

  useEffect(() => {
    const target = standing ? 0 : SINK;
    sink.set(reduceMotion ? target : withSpring(target, STAND_UP));
  }, [reduceMotion, sink, standing]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: sink.get() }] }));

  return (
    <Animated.View style={[styles.guest, { left }, style]}>
      <PressableScale accessible={false} pressedScale={0.96} onPress={onPress}>
        <Figure
          name={name}
          width={GUEST_WIDTH}
          ghost={standing}
          silhouette={standing ? undefined : colors.border.default}
        />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignSelf: 'stretch', gap: space[4] },
  // Die Linie ist der Tisch: Alles darunter ist abgeschnitten.
  stage: {
    height: GUEST_HEIGHT + HEADROOM,
    alignItems: 'center',
    overflow: 'hidden',
    borderBottomWidth: 2,
    borderBottomColor: colors.text.primary,
  },
  guest: { position: 'absolute', top: HEADROOM },
});
