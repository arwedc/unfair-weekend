import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { radii } from '@/theme';

const NOTCH = 22;
const DOT = 4.5;
const DOT_GAP = 10;

export interface PerforationProps {
  /** Farbe der Fläche hinter dem Ticket: Kerben und Löcher wirken wie ausgestanzt. */
  color: string;
  /** Senkrecht, wenn der Abriss rechts sitzt. */
  vertical?: boolean;
}

/** Abrisskante eines Tickets: zwei Kerben am Rand, dazwischen eine Lochreihe. */
export function Perforation({ color, vertical = false }: PerforationProps) {
  const notch = { backgroundColor: color };
  return (
    <View
      style={vertical ? styles.vertical : styles.horizontal}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {/* Frei liegend, damit die Lochreihe die Größe des Tickets nicht bestimmt. */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Line
          x1={vertical ? '50%' : NOTCH}
          x2={vertical ? '50%' : '100%'}
          y1={vertical ? NOTCH : '50%'}
          y2={vertical ? '100%' : '50%'}
          stroke={color}
          strokeWidth={DOT}
          strokeLinecap="round"
          strokeDasharray={[0.1, DOT_GAP]}
        />
      </Svg>
      <View style={[styles.notch, vertical ? styles.top : styles.left, notch]} />
      <View style={[styles.notch, vertical ? styles.bottom : styles.right, notch]} />
    </View>
  );
}

const styles = StyleSheet.create({
  horizontal: { height: NOTCH, alignSelf: 'stretch' },
  vertical: { width: NOTCH, alignSelf: 'stretch' },
  notch: { position: 'absolute', width: NOTCH, height: NOTCH, borderRadius: radii.full },
  left: { left: -NOTCH / 2 },
  right: { right: -NOTCH / 2 },
  top: { top: -NOTCH / 2 },
  bottom: { bottom: -NOTCH / 2 },
});
