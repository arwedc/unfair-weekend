import { useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { PressableScale } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useFavoriteLocationIds, useToggleFavoriteLocation } from '@/features/favorites/queries';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, layout, space } from '@/theme';

export interface OfferHeartProps {
  /** Standort des Angebots: gemerkt wird der Ort, wie mit dem Herz auf der Standortseite. */
  locationId: string;
  /** Name des Orts, für Screenreader. */
  name: string;
}

/**
 * Herz in der ausgesparten Ecke des Fotos (Bogen oben rechts): den Ort des Angebots merken.
 * Weil es neben dem Foto auf Weiß steht, braucht es keinen Kreis dahinter. Dasselbe Herz wie auf
 * der Standortseite, der Ort erscheint in den Favoriten. Ohne Konto geht es zur Anmeldung.
 */
export function OfferHeart({ locationId, name }: OfferHeartProps) {
  const router = useRouter();
  const { userId } = useAuth();
  const { t } = useT();
  const { data: ids } = useFavoriteLocationIds();
  const toggle = useToggleFavoriteLocation();
  const saved = ids?.includes(locationId) ?? false;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={saved ? t.parts.card.unsave(name) : t.parts.card.save(name)}
      accessibilityState={{ selected: saved }}
      pressedScale={0.85}
      onPress={() => {
        if (userId === null) {
          router.push('/anmelden');
          return;
        }
        haptics.tap();
        toggle.mutate({ item: locationId, favorite: !saved });
      }}
      style={styles.button}
    >
      <Heart
        size={23}
        strokeWidth={2.25}
        color={saved ? colors.spark.solid : colors.text.primary}
        fill={saved ? colors.spark.solid : 'transparent'}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  // Das Icon sitzt ganz außen in der Ecke, die Tippfläche reicht nach innen aufs Foto.
  button: {
    position: 'absolute',
    top: -space[0.5],
    right: -space[0.5],
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'flex-end',
  },
});
