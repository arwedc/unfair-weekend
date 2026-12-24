import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { LOGO_MARK } from '@/features/brand/logo-mark';
import { colors, displayFont, space } from '@/theme';

import { Text } from '../ui/Text';

export interface LogoMarkProps {
  /** Höhe des Zeichens. Die Breite folgt aus der Zeichnung. */
  size: number;
  color?: string;
}

/** Das K von Kiepn. Nur das Zeichen, ohne Fläche dahinter. */
export function LogoMark({ size, color = colors.text.primary }: LogoMarkProps) {
  const { width, height, shapes } = LOGO_MARK;
  return (
    <Svg
      width={(size * width) / height}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      accessible={false}
    >
      {shapes.map(({ d, fillRule, roundStroke }) => (
        <Path
          key={d}
          d={d}
          fill={color}
          fillRule={fillRule}
          stroke={roundStroke > 0 ? color : 'none'}
          strokeWidth={roundStroke}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

/** Zeichen und Name nebeneinander, z. B. oben auf Bühnen. */
export function Brand({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.brand, style]} accessible accessibilityRole="header">
      <LogoMark size={26} />
      <Text maxFontSizeMultiplier={1.2} style={styles.name}>
        Kiepn
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  name: { fontFamily: displayFont(800), fontSize: 24, lineHeight: 28, letterSpacing: -0.8 },
});
