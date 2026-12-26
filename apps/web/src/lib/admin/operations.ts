/** Hintergrundaufgabe der Datenbank (pg_cron). */
export interface JobStatus {
  name: string;
  schedule: string;
  last_run_at: string | null;
  failed_24h: number;
  last_error: string | null;
  /** `false`: gescheitert, überfällig oder ausgeschaltet. `null`: noch nie gelaufen. */
  ok: boolean | null;
}

export interface PushStatus {
  ok: boolean;
  secrets_ready: boolean;
  waiting: number;
  /** Davon seit über 15 Minuten fällig. */
  overdue: number;
  oldest_due_at: string | null;
  last_sent_at: string | null;
  sent_7d: number;
  failed_7d: { error: string; count: number }[];
  http_errors_1h: {
    status_code: number | null;
    error: string | null;
    count: number;
    last_at: string;
  }[];
}

export interface EmailStatus {
  /** Schalter `emails_enabled`. Aus: Es entstehen keine neuen E-Mails. */
  enabled: boolean;
  waiting: number;
  /** Davon seit über 15 Minuten fällig. */
  overdue: number;
  last_sent_at: string | null;
  sent_7d: number;
  /** Auch E-Mails, die noch einmal versucht werden. */
  errors_7d: { error: string; count: number }[];
}

/** Antwort von `get_operating_status`, dazu die von `get_email_status` (siehe docs/BACKEND.md). */
export interface OperatingStatus {
  as_of: string;
  push: PushStatus;
  email: EmailStatus;
  jobs: JobStatus[];
  pending_locations: number;
  reported_reviews: number;
}

/** Gehört zum Alltag: Die Person hat kein Gerät angemeldet oder der Termin war schon vorbei. */
const NORMAL_PUSH_ERRORS: readonly string[] = ['KEIN_GERAET', 'ZU_SPAET'];

/** Nicht zugestellte Nachrichten der letzten 7 Tage, getrennt nach normal und auffällig. */
export function splitPushFailures(push: Pick<PushStatus, 'failed_7d'>): {
  normal: number;
  unusual: PushStatus['failed_7d'];
} {
  const isNormal = ({ error }: { error: string }) => NORMAL_PUSH_ERRORS.includes(error);
  return {
    normal: push.failed_7d.filter(isNormal).reduce((sum, { count }) => sum + count, 0),
    unusual: push.failed_7d.filter((failure) => !isNormal(failure)),
  };
}

/** Was hinter einem Fehlercode von `send-email` steckt (Liste in docs/E-MAILS.md). */
export type EmailErrorCause =
  'access' | 'rejected' | 'limit' | 'service' | 'onlyTo' | 'noAddress' | 'late' | 'gaveUp';

const EMAIL_ERROR_CAUSES: Record<string, EmailErrorCause> = {
  HTTP_401: 'access',
  HTTP_403: 'access',
  HTTP_400: 'rejected',
  HTTP_422: 'rejected',
  HTTP_402: 'limit',
  HTTP_429: 'limit',
  DIENST_NICHT_ERREICHBAR: 'service',
  NICHT_FREIGEGEBEN: 'onlyTo',
  KEINE_ADRESSE: 'noAddress',
  ZU_SPAET: 'late',
  ABGEBROCHEN: 'gaveUp',
};

/** `null`: unbekannt, dann steht nur der Code da. */
export function emailErrorCause(error: string): EmailErrorCause | null {
  return EMAIL_ERROR_CAUSES[error] ?? (/^HTTP_5\d\d$/.test(error) ? 'service' : null);
}

/** Liegt an der einzelnen Adresse oder E-Mail, nicht am Versand. */
const SINGLE_EMAIL_CAUSES: readonly (EmailErrorCause | null)[] = ['onlyTo', 'noAddress', 'late'];

/**
 * Hängt der E-Mail-Versand gerade? Entweder holt niemand die fälligen E-Mails ab, oder sie warten
 * nach einem Fehler auf den nächsten Versuch. Sind alle raus, ist es keine Störung mehr.
 */
export function emailsStuck({ waiting, overdue, errors_7d }: EmailStatus): boolean {
  const failing = errors_7d.some(
    ({ error }) => !SINGLE_EMAIL_CAUSES.includes(emailErrorCause(error)),
  );
  return overdue > 0 || (waiting > 0 && failing);
}

/** Anzahl der Störungen: Push- und E-Mail-Versand und jede Aufgabe, die nicht läuft. */
export function problemCount(status: Pick<OperatingStatus, 'push' | 'email' | 'jobs'>): number {
  return (
    (status.push.ok ? 0 : 1) +
    (emailsStuck(status.email) ? 1 : 0) +
    status.jobs.filter((job) => job.ok === false).length
  );
}
