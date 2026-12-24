import { LinearGradient } from 'expo-linear-gradient';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors } from '@/theme';

/**
 * Deckkraft im auslaufenden Teil. Eine weiche Kurve statt einer Geraden, damit auch auf dunklen
 * Fotos keine Kante zu sehen ist.
 */
const CURVE: readonly (readonly [position: number, alpha: number])[] = [
  [0, 1],
  [0.18, 0.94],
  [0.35, 0.8],
  [0.52, 0.6],
  [0.68, 0.38],
  [0.82, 0.2],
  [0.92, 0.07],
  [1, 0],
];

type Gradient = readonly [string, string, ...string[]];
type Locations = readonly [number, number, ...number[]];

const alphaHex = (alpha: number) =>
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
const FADE_COLORS = [
  colors.background.default,
  ...CURVE.map(([, alpha]) => `${colors.background.default}${alphaHex(alpha)}`),
] as unknown as Gradient;

export interface FadeEdgeProps {
  /** Von welchem Rand aus der Verlauf deckt. */
  edge: 'top' | 'bottom';
  /** Anteil, der voll deckt, bevor es ausläuft. Höher, wenn Text ohne eigene Fläche darauf steht. */
  hold?: number;
  style?: StyleProp<ViewStyle>;
}

/** Verlauf in Seitenfarbe hinter schwebenden Leisten: Inhalt verschwindet darunter weich. */
export function FadeEdge({ edge, hold = 0.35, style }: FadeEdgeProps) {
  const top = edge === 'top';
  const locations = [
    0,
    ...CURVE.map(([position]) => hold + position * (1 - hold)),
  ] as unknown as Locations;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={FADE_COLORS}
      locations={locations}
      start={{ x: 0, y: top ? 0 : 1 }}
      end={{ x: 0, y: top ? 1 : 0 }}
      style={style}
    />
  );
}
