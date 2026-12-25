import { ArrowRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FadeEdge, PressableScale, Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { colors, displayFont, fonts, layout, radii, shadow, space } from '@/theme';

const HEIGHT = 64;
/** Schrift wächst nur wenig mit, damit Preis und Aktion nebeneinander passen. */
const MAX_SCALE = 1.2;

/** Platz, den der Inhalt unter sich lassen muss, damit die Leiste nichts verdeckt. */
export function buyBarSpace(bottomInset: number): number {
  return HEIGHT + barBottom(bottomInset) + space[8];
}

function barBottom(bottomInset: number): number {
  return Math.max(bottomInset - space[2], space[3]);
}

/** Hält den Inhalt der Leiste unten fest, mit weichem Verlauf dahinter. */
function Dock({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const bottom = barBottom(insets.bottom);
  return (
    <View style={[styles.dock, { paddingBottom: bottom }]} pointerEvents="box-none">
      <FadeEdge edge="bottom" style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

export interface PriceButtonProps {
  /** Links auf Gold: der Preis oder der eigene Code. */
  lead: string;
  /** Alter Preis, durchgestrichen. */
  was?: string;
  /** Rechts auf Tinte: was passiert, z. B. „Code holen“. */
  label: string;
  /** Für Screenreader, z. B. „Code holen, 29 € statt 69 €“. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/**
 * Das Preisschild als Knopf: gleiche Form wie auf den Fotos, nur groß. Links steht der Preis auf
 * Gold, rechts die Aktion auf Tinte. Die ganze Fläche ist antippbar.
 */
export function PriceButton({
  lead,
  was,
  label,
  accessibilityLabel,
  accessibilityHint,
  loading = false,
  disabled = false,
  onPress,
}: PriceButtonProps) {
  const inactive = loading || disabled;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      pressedScale={0.98}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={[styles.bar, disabled && styles.disabled]}
    >
      <View style={styles.lead}>
        <Text maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={styles.price}>
          {lead}
        </Text>
        {was ? (
          <Text maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={styles.was}>
            {was}
          </Text>
        ) : null}
      </View>
      <View style={styles.action}>
        {loading ? (
          <ActivityIndicator color={colors.text.inverse} />
        ) : (
          <>
            <Text
              variant="headline"
              maxFontSizeMultiplier={MAX_SCALE}
              numberOfLines={1}
              style={styles.actionLabel}
            >
              {label}
            </Text>
            <ArrowRight size={20} strokeWidth={2.5} color={colors.text.inverse} />
          </>
        )}
      </View>
    </PressableScale>
  );
}

/** Das Preisschild unten auf der Angebotsseite, immer im Blick. */
export function BuyBar(props: PriceButtonProps) {
  return (
    <Dock>
      <PriceButton {...props} />
    </Dock>
  );
}

/** Gleicher Platz, wenn gerade nichts geht, z. B. „Leider ausgebucht“. */
export function BuyBarNotice({ children }: { children: string }) {
  return (
    <Dock>
      <View style={[styles.bar, styles.notice]} accessible>
        <Text variant="callout" align="center" maxFontSizeMultiplier={MAX_SCALE}>
          {children}
        </Text>
      </View>
    </Dock>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: space[8],
  },
  bar: {
    minHeight: HEIGHT,
    flexDirection: 'row',
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.background.inverse,
    boxShadow: shadow.floating,
  },
  disabled: { opacity: 0.45 },
  lead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[5],
    backgroundColor: colors.accent.solid,
  },
  price: {
    fontFamily: displayFont(800),
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.6,
    color: colors.accent.onSolid,
    fontVariant: ['tabular-nums'],
  },
  was: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    color: colors.accent.onSolid,
    opacity: 0.72,
    textDecorationLine: 'line-through',
  },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
  },
  actionLabel: { flexShrink: 1, color: colors.text.inverse },
  notice: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[4],
    backgroundColor: colors.background.muted,
    boxShadow: undefined,
  },
});
