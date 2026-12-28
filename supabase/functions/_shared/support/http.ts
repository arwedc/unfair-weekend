/** Antworten der Support-Functions, in derselben Form wie bei geocode und stripe-*. */

export function fail(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

/** Fehler aus einem RPC weiterreichen. Die Codes stehen in RPC_ERROR_MESSAGES (@repo/shared). */
export function rpcFail(
  error: { code?: string; message: string; details?: string | null } | null,
): Response {
  if (error?.code === 'P0001') return fail(409, error.message, error.details || error.message);
  console.error('RPC-Fehler', error?.code, error?.message ?? 'keine Antwort');
  return fail(500, 'UNBEKANNT', 'Etwas ist schiefgelaufen. Bitte versuche es erneut.');
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}
