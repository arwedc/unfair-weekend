import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { PressableScale, Text } from '@/components/ui';
import type { MapLocation } from '@/features/offers/types';
import { useT } from '@/lib/i18n/context';
import { colors, radii, space } from '@/theme';

import { MAP_TILE_AIR, MAP_TILE_IMAGE, MAP_TILE_SIDE, mapTileStyle } from './MapOfferTile';

export interface MapPlaceTileProps {
  place: MapLocation;
}

/** Kachel über der Karte für einen Ort, der gerade nichts anbietet. Tippen öffnet seine Seite. */
export function MapPlaceTile({ place }: MapPlaceTileProps) {
  const router = useRouter();
  const { t } = useT();
  const m = t.parts.map;
  const address = `${place.street}, ${place.city}`;

  return (
    <View style={styles.wrap}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={[place.name, address, m.noOffer].join(', ')}
        accessibilityHint={m.openPlace}
        pressedScale={0.98}
        onPress={() => router.push({ pathname: '/standort/[id]', params: { id: place.id } })}
        style={mapTileStyle}
      >
        <OfferPhoto
          // Ohne Foto steht hier die neutrale Figur, eine Kategorie hat nur ein Angebot.
          offer={{ cover_image_path: place.cover_image_path, category: 'sonstiges', free_seats: 1 }}
          arc="sm"
          corner={radii.md}
          figureWidth={96}
          priority="high"
          style={styles.image}
        />
        <View style={styles.body}>
          <Text variant="headline" numberOfLines={2}>
            {place.name}
          </Text>
          <Text variant="caption" color="secondary" numberOfLines={1}>
            {address}
          </Text>
          <Text variant="caption" color="secondary" numberOfLines={1}>
            {m.noOffer}
          </Text>
        </View>
        <ChevronRight size={20} color={colors.text.tertiary} style={styles.chevron} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: MAP_TILE_SIDE, paddingVertical: MAP_TILE_AIR },
  image: { width: MAP_TILE_IMAGE, height: MAP_TILE_IMAGE },
  body: { flex: 1, justifyContent: 'center', gap: space[0.5] },
  chevron: { alignSelf: 'center' },
});
