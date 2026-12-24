/**
 * Verfolgt, wer angemeldet ist. Ohne React, damit sich die Reihenfolge der Meldungen testen lässt.
 */
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

export interface SessionSource {
  /** Meldungen von Supabase (`onAuthStateChange`). Liefert die Funktion zum Abmelden. */
  subscribe: (listener: (event: AuthChangeEvent, session: Session | null) => void) => () => void;
  /** Die Session aus dem Speicher des Geräts, ohne sie zu erneuern. Wirft nie. */
  loadStored: () => Promise<Session | null>;
}

export interface SessionListener {
  /** null = nicht angemeldet */
  onSession: (session: Session | null) => void;
  onSignedOut: () => void;
}

export function watchSession(source: SessionSource, listener: SessionListener): () => void {
  // Zählt die Meldungen, damit ein spätes Lesen des Speichers nichts Neueres überschreibt.
  let latest = 0;
  let stopped = false;

  // Ohne Netz versucht Supabase fast 30 Sekunden lang, eine abgelaufene Session zu erneuern.
  // So lange soll niemand warten, der gerade seinen Code zeigen will.
  void source.loadStored().then((stored) => {
    if (!stopped && latest === 0 && stored) listener.onSession(stored);
  });

  // Zu Beginn kommt INITIAL_SESSION mit der gespeicherten Session (oder null).
  const unsubscribe = source.subscribe((event, session) => {
    const current = ++latest;
    if (event === 'INITIAL_SESSION' && !session) {
      // Heißt nicht unbedingt „abgemeldet“: Kam nur das Netz dazwischen, liegt die Session
      // noch im Speicher. Hat der Server sie abgelehnt, ist sie dort schon gelöscht.
      void source.loadStored().then((stored) => {
        if (!stopped && latest === current) listener.onSession(stored);
      });
      return;
    }
    listener.onSession(session);
    if (event === 'SIGNED_OUT') listener.onSignedOut();
  });

  return () => {
    stopped = true;
    unsubscribe();
  };
}
