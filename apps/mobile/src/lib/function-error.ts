/** Antwort einer Edge Function bei Fehlern: `{ error: { code, message } }`. */
export interface FunctionErrorBody {
  error?: { code?: string; message?: string };
}

/**
 * Liest den Fehlercode aus der Antwort, die supabase-js als `context` mitgibt. `instanceof Response`
 * taugt dafür nicht: Expo liefert eine eigene Klasse, dann ginge der Code verloren.
 */
export async function readFunctionError(context: unknown): Promise<FunctionErrorBody | null> {
  if (typeof context !== 'object' || context === null) return null;
  const response = context as { json?: unknown };
  if (typeof response.json !== 'function') return null;
  try {
    const body: unknown = await (response as { json: () => Promise<unknown> }).json();
    return typeof body === 'object' && body !== null ? body : null;
  } catch {
    return null;
  }
}
