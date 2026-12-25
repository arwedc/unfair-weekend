import { useRouter } from 'expo-router';
import { Map as MapIcon } from 'lucide-react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Figure, figureHeight, naturalWidth } from '@/components/figures';
import { Button, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { arc, colors, layout, space } from '@/theme';

/** So weit ragt der Kopf der Figur oben aus der Fläche. */
const HEAD_OUT = 26;
/** Gold auch beim Überziehen nach oben. */
const OVERSCROLL = 600;
/** Punkte in den Zeichnungen: Spitze der Nadel und Mitte der Altstadt auf dem Boden. */
const PIN_TIP = { x: 238, y: 386 };
const TOWN = { x: 136, y: 130 };

/**
 * Schluss von „Entdecken“: Die Figur steckt ihre Nadel mitten in den Stadtplan, der als Boden bis
 * unter die Tab-Leiste reicht. Von hier geht es auf die Karte.
 */
export function FeedEnd() {
  const { t } = useT();
  const m = t.screens.feed;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const bottom = insets.bottom + space[5];
  const figureWidth = Math.min(216, width * 0.5);
  const figureScale = figureWidth / naturalWidth('nadel');
  const floorScale = width / naturalWidth('stadtFlur');
  const tipAboveFeet = figureHeight('nadel', figureWidth) - PIN_TIP.y * figureScale;
  const floorBelowTown = figureHeight('stadtFlur', width) - TOWN.y * floorScale;

  return (
    <View style={[styles.scene, { paddingBottom: bottom }]}>
      <View style={styles.overscroll} />
      <View style={styles.plane}>
        <Figure
          name="stadtFlur"
          width={width}
          ghost={false}
          style={[
            styles.floor,
            {
              left: PIN_TIP.x * figureScale - TOWN.x * floorScale,
              bottom: bottom + tipAboveFeet - floorBelowTown,
            },
          ]}
        />
      </View>
      <View style={styles.row}>
        <Figure name="nadel" width={figureWidth} plane={false} />
        <View style={styles.text}>
          <Text variant="title1" accessibilityRole="header" maxFontSizeMultiplier={1.1}>
            {m.endTitle}
          </Text>
          <Button
            label={m.endAction}
            icon={MapIcon}
            onPress={() => router.navigate('/karte')}
            style={styles.button}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { marginTop: space[6] },
  overscroll: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    height: OVERSCROLL,
    backgroundColor: colors.accent.solid,
  },
  plane: {
    position: 'absolute',
    top: HEAD_OUT,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: colors.accent.solid,
    borderTopLeftRadius: arc.xl,
  },
  floor: { position: 'absolute' },
  row: { flexDirection: 'row', alignItems: 'flex-end', paddingRight: layout.screenPaddingX },
  // Oben Luft, damit die Überschrift auch mit großer Schrift in der Fläche bleibt.
  text: { flex: 1, gap: space[4], paddingTop: HEAD_OUT + space[6], paddingBottom: space[8] },
  button: { alignSelf: 'flex-start' },
});
