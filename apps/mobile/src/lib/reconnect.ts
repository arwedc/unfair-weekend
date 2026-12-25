/**
 * Merkt nach einem Verbindungsfehler, wann der Server wieder antwortet.
 *
 * React Native meldet nicht, wenn das Netz zurückkommt. Und vor Ort heißt „verbunden“ oft nicht,
 * dass Anfragen auch durchkommen. Deshalb fragt die App mit einer einzigen kleinen Anfrage nach,
 * in wachsenden Abständen. Erst wenn eine Antwort kommt, wird neu geladen. So springt keine Seite
 * zwischen Laden und Fehler hin und her.
 */

/** Abstand vor dem ersten Versuch. Danach verdoppelt er sich. */
const FIRST_WAIT_MS = 3_000;
const MAX_WAIT_MS = 30_000;

/** So lange muss die Verbindung halten, bevor die Abstände wieder klein anfangen. */
const STABLE_MS = 60_000;

export interface ReconnectOptions {
  /** Kleine Anfrage an den Server. Jede Antwort zählt, nur ein Verbindungsfehler darf werfen. */
  ping: () => Promise<unknown>;
  /** false = App im Hintergrund, dann wird nicht gefragt. */
  isActive: () => boolean;
  /** Der Server antwortet wieder. */
  onBack: () => void;
}

/** Liefert die Funktion, mit der man einen Verbindungsfehler meldet. */
export function createReconnect({ ping, isActive, onBack }: ReconnectOptions): () => void {
  let watching = false;
  let attempts = 0;
  let backAt = -Infinity;

  const wait = () => {
    setTimeout(() => void check(), Math.min(FIRST_WAIT_MS * 2 ** attempts, MAX_WAIT_MS));
  };

  const check = async () => {
    if (isActive()) {
      attempts += 1;
      const answered = await ping().then(
        () => true,
        () => false,
      );
      if (answered) {
        watching = false;
        backAt = Date.now();
        onBack();
        return;
      }
    }
    wait();
  };

  return () => {
    // Fällt das Netz aus, scheitern viele Abfragen auf einmal. Eine Prüfung reicht für alle.
    if (watching) return;
    watching = true;
    if (Date.now() - backAt > STABLE_MS) attempts = 0;
    wait();
  };
}
