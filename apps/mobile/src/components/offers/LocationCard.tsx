import type { OfferCategory } from '@repo/shared';
import { Navigation } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { MiniMap } from '@/components/offers/MiniMap';
import { PressableScale, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { openInMaps } from '@/lib/open-external';
import { arcCorners, colors, layout, radii, space } from '@/theme';

/** Höhe der Kartenvorschau: genug Platz für Straßen rund um den Pin. */
const MAP_HEIGHT = 216;

export interface LocationCardProps {
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  /** Kategorie des Anbieters, bestimmt den Gegenstand auf der Nadel. */
  category?: OfferCategory;
}

/**
 * Anfahrt auf der Angebotsseite: Kartenvorschau im Bogen, darunter Name, Adresse und „Route“.
 * Die ganze Fläche öffnet Apple Karten bzw. Google Maps. Ohne Koordinaten nur die Adresse.
 */
export function LocationCard({ name, address, lat, lng, category }: LocationCardProps) {
  const { t } = useT();
  const v = t.screens.venue;
  const hasCoords = lat !== null && lng !== null;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={v.openInMaps(address || name)}
      accessibilityHint={v.routeHint}
      onPress={() => void openInMaps({ label: name, address, lat, lng })}
      pressedScale={0.99}
      style={styles.wrap}
    >
      {hasCoords ? (
        <MiniMap
          lat={lat}
          lng={lng}
          label={name}
          height={MAP_HEIGHT}
          style={arcCorners('lg')}
          {...(category ? { category } : {})}
        />
      ) : null}
      <View style={styles.row}>
        <View style={styles.text}>
          <Text variant="headline" numberOfLines={2}>
            {name}
          </Text>
          {address ? (
            <Text variant="subhead" color="secondary">
              {address}
            </Text>
          ) : null}
        </View>
        <View style={styles.route}>
          <Navigation size={17} color={colors.text.primary} strokeWidth={2.25} />
          <Text variant="bodyStrong">{v.openRoute}</Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  text: { flex: 1, gap: space[0.5] },
  route: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderRadius: radii.full,
    backgroundColor: colors.background.muted,
  },
});
