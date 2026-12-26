import { describe, expect, it } from 'vitest';
import {
  emailErrorCause,
  emailsStuck,
  problemCount,
  splitPushFailures,
  type EmailStatus,
  type JobStatus,
  type PushStatus,
} from './operations';

const push = (values: Partial<PushStatus> = {}): PushStatus => ({
  ok: true,
  secrets_ready: true,
  waiting: 0,
  overdue: 0,
  oldest_due_at: null,
  last_sent_at: null,
  sent_7d: 0,
  failed_7d: [],
  http_errors_1h: [],
  ...values,
});

const email = (values: Partial<EmailStatus> = {}): EmailStatus => ({
  enabled: true,
  waiting: 0,
  overdue: 0,
  last_sent_at: null,
  sent_7d: 0,
  errors_7d: [],
  ...values,
});

const job = (ok: boolean | null): JobStatus => ({
  name: 'unfair-cleanup',
  schedule: '30 2 * * *',
  last_run_at: null,
  failed_24h: 0,
  last_error: null,
  ok,
});

describe('splitPushFailures', () => {
  it('trennt den Alltag von echten Fehlern', () => {
    const failed_7d = [
      { error: 'KEIN_GERAET', count: 3 },
      { error: 'HTTP_500', count: 2 },
      { error: 'ZU_SPAET', count: 1 },
    ];
    expect(splitPushFailures(push({ failed_7d }))).toEqual({
      normal: 4,
      unusual: [{ error: 'HTTP_500', count: 2 }],
    });
  });
});

describe('emailErrorCause', () => {
  it('fasst Antworten des Versanddienstes zusammen', () => {
    expect(emailErrorCause('HTTP_401')).toBe('access');
    expect(emailErrorCause('HTTP_429')).toBe('limit');
    expect(emailErrorCause('HTTP_503')).toBe('service');
  });

  it('lässt unbekannte Codes stehen', () => {
    expect(emailErrorCause('HTTP_418')).toBeNull();
    expect(emailErrorCause('PAYLOAD_UNVOLLSTAENDIG')).toBeNull();
  });
});

describe('emailsStuck', () => {
  it('meldet E-Mails, die niemand abholt', () => {
    expect(emailsStuck(email({ waiting: 2, overdue: 1 }))).toBe(true);
  });

  it('meldet E-Mails, die nach einem Fehler warten', () => {
    expect(emailsStuck(email({ waiting: 1, errors_7d: [{ error: 'HTTP_401', count: 1 }] }))).toBe(
      true,
    );
  });

  it('gibt Ruhe, sobald alles raus ist', () => {
    expect(emailsStuck(email({ errors_7d: [{ error: 'HTTP_401', count: 4 }] }))).toBe(false);
  });

  it('wertet Fehler einzelner Adressen nicht als Störung', () => {
    const errors_7d = [
      { error: 'KEINE_ADRESSE', count: 2 },
      { error: 'NICHT_FREIGEGEBEN', count: 5 },
      { error: 'ZU_SPAET', count: 1 },
    ];
    expect(emailsStuck(email({ waiting: 3, errors_7d }))).toBe(false);
  });
});

describe('problemCount', () => {
  it('zählt den Versand und jede stehende Aufgabe', () => {
    expect(
      problemCount({
        push: push({ ok: false }),
        email: email({ waiting: 1, overdue: 1 }),
        jobs: [job(false), job(true)],
      }),
    ).toBe(3);
  });

  it('wertet eine neue Aufgabe ohne ersten Lauf nicht als Störung', () => {
    expect(problemCount({ push: push(), email: email(), jobs: [job(null), job(true)] })).toBe(0);
  });

  it('wertet ausgeschaltete E-Mails nicht als Störung', () => {
    expect(problemCount({ push: push(), email: email({ enabled: false }), jobs: [] })).toBe(0);
  });
});
