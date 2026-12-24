import { StyleSheet, View } from 'react-native';

import { Figure, naturalWidth, type FigureName } from '@/components/figures';
import { space } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  /** Szene, die den Zustand erzählt, z. B. „ausguck“ (nichts gefunden) oder „kabel“ (offline). */
  figure: FigureName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Kleinere Figur, wenn der Zustand nur einen Teil des Bildschirms füllt. */
  compact?: boolean;
}

/** Leer- oder Fehlerzustand: eine Figur erzählt, was los ist, darunter Text und eine Aktion. */
export function EmptyState({
  figure,
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Figure
        name={figure}
        width={naturalWidth(figure) * (compact ? 0.52 : 0.72)}
        style={styles.figure}
      />
      <Text variant="title2" align="center" accessibilityRole="header">
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="secondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[8],
    paddingTop: space[10],
    paddingBottom: space[12],
  },
  compact: { paddingTop: space[6], paddingBottom: space[6] },
  // Kopf und Hände ragen über den Rahmen, deshalb Luft nach oben.
  figure: { marginTop: space[6], marginBottom: space[5] },
  message: { maxWidth: 320 },
  action: { marginTop: space[4] },
});
