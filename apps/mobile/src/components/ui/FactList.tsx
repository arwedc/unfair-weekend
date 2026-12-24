import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, space } from '@/theme';

import { Text } from './Text';

export interface Fact {
  /** Kurzes Wort links, z. B. „Wann“. */
  label: string;
  value: string;
  /** Leise Zeile darunter. */
  note?: string;
  /** Koralle für das, was drängt, z. B. „Nur noch 2 Plätze“. */
  urgent?: boolean;
}

export interface FactListProps {
  facts: readonly Fact[];
  style?: StyleProp<ViewStyle>;
}

/** Fakten als ruhige Tabelle wie auf einer Eintrittskarte: links das Wort, rechts die Angabe. */
export function FactList({ facts, style }: FactListProps) {
  return (
    <View style={style}>
      {facts.map((fact, index) => (
        <View key={fact.label} accessible style={[styles.row, index > 0 && styles.divider]}>
          <Text variant="subhead" color="tertiary" style={styles.label}>
            {fact.label}
          </Text>
          <View style={styles.value}>
            <Text
              variant="bodyStrong"
              style={fact.urgent ? { color: colors.spark.text } : undefined}
            >
              {fact.value}
            </Text>
            {fact.note ? (
              <Text variant="footnote" color="tertiary">
                {fact.note}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const LABEL_WIDTH = 96;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: space[3], paddingVertical: space[3] },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.strong },
  label: { width: LABEL_WIDTH },
  value: { flex: 1, gap: space[0.5] },
});
