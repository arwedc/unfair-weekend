import { Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Figure, type FigureName } from '@/components/figures';
import { colors, layout, space } from '@/theme';

import { Text } from './Text';

export interface PageProps {
  /** Überschrift. Sie steht in der Seite und wandert beim Scrollen in die native Kopfzeile. */
  title?: string;
  /** Ein, zwei Sätze unter der Überschrift. */
  intro?: string;
  /** Figur rechts neben der Überschrift. Sie steht auf der Linie, unter der der Inhalt beginnt. */
  figure?: FigureName;
  children: ReactNode;
  /** Pull-to-Refresh für Stack-Unterseiten. */
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

/** Höhe der nativen Kopfzeile unter der Statusleiste. Auf iOS läuft der Inhalt unter ihr durch. */
export const HEADER_BAR =
  Platform.OS === 'ios' ? (Number.parseInt(Platform.Version, 10) >= 26 ? 54 : 44) : 0;
const FIGURE_WIDTH = 176;
/** Ab dieser Systemschrift braucht der Text die ganze Breite, dann bleibt die Figur weg. */
const FIGURE_MAX_FONT_SCALE = 1.3;

/**
 * Unterseite im Stack (z. B. Einstellungen, Hilfe): große Überschrift in der Schrift der App,
 * einheitlicher Seitenrand, Tastatur schiebt den Inhalt mit. Der native große Titel wird auf iOS 26
 * nicht gezeichnet, deshalb steht die Überschrift im Inhalt.
 */
export function Page({ title, intro, figure, children, refreshControl }: PageProps) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const scene = fontScale <= FIGURE_MAX_FONT_SCALE ? figure : undefined;
  const [titleHeight, setTitleHeight] = useState(0);
  const [collapsed, setCollapsed] = useState(false);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const inset = Platform.OS === 'ios' ? insets.top + HEADER_BAR : 0;
    setCollapsed(event.nativeEvent.contentOffset.y + inset > TOP + titleHeight);
  };

  // Ein einzelnes langes Wort („Nutzungsbedingungen“) wird kleiner statt mitten im Wort zu brechen.
  const oneWord = title !== undefined && !title.includes(' ');

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      onScroll={title ? onScroll : undefined}
      scrollEventThrottle={32}
    >
      {title ? <Stack.Screen options={{ title: collapsed ? title : '' }} /> : null}
      {title ? (
        <View style={[styles.head, scene && styles.stage]}>
          <View style={[styles.headText, scene && styles.stageText]}>
            <Text
              variant="title1"
              accessibilityRole="header"
              numberOfLines={oneWord ? 1 : undefined}
              adjustsFontSizeToFit={oneWord}
              minimumFontScale={0.5}
              onLayout={(event) => setTitleHeight(event.nativeEvent.layout.height)}
            >
              {title}
            </Text>
            {intro ? (
              <Text variant="body" color="secondary">
                {intro}
              </Text>
            ) : null}
          </View>
          {scene ? <Figure name={scene} width={FIGURE_WIDTH} style={styles.figure} /> : null}
        </View>
      ) : null}
      {children}
    </ScrollView>
  );
}

const TOP = space[2];

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.default },
  content: {
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: TOP,
    paddingBottom: space[12],
    gap: space[6],
  },
  head: { flexDirection: 'row', gap: space[2] },
  headText: { flex: 1, gap: space[2] },
  // Die Figur steht auf der Linie, der Inhalt schließt direkt darunter an.
  stage: {
    borderBottomWidth: 2,
    borderBottomColor: colors.text.primary,
    marginBottom: -space[5],
  },
  stageText: { paddingBottom: space[4] },
  figure: { alignSelf: 'flex-end', marginRight: -space[2] },
});
