import { errorMessage, isOffline } from '@/lib/api-error';
import { useT } from '@/lib/i18n/context';

import { EmptyState } from './EmptyState';

export interface LoadErrorProps {
  error: unknown;
  onRetry: () => void;
  /** Kleinere Figur, wenn nur ein Teil des Bildschirms fehlt. */
  compact?: boolean;
}

/** Daten nicht geladen: sagt, ob das Netz fehlt, und bietet den nächsten Versuch an. */
export function LoadError({ error, onRetry, compact }: LoadErrorProps) {
  const { t } = useT();
  return (
    <EmptyState
      compact={compact}
      figure="kabel"
      title={isOffline(error) ? t.common.noNetwork : t.common.failed}
      message={error ? errorMessage(error) : undefined}
      actionLabel={t.common.retry}
      onAction={onRetry}
    />
  );
}
