import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { Figure } from '@/components/figures';
import { clamp01, lerp, type StageGeometry } from '@/features/onboarding/stage-math';
import { figureColors, space } from '@/theme';

/** Wo die Füße in der Zeichnung stehen und wo ihre Körpermitte liegt (Anteil der Kantenlänge). */
const FEET = 0.975;
const MIDDLE = 0.52;
/** Dicke des Drehtellers. */
const EDGE = space[3];

interface CarrierProps {
  geometry: StageGeometry;
  /** Fortschritt der Szene, ab 1 kommt er herein, bei 2 steht er in der Mitte. */
  progress: SharedValue<number>;
}

/** Drehteller unter dem Angebotskreis. Wächst im dritten Schritt aus der Mitte. */
export function Turntable({ geometry: g, progress }: CarrierProps) {
  const [rx, ry] = [g.floorRadiusX, g.floorRadiusY];
  const style = useAnimatedStyle(() => {
    const visible = clamp01((progress.get() - 1.1) * 1.8);
    return { opacity: clamp01(visible * 3), transform: [{ scale: lerp(0.3, 1, visible) }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.layer,
        { left: g.wheelX - rx, top: g.floorY - ry, width: rx * 2, height: ry * 2 + EDGE },
        style,
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${rx * 2} ${ry * 2 + EDGE}`}>
        <Path
          d={`M0 ${ry}L0 ${ry + EDGE}A${rx} ${ry} 0 0 0 ${rx * 2} ${ry + EDGE}L${rx * 2} ${ry}Z`}
          fill={figureColors.goldDark}
        />
        <Ellipse cx={rx} cy={ry} rx={rx} ry={ry} fill={figureColors.goldDeep} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Der Kiepenkerl kommt mit voller Kiepe von links zurück und stellt sich in die Mitte des
 * Kreises. Er liegt zwischen den hinteren und den vorderen Karten.
 */
export function Carrier({ geometry: g, progress, waveKey }: CarrierProps & { waveKey: number }) {
  const size = g.figureSize;
  const style = useAnimatedStyle(() => {
    const arrive = clamp01((progress.get() - 1.05) / 0.95);
    const walk = Math.sin(arrive * Math.PI * 4);
    return {
      opacity: arrive > 0 ? 1 : 0,
      transform: [
        { translateX: (1 - arrive) * -g.width },
        { translateY: -Math.abs(walk) * 9 },
        { rotateZ: `${walk * 2.5}deg` },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.layer,
        styles.carrier,
        { left: g.wheelX - size * MIDDLE, top: g.floorY - size * FEET },
        style,
      ]}
    >
      <View>
        <Figure name="kiepe" width={size} plane={false} waveKey={waveKey} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  // Karten im Kreis haben je nach Tiefe 10 bis 110, die Figur steht genau in der Mitte.
  carrier: { zIndex: 60 },
});
