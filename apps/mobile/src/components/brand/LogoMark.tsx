import { logoColors, logoMark, logoWordmark } from '@repo/shared/tokens';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

/** Höhe des Schriftzugs, vom i-Punkt bis zum Fuß des p. */
const BRAND_HEIGHT = 32;

export interface LogoMarkProps {
  /** Höhe des Zeichens. Die Breite folgt aus der Zeichnung. */
  size: number;
  color: string;
}

/** Das h als offene Tür, durch die jemand hineingeht, einfarbig. Passt damit auf jede Fläche. */
export function LogoMark({ size, color }: LogoMarkProps) {
  const { width, height, solid } = logoMark;
  return (
    <Svg
      width={(size * width) / height}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      accessible={false}
    >
      <Path d={solid} fill={color} />
    </Svg>
  );
}

/** Schriftzug „hereinspaziert“ oben auf goldenen Bühnen. */
export function Brand({ style }: { style?: StyleProp<ViewStyle> }) {
  const { width, height, door, wall, person } = logoWordmark;
  return (
    <View
      style={[styles.brand, style]}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Hereinspaziert"
    >
      <Svg
        width={(BRAND_HEIGHT * width) / height}
        height={BRAND_HEIGHT}
        viewBox={`0 0 ${width} ${height}`}
      >
        <Path d={door} fill={logoColors.door} />
        <Path d={wall} fill={colors.text.onAccent} />
        <Path d={person} fill={logoColors.person} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { justifyContent: 'center' },
});
