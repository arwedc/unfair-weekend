import { StyleSheet } from 'react-native';

import { space } from '@/theme';

import { FavoriteButton, type FavoriteButtonProps } from './FavoriteButton';

/**
 * Herz in der ausgesparten Ecke des Fotos (Bogen oben rechts): den Ort des Angebots merken.
 * Weil es neben dem Foto auf Weiß steht, braucht es keinen Kreis dahinter. Dasselbe Herz wie auf
 * der Standortseite, der Ort erscheint in den Favoriten.
 */
export function OfferHeart({ locationId, name }: Omit<FavoriteButtonProps, 'style'>) {
  return <FavoriteButton locationId={locationId} name={name} style={styles.corner} />;
}

const styles = StyleSheet.create({
  // Das Icon sitzt ganz außen in der Ecke, die Tippfläche reicht nach innen aufs Foto.
  corner: {
    position: 'absolute',
    top: -space[0.5],
    right: -space[0.5],
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
});
