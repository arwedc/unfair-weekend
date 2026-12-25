import { Heart } from 'lucide-react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { PressableScale } from '@/components/ui';
import { useSavedPlace } from '@/features/favorites/use-saved-place';
import { useT } from '@/lib/i18n/context';
import { colors, layout } from '@/theme';

export interface FavoriteButtonProps {
  locationId: string;
  /** Name des Anbieters, für Screenreader. */
  name: string;
  style?: StyleProp<ViewStyle>;
}

/** Herz zum Merken eines Orts. Ohne Konto führt es zur Anmeldung. */
export function FavoriteButton({ locationId, name, style }: FavoriteButtonProps) {
  const { t } = useT();
  const { saved, toggle } = useSavedPlace(locationId);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={saved ? t.parts.card.unsave(name) : t.parts.card.save(name)}
      accessibilityState={{ selected: saved }}
      pressedScale={0.85}
      onPress={toggle}
      style={[
        {
          width: layout.minTouchTarget,
          height: layout.minTouchTarget,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Heart
        size={24}
        strokeWidth={2.25}
        color={saved ? colors.spark.solid : colors.text.primary}
        fill={saved ? colors.spark.solid : 'transparent'}
      />
    </PressableScale>
  );
}
