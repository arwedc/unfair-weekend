import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
} from '@expo/ui/community/bottom-sheet';
import { useRef, type ReactNode, type Ref } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import { colors, layout, space } from '@/theme';

import { Text } from './Text';

/** Steuerung von außen: sheetRef.current?.present() / dismiss(). */
export type SheetRef = BottomSheetModal;

export interface SheetProps {
  ref?: Ref<SheetRef>;
  children: ReactNode;
  title?: string;
  /** Kleiner Link rechts neben dem Titel, z. B. „Alles zeigen“. */
  titleAction?: { label: string; onPress: () => void };
  onDismiss?: () => void;
}

/**
 * Bewusst der Rand des Fensters: `useSafeAreaInsets` zählt in den Tabs die Tab-Leiste mit, die das
 * Sheet verdeckt, und ließe unten einen leeren Streifen.
 */
const DEVICE_EDGE = initialWindowMetrics?.insets.bottom ?? 0;
const DEVICE_TOP = initialWindowMetrics?.insets.top ?? 0;
/** So viel Platz braucht das native Sheet über dem Inhalt für den Griff (Android: Material-Standard). */
const HANDLE = Platform.OS === 'ios' ? space[4] : space[12];
/**
 * Luft unter dem Inhalt. iOS hält den Rand des Geräts im nativen Sheet selbst frei, Android nicht.
 * iPhones mit Home-Taste haben keinen Rand, dort braucht es etwas mehr.
 */
const BOTTOM =
  Platform.OS === 'ios' ? (DEVICE_EDGE > 0 ? space[2] : space[5]) : space[4] + DEVICE_EDGE;

/**
 * Bottom Sheet statt Modal (Designvorgabe).
 *
 * Nutzt den Expo-Ersatz für @gorhom/bottom-sheet (gleiche API, aber echte native Sheets
 * und lauffähig in Expo Go). Die Höhe passt sich dem Inhalt an; Hintergrund und
 * Abdunklung kommen vom System. Ist der Inhalt höher als der Bildschirm (große Schrift,
 * kleines Gerät), lässt er sich scrollen. Ein Tipp neben ein Feld schließt die Tastatur.
 */
export function Sheet({ ref, children, title, titleAction, onDismiss }: SheetProps) {
  const { height } = useWindowDimensions();
  const maxHeight = height - DEVICE_TOP - DEVICE_EDGE - HANDLE;
  const scroller = useRef<ScrollViewInstance>(null);

  return (
    <BottomSheetModal
      ref={ref}
      enableDynamicSizing
      enablePanDownToClose
      onDismiss={onDismiss}
      backgroundStyle={styles.background}
    >
      <BottomSheetView>
        <BottomSheetScrollView
          ref={scroller}
          style={{ maxHeight }}
          contentContainerStyle={styles.content}
          alwaysBounceVertical={false}
          keyboardShouldPersistTaps="handled"
          // Zeigt beim Öffnen kurz den Balken, wenn unten noch etwas kommt.
          onContentSizeChange={() => scroller.current?.flashScrollIndicators()}
        >
          {title ? (
            <View style={styles.head}>
              <Text variant="title2" accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
              {titleAction ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={titleAction.onPress}
                  hitSlop={space[3]}
                >
                  <Text variant="subhead" color="secondary" style={styles.link}>
                    {titleAction.label}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {children}
        </BottomSheetScrollView>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  background: { backgroundColor: colors.surface.raised },
  content: {
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: space[8],
    paddingBottom: BOTTOM,
    gap: space[4],
  },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space[4],
  },
  title: { flexShrink: 1 },
  link: { textDecorationLine: 'underline' },
});
