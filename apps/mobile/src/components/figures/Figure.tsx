import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { FIGURES } from '@/features/figures/figures.generated';
import type { FigureData, FigureLayer } from '@/features/figures/types';
import { colors, figureColors, figureGhost } from '@/theme';

export type FigureName = keyof typeof FIGURES;

export interface FigureProps {
  name: FigureName;
  /** Breite im Layout. Die Höhe folgt aus der Zeichnung, siehe `figureHeight`. */
  width: number;
  /** Farbe der Fläche hinter der Figur, `false` lässt sie weg. Standard: Gold. */
  plane?: string | false;
  /** Versetzter Schatten, das Merkmal der Figuren. */
  ghost?: boolean;
  /** Nur der Umriss in einer Farbe, z. B. für noch nicht erreichte Stufen. */
  silhouette?: string;
  /** Bewegliche Teile winken: `waveKey` ändern löst ein weiteres Winken aus. */
  waveKey?: number;
  style?: StyleProp<ViewStyle>;
}

/** Breite der Zeichnung. Mit demselben Faktor skaliert sind alle Personen gleich groß. */
export function naturalWidth(name: FigureName): number {
  return FIGURES[name].width;
}

/** Höhe einer Figur bei gegebener Breite, z. B. um Platz zu reservieren. */
export function figureHeight(name: FigureName, width: number): number {
  const { width: w, height: h } = FIGURES[name];
  return (width * h) / w;
}

/**
 * Flache Figur aus `scripts/figures`. Köpfe, Hände und Schatten ragen bewusst über den Rahmen
 * hinaus, deshalb schneidet das Eltern-Element nicht ab. Reine Deko: Screenreader überspringen sie.
 */
export function Figure({
  name,
  width,
  plane = colors.accent.solid,
  ghost = true,
  silhouette,
  waveKey,
  style,
}: FigureProps) {
  const figure: FigureData = FIGURES[name];
  const [x = 0, y = 0, w = 0, h = 0] = figure.bounds;
  const [dx = 0, dy = 0] = figure.ghostOffset;
  const scale = width / figure.width;
  const moving = figure.layers.filter((layer) => layer.pivot);
  const angle = useWave(waveKey);

  // Alle Ebenen liegen auf derselben Fläche, damit Drehpunkte und Schatten zueinander passen.
  const frame: ViewStyle = {
    position: 'absolute',
    left: x * scale,
    top: y * scale,
    width: w * scale,
    height: h * scale,
  };
  const viewBox = `${x} ${y} ${w} ${h}`;
  const shadow = `translate(${dx} ${dy})`;

  const layers = (render: (layer: FigureLayer) => React.ReactNode) =>
    figure.layers.map((layer) =>
      layer.pivot && moving.length > 0 ? (
        <Swing
          key={layer.part}
          angle={angle}
          pivot={layer.pivot}
          bounds={figure.bounds}
          scale={scale}
        >
          <Svg width="100%" height="100%" viewBox={viewBox}>
            {render(layer)}
          </Svg>
        </Swing>
      ) : (
        <Svg
          key={layer.part}
          width="100%"
          height="100%"
          viewBox={viewBox}
          style={StyleSheet.absoluteFill}
        >
          {render(layer)}
        </Svg>
      ),
    );

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height: figure.height * scale }, style]}
    >
      <View style={frame}>
        {silhouette ? (
          layers((layer) => <Path d={layer.ghost} fill={silhouette} />)
        ) : (
          <>
            {plane !== false && figure.plane ? (
              <Svg width="100%" height="100%" viewBox={viewBox} style={StyleSheet.absoluteFill}>
                <Path d={figure.plane} fill={plane} />
              </Svg>
            ) : null}
            {ghost ? (
              // Deckkraft auf der ganzen Gruppe: Überlappungen werden so nicht dunkler.
              <View style={styles.ghost} needsOffscreenAlphaCompositing>
                {layers((layer) => (
                  <G transform={shadow}>
                    <Path d={layer.ghost} fill={figureGhost.color} />
                  </G>
                ))}
              </View>
            ) : null}
            {layers((layer) =>
              layer.shapes.map((item, index) => (
                <Path key={index} d={item.d} fill={figureColors[item.fill]} />
              )),
            )}
          </>
        )}
      </View>
    </View>
  );
}

/** Dreht ein bewegliches Teil um seinen Drehpunkt (z. B. die Schulter). */
function Swing({
  angle,
  pivot,
  bounds,
  scale,
  children,
}: {
  angle: SharedValue<number>;
  pivot: readonly number[];
  bounds: readonly number[];
  scale: number;
  children: React.ReactNode;
}) {
  const origin = [
    ((pivot[0] ?? 0) - (bounds[0] ?? 0)) * scale,
    ((pivot[1] ?? 0) - (bounds[1] ?? 0)) * scale,
    0,
  ];
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.get()}deg` }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: origin }, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

const SWING = Easing.inOut(Easing.quad);

/** Winkt zweimal nach dem Erscheinen und bei jedem neuen `key`. Bei „Bewegung reduzieren“ still. */
function useWave(key: number | undefined): SharedValue<number> {
  const reduceMotion = useReducedMotion();
  const angle = useSharedValue(0);

  useEffect(() => {
    if (key === undefined || reduceMotion) return;
    const to = (degrees: number, duration: number) =>
      withTiming(degrees, { duration, easing: SWING });
    angle.set(
      withDelay(
        key === 0 ? 500 : 0,
        withSequence(to(11, 220), to(-7, 260), to(10, 260), to(-5, 260), to(0, 300)),
      ),
    );
  }, [angle, key, reduceMotion]);

  return angle;
}

const styles = StyleSheet.create({
  ghost: { ...StyleSheet.absoluteFill, opacity: figureGhost.opacity },
});
