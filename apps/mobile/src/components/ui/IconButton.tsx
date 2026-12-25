import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout, radii, shadow } from '@/theme';

import { PressableScale } from './PressableScale';

export interface IconButtonProps {
  icon: LucideIcon;
  /** Pflicht: Icons allein sagen Screenreadern nichts. */
  accessibilityLabel: string;
  onPress?: () => void;
  /**
   * „floating“ = weißer Kreis mit Schatten, z. B. über Fotos oder der Karte.
   * „quiet“ = blass, für Nebensachen in Listen, z. B. „Melden“.
   */
  variant?: 'floating' | 'plain' | 'quiet';
  /** Größer für schmale Zeichen, z. B. den Pfeil zurück. Standard: 22. */
  iconSize?: number;
  /** Aktiv, z. B. Herz gefüllt. */
  active?: boolean;
  /** Zeigt statt des Icons ein Ladesymbol, z. B. während der Ortung. */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Runder Icon-Knopf in Mindestgröße für Touch-Flächen. */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  variant = 'floating',
  iconSize = 22,
  active = false,
  loading = false,
  style,
}: IconButtonProps) {
  const color = active
    ? colors.accent.strong
    : variant === 'quiet'
      ? colors.text.tertiary
      : colors.text.primary;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, busy: loading }}
      onPress={onPress}
      hitSlop={6}
      pressedScale={0.92}
      style={[styles.base, variant === 'floating' && styles.floating, style]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.accent.strong} />
      ) : (
        <Icon
          size={iconSize}
          color={color}
          fill={active ? colors.accent.solid : 'none'}
          strokeWidth={2.25}
        />
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floating: { backgroundColor: colors.surface.raised, boxShadow: shadow.floating },
});
