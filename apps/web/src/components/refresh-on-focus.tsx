'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Nicht öfter nachfragen, auch wenn jemand schnell zwischen Fenstern wechselt. */
const MIN_PAUSE_MS = 15_000;

/** Lädt die Daten der Seite neu, wenn jemand zu ihr zurückkommt. So stimmt der Stand ohne Neuladen. */
export function RefreshOnFocus() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < MIN_PAUSE_MS) return;
      last = Date.now();
      router.refresh();
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [router]);
  return null;
}
