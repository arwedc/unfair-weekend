/**
 * Erscheint, wenn eine Seite beim Zeichnen scheitert, statt dass die App abstürzt.
 * Eingebunden im Root-Layout, einmal für jede Seite und einmal für das Layout selbst.
 */
import { router, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, EmptyState } from '@/components/ui';
import { reportError } from '@/lib/error-reports';
import { useT } from '@/lib/i18n/context';
import { colors } from '@/theme';

export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  const { t } = useT();
  useEffect(() => reportError(error), [error]);

  return (
    <View style={styles.screen}>
      <EmptyState
        figure="kabel"
        title={t.common.crash.title}
        message={t.common.crash.text}
        actionLabel={t.common.retry}
        onAction={() => void retry()}
      />
      {/* Manche Seiten haben keine Kopfzeile mit Zurück-Pfeil. */}
      {router.canGoBack() ? (
        <Button label={t.common.back} variant="ghost" onPress={() => router.back()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.default,
  },
});
