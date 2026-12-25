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

/** Antwort von `get_operating_status` (siehe docs/BACKEND.md). */
export interface OperatingStatus {
  as_of: string;
  push: PushStatus;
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

/** Anzahl der Störungen: Push-Versand und jede Aufgabe, die nicht läuft. */
export function problemCount(status: Pick<OperatingStatus, 'push' | 'jobs'>): number {
  return (status.push.ok ? 0 : 1) + status.jobs.filter((job) => job.ok === false).length;
}
