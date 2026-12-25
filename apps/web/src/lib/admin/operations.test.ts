import { describe, expect, it } from 'vitest';
import { problemCount, splitPushFailures, type JobStatus, type PushStatus } from './operations';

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

describe('problemCount', () => {
  it('zählt den Versand und jede stehende Aufgabe', () => {
    expect(problemCount({ push: push({ ok: false }), jobs: [job(false), job(true)] })).toBe(2);
  });

  it('wertet eine neue Aufgabe ohne ersten Lauf nicht als Störung', () => {
    expect(problemCount({ push: push(), jobs: [job(null), job(true)] })).toBe(0);
  });
});
