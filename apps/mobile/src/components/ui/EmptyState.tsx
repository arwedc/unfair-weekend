import { StyleSheet, useWindowDimensions, View } from 'react-native';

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

/** Darunter (iPhone SE) rückt alles zusammen, damit der Knopf über der Tab-Leiste bleibt. */
const SMALL_SCREEN = 700;

/** Leer- oder Fehlerzustand: eine Figur erzählt, was los ist, darunter Text und eine Aktion. */
export function EmptyState({
  figure,
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  const small = useWindowDimensions().height < SMALL_SCREEN;
  const tight = compact || small;
  return (
    <View style={[styles.container, tight && styles.tight]}>
      <Figure
        name={figure}
        width={naturalWidth(figure) * (tight ? 0.52 : 0.72)}
        style={[styles.figure, small && styles.close]}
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
    paddingHorizontal: space[4],
    paddingTop: space[10],
    paddingBottom: space[12],
  },
  tight: { paddingTop: space[6], paddingBottom: space[6] },
  // Kopf und Hände ragen über den Rahmen, deshalb Luft nach oben.
  figure: { marginTop: space[6], marginBottom: space[5] },
  close: { marginTop: 0, marginBottom: space[4] },
  message: { maxWidth: 320 },
  action: { marginTop: space[4] },
});
