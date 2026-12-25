import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { Figure } from '@/components/figures';
import { Button, Text } from '@/components/ui';
import { clamp01 } from '@/features/onboarding/stage-math';
import { useT } from '@/lib/i18n/context';
import { layout, space, textStyle } from '@/theme';

import { FOOTER } from './footer';

export interface WelcomeSceneProps {
  /** 0 = Willkommen, 1 = der Stadtplan steht. */
  start: SharedValue<number>;
  /** Abstand zu Statusleiste und Kopfzeile. */
  topSpace: number;
  bottomSpace: number;
  /** Nur ohne Konto: direkt zur Anmeldung. */
  onSignIn?: () => void;
  onStart: () => void;
}

/** Höhe der Figur vom Scheitel bis zur Sohle, gemessen an der Kantenlänge ihrer Zeichnung. */
const REACH = 0.93;
/** So tief stehen die Sohlen unter der Zeichnungsmitte: Die Figur läuft auf dem Knopf. */
const SOLES = 0.03;

/**
 * Erster Eindruck: alles gold wie der Startbildschirm, eine große Zeile und der Kiepenkerl, der
 * über den Knopf läuft. Nach dem Tippen geht er rechts aus dem Bild, dann wird aus der Fläche
 * der Stadtplan.
 */
export function WelcomeScene({
  start,
  topSpace,
  bottomSpace,
  onSignIn,
  onStart,
}: WelcomeSceneProps) {
  const { t } = useT();
  const copy = t.parts.onboarding;
  const { width } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const size = Math.min(width * 0.96, (room - space[5]) / REACH);
  const headline = Math.min(66, width * 0.158);

  const textStyleOut = useAnimatedStyle(() => {
    const away = clamp01(start.get() * 3);
    return { opacity: 1 - away, transform: [{ translateY: -24 * away }] };
  });
  const buttonStyleOut = useAnimatedStyle(() => ({ opacity: 1 - clamp01(start.get() * 4) }));
  const walkStyle = useAnimatedStyle(() => {
    const walk = start.get();
    const swing = Math.sin(walk * Math.PI * 5);
    return {
      transform: [
        { translateX: walk * width * 1.15 },
        { translateY: -Math.abs(swing) * 10 },
        { rotateZ: `${swing * 2.5}deg` },
      ],
    };
  });

  return (
    <View
      style={[StyleSheet.absoluteFill, { paddingTop: topSpace, paddingBottom: bottomSpace }]}
      pointerEvents="box-none"
    >
      <Animated.View style={[styles.text, textStyleOut]}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.1}
          style={[
            textStyle('display'),
            styles.headline,
            { fontSize: headline, lineHeight: headline * 0.95 },
          ]}
        >
          {copy.welcomeTitle}
        </Text>
        <Text variant="body" maxFontSizeMultiplier={1.3} style={styles.body}>
          {copy.welcomeBody}
        </Text>
      </Animated.View>

      <View
        style={styles.room}
        onLayout={(event) => setRoom(event.nativeEvent.layout.height)}
        pointerEvents="none"
      >
        {room > 0 ? (
          <Animated.View style={[styles.figure, { bottom: -size * SOLES }, walkStyle]}>
            <Figure name="kiepe" width={size} plane={false} waveKey={0} />
          </Animated.View>
        ) : null}
      </View>

      <Animated.View style={[styles.footer, buttonStyleOut]}>
        <Button label={copy.start} size="lg" fullWidth haptic onPress={onStart} />
        {onSignIn ? (
          <Button label={copy.signIn} variant="ghost" fullWidth onPress={onSignIn} />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { paddingHorizontal: layout.screenPaddingX, gap: space[3] },
  headline: { letterSpacing: -2.2 },
  body: { maxWidth: 330 },
  room: { flex: 1, alignItems: 'center' },
  figure: { position: 'absolute' },
  footer: {
    minHeight: FOOTER.height,
    gap: FOOTER.gap,
    paddingHorizontal: layout.screenPaddingX,
  },
});
