import { X, type LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { useT } from '@/lib/i18n/context';
import { colors, layout, MAX_FONT_SCALE, radius, shadow, space, textStyle } from '@/theme';

import { Text } from './Text';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  ref?: Ref<TextInputInstance>;
  label?: string;
  /** Fehlertext unter dem Feld (z. B. aus der Zod-Validierung). */
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  /** Runde Pillenform, z. B. für die Suche. */
  shape?: 'default' | 'pill';
  /** Mit Schatten statt Rahmen, z. B. schwebend über der Karte. */
  elevated?: boolean;
  /** Zeigt ein „x“ zum Leeren, sobald etwas eingegeben ist. */
  onClear?: () => void;
  /** Eigenes Element am Ende des Felds, z. B. ein Knopf zum Schließen der Suche. */
  trailing?: ReactNode;
  /**
   * Mehrzeiliges Feld für längere Texte, von Anfang an so viele Zeilen hoch. Die Eingabetaste
   * schließt die Tastatur, sonst bliebe der Knopf darunter verdeckt.
   */
  rows?: number;
  /** Kleiner Link rechts neben der Beschriftung, z. B. „Passwort vergessen?“. */
  labelAction?: { label: string; onPress: () => void; disabled?: boolean };
}

const bodyText = textStyle('body');
// Einzeilige Felder ohne lineHeight: iOS setzt den Text sonst an den unteren Rand statt in die Mitte.
const { lineHeight: ROW_HEIGHT = 0, ...bodyTextSingleLine } = bodyText;
const BORDER = 1.5;

export function Input({
  ref,
  label,
  error,
  hint,
  icon: Icon,
  shape = 'default',
  elevated = false,
  onClear,
  trailing,
  rows,
  labelAction,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const { t } = useT();
  const [focused, setFocused] = useState(false);
  // Im nativen Sheet reicht `flex` nicht, lange Texte liefen sonst rechts aus dem Feld.
  const [rowsWidth, setRowsWidth] = useState<number | null>(null);
  const borderColor = error
    ? colors.status.error.solid
    : focused
      ? colors.border.focus
      : 'transparent';
  const showClear = onClear !== undefined && (rest.value ?? '').length > 0;

  return (
    <View style={styles.wrapper}>
      {label ? (
        <View style={styles.labelRow}>
          <Text variant="subhead">{label}</Text>
          {labelAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: labelAction.disabled }}
              disabled={labelAction.disabled}
              onPress={labelAction.onPress}
              hitSlop={LINK_HIT_SLOP}
            >
              <Text variant="subhead" color="secondary" style={styles.link}>
                {labelAction.label}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View
        onLayout={
          rows
            ? (event) =>
                setRowsWidth(
                  event.nativeEvent.layout.width - (styles.field.paddingHorizontal + BORDER) * 2,
                )
            : undefined
        }
        style={[
          styles.field,
          shape === 'pill' ? styles.pill : styles.rounded,
          elevated && styles.elevated,
          rows !== undefined && styles.rowsField,
          focused && styles.focused,
          { borderColor },
        ]}
      >
        {Icon ? <Icon size={20} color={colors.text.tertiary} /> : null}
        <TextInput
          ref={ref}
          multiline={rows !== undefined}
          {...(rows !== undefined && { submitBehavior: 'blurAndSubmit', returnKeyType: 'done' })}
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={colors.text.tertiary}
          selectionColor={colors.accent.strong}
          cursorColor={colors.accent.strong}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            rows ? bodyText : bodyTextSingleLine,
            styles.input,
            rows !== undefined && {
              minHeight: rows * ROW_HEIGHT + space[3] * 2,
              maxWidth: rowsWidth ?? undefined,
              textAlignVertical: 'top',
            },
          ]}
          {...rest}
        />
        {showClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.common.clearInput}
            onPress={onClear}
            hitSlop={12}
            style={styles.clear}
          >
            <X size={14} color={colors.text.inverse} strokeWidth={3} />
          </Pressable>
        ) : null}
        {trailing}
      </View>
      {error ? (
        <Text variant="footnote" style={{ color: colors.status.error.text }}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="footnote" color="tertiary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Die Zeile ist etwa 20 hoch, damit kommt der Link auf die Mindestgröße. */
const LINK_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 } as const;

const styles = StyleSheet.create({
  wrapper: { gap: space[1.5] },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: space[3],
  },
  link: { textDecorationLine: 'underline' },
  field: {
    minHeight: layout.minTouchTarget + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    borderWidth: BORDER,
    backgroundColor: colors.background.muted,
  },
  // Beim Tippen wird aus der ruhigen Fläche ein weißes Feld mit klarem Rand.
  focused: { backgroundColor: colors.surface.default },
  rounded: { borderRadius: radius.input, borderCurve: 'continuous' },
  pill: { borderRadius: radius.button },
  elevated: { backgroundColor: colors.surface.default, boxShadow: shadow.floating },
  input: { flex: 1, color: colors.text.primary, paddingVertical: space[3] },
  // Mehrere Zeilen: Der Text beginnt oben.
  rowsField: { alignItems: 'flex-start' },
  clear: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.text.tertiary,
  },
});
