import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CAPTCHA_TIMEOUT_MS,
  createCaptchaRunner,
  parseCaptchaMessage,
  type CaptchaRun,
} from './captcha-logic';

describe('parseCaptchaMessage', () => {
  it('liest die drei Nachrichten der Seite', () => {
    expect(parseCaptchaMessage('{"type":"token","token":"abc"}')).toEqual({
      type: 'token',
      token: 'abc',
    });
    expect(parseCaptchaMessage('{"type":"interaktion"}')).toEqual({ type: 'interaktion' });
    expect(parseCaptchaMessage('{"type":"fehler"}')).toEqual({ type: 'fehler' });
  });

  it.each(['', 'abc', 'null', '1', '[]', '{}', '{"type":"x"}', '{"type":"token"}'])(
    'übergeht %j',
    (data) => expect(parseCaptchaMessage(data)).toBeNull(),
  );

  it('nimmt kein leeres Ergebnis an', () => {
    expect(parseCaptchaMessage('{"type":"token","token":""}')).toBeNull();
    expect(parseCaptchaMessage('{"type":"token","token":5}')).toBeNull();
  });
});

describe('createCaptchaRunner', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function setup() {
    const shown: (CaptchaRun | null)[] = [];
    return { shown, runner: createCaptchaRunner((run) => shown.push(run)) };
  }

  it('liefert das Ergebnis und räumt die Seite weg', async () => {
    const { shown, runner } = setup();
    const result = runner.start();
    runner.receive('{"type":"token","token":"abc"}');
    await expect(result).resolves.toEqual({ token: 'abc' });
    expect(shown).toEqual([{ id: 1, visible: false }, null]);
  });

  it('zeigt das Kästchen und wartet dann ohne Frist', async () => {
    const { shown, runner } = setup();
    const result = runner.start();
    runner.receive('{"type":"interaktion"}');
    vi.advanceTimersByTime(CAPTCHA_TIMEOUT_MS * 10);
    expect(shown.at(-1)).toEqual({ id: 1, visible: true });
    runner.receive('{"type":"token","token":"abc"}');
    await expect(result).resolves.toEqual({ token: 'abc' });
  });

  it('gibt auf, wenn die Seite nicht antwortet', async () => {
    const { shown, runner } = setup();
    const result = runner.start();
    vi.advanceTimersByTime(CAPTCHA_TIMEOUT_MS);
    await expect(result).resolves.toBe('fehler');
    expect(shown.at(-1)).toBeNull();
  });

  it('meldet Fehler und Abbruch', async () => {
    const { runner } = setup();
    const page = runner.start();
    runner.receive('{"type":"fehler"}');
    await expect(page).resolves.toBe('fehler');
    const network = runner.start();
    runner.fail();
    await expect(network).resolves.toBe('fehler');
    const user = runner.start();
    runner.cancel();
    await expect(user).resolves.toBe('abbruch');
  });

  it('nimmt für jede Prüfung eine neue Seite und bricht eine alte ab', async () => {
    const { shown, runner } = setup();
    const first = runner.start();
    const second = runner.start();
    await expect(first).resolves.toBe('abbruch');
    vi.advanceTimersByTime(CAPTCHA_TIMEOUT_MS - 1);
    runner.receive('{"type":"token","token":"neu"}');
    await expect(second).resolves.toEqual({ token: 'neu' });
    expect(shown).toEqual([{ id: 1, visible: false }, null, { id: 2, visible: false }, null]);
  });

  it('übergeht alles, was nach dem Ende noch kommt', () => {
    const { shown, runner } = setup();
    void runner.start();
    runner.cancel();
    runner.receive('{"type":"interaktion"}');
    runner.fail();
    vi.advanceTimersByTime(CAPTCHA_TIMEOUT_MS);
    expect(shown).toEqual([{ id: 1, visible: false }, null]);
  });
});
