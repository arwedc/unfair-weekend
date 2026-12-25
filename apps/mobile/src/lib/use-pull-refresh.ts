import { useState } from 'react';

import { haptics } from './haptics';

/**
 * Ziehen zum Aktualisieren. Das Rad dreht sich nur, wenn jemand gezogen hat: Mit `isRefetching` aus
 * TanStack Query erschiene es bei jedem Nachladen im Hintergrund, und der Inhalt würde springen.
 */
export function usePullRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    haptics.selection();
    setRefreshing(true);
    void refetch().finally(() => setRefreshing(false));
  };
  return { refreshing, onRefresh };
}
