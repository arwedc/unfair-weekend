'use client';

import { useRouter } from 'next/navigation';
import { Fragment, type ReactNode } from 'react';

/**
 * Baut den Inhalt bei jedem neuen Öffnen der Seite frisch auf.
 *
 * Next hebt besuchte Seiten samt Formulareingaben im Hintergrund auf (`cacheComponents`) und
 * unterscheidet sie nur am Pfad, nicht an `?angebot=…`. Ohne diese Hülle zeigt ein Formular beim
 * nächsten Besuch alte Eingaben und alte Meldungen, obwohl der Server andere Werte liefert, auch
 * nach dem Wechsel auf ein anderes Konto. Mit „Zurück“ im Browser bleiben Eingaben erhalten.
 */
export function FreshOnVisit({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
