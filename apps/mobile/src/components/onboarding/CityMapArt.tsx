import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Figure, figureHeight } from '@/components/figures';

export interface CityMapArtProps {
  /** Fläche, die der Plan ausfüllt. Er wird zugeschnitten, nicht verzerrt. */
  width: number;
  height: number;
}

/**
 * Gezeichneter Stadtplan fürs Onboarding: See, Promenade und Hauptstraßen, darauf Dom,
 * Giebelhäuser und Mühle mit versetztem Schatten wie bei den Figuren. Das Land ist
 * durchsichtig, darunter liegt die goldene Bühne. Zeichnung: `scripts/figures/city.mjs`.
 */
export const CityMapArt = memo(function CityMapArt({ width, height }: CityMapArtProps) {
  const planWidth = width * Math.max(1, height / figureHeight('stadtBoden', width));
  const place = {
    left: (width - planWidth) / 2,
    top: (height - figureHeight('stadtBoden', planWidth)) / 2,
  };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Figure name="stadtBoden" width={planWidth} ghost={false} style={[styles.layer, place]} />
      <Figure name="stadtHaeuser" width={planWidth} style={[styles.layer, place]} />
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
});
