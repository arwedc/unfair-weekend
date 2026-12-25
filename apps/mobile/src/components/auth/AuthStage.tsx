import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Brand } from '@/components/brand/LogoMark';
import { Figure, figureHeight } from '@/components/figures';
import { arc, colors, layout, space } from '@/theme';

/** Wer über die Kante schaut. „lugt“ ist flach und lässt der Tastatur Platz. */
const SCENES = {
  crew: { share: 0.72, left: space[2], sink: space[8] },
  post: { share: 0.56, left: space[8], sink: space[8] },
  lugt: { share: 0.54, left: space[6], sink: space[2] },
} as const;

export type AuthScene = keyof typeof SCENES;

export interface AuthStageProps {
  scene: AuthScene;
  /** Platz oben für die Kopfzeile mit Logo und Schließen. */
  topInset: number;
  children: ReactNode;
}

/** Titel und Einleitung bleiben links vom Bogen des Blatts. */
export const INTRO_WIDTH = 312;

/** Gold auch beim Überziehen nach unten. */
const OVERSCROLL = 600;
const BAR = layout.minTouchTarget;

/**
 * Rahmen für Anmeldung und Registrierung: oben die goldene Bühne, davor ein weißes Blatt mit
 * Bogen, das den Inhalt trägt. Die Figuren stehen hinter dem Blatt und schauen über die Kante.
 */
export function AuthStage({ scene, topInset, children }: AuthStageProps) {
  const { width, height } = useWindowDimensions();
  const { share, left, sink } = SCENES[scene];
  // Auf kleinen Geräten kleiner, damit das Formular ohne Scrollen passt.
  const figureWidth = Math.min(width, 430) * share * Math.min(1, height / 800);
  const stand = figureHeight(scene, figureWidth) - sink;

  return (
    <View style={styles.frame}>
      <View style={styles.overscroll} />
      <View style={{ paddingTop: topInset, height: topInset + BAR + stand }}>
        <Brand style={styles.brand} />
        <Figure
          name={scene}
          width={figureWidth}
          plane={false}
          style={[styles.figure, { left, bottom: -sink }]}
        />
      </View>
      <View style={styles.sheet}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flexGrow: 1, backgroundColor: colors.accent.solid },
  overscroll: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -OVERSCROLL,
    height: OVERSCROLL,
    backgroundColor: colors.accent.solid,
  },
  brand: { height: BAR, alignSelf: 'flex-start', marginLeft: layout.screenPaddingX },
  figure: { position: 'absolute' },
  sheet: {
    flexGrow: 1,
    paddingTop: space[8],
    paddingHorizontal: layout.screenPaddingX,
    backgroundColor: colors.background.default,
    borderTopRightRadius: arc.xl,
  },
});
