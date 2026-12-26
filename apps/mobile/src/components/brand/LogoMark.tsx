import { logoColors, logoMark, logoMarkSmall, logoWordmark } from '@repo/shared/tokens';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

/** Darunter wird das Geflecht der Kiepe zu fein. */
const SMALL = 40;

/** Höhe des Schriftzugs, von der Kappe bis zum Fuß des p. */
const BRAND_HEIGHT = 36;

export interface LogoMarkProps {
  /** Höhe des Zeichens. Die Breite folgt aus der Zeichnung. */
  size: number;
  color: string;
}

/** Das K von Kiepn mit Kappe und Kiepe, einfarbig. Passt damit auf jede Fläche. */
export function LogoMark({ size, color }: LogoMarkProps) {
  const {
    width,
    height,
    letter,
    cap,
    basket,
    weave = '',
  } = size < SMALL ? logoMarkSmall : logoMark;
  return (
    <Svg
      width={(size * width) / height}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      accessible={false}
    >
      <Path d={letter + cap} fill={color} />
      <Path d={basket + weave} fill={color} fillRule="evenodd" />
    </Svg>
  );
}

/** Schriftzug „Kiepn“ oben auf Bühnen. Die sind golden, deshalb ist die Kiepe hier weiß. */
export function Brand({ style }: { style?: StyleProp<ViewStyle> }) {
  const { width, height, letter, cap, basket, weave, letters } = logoWordmark;
  return (
    <View
      style={[styles.brand, style]}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Kiepn"
    >
      <Svg
        width={(BRAND_HEIGHT * width) / height}
        height={BRAND_HEIGHT}
        viewBox={`0 0 ${width} ${height}`}
      >
        <Path d={basket} fill={logoColors.basketOnGold} />
        <Path d={weave} fill={logoColors.weave} />
        <Path d={letter + cap + letters} fill={colors.text.onAccent} fillRule="evenodd" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { justifyContent: 'center' },
});
