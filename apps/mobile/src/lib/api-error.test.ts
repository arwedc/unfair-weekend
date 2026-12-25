import { describe, expect, it, vi } from 'vitest';

import { errorMessage, isOffline, toApiError } from './api-error';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));

describe('toApiError', () => {
  it('erkennt Verbindungsfehler', () => {
    // Texte von React Native, Expo und dem Browser
    for (const message of [
      'TypeError: Network request failed',
      'Error: fetch failed: The Internet connection appears to be offline.',
      'Error: fetch failed: The operation was aborted.',
      'TypeError: Failed to fetch',
    ]) {
      expect(isOffline(toApiError({ message }))).toBe(true);
    }
  });

  it('erkennt eine Verbindung, die mitten in der Antwort abreißt', () => {
    // So meldet supabase-js einen Fehler, zu dem es keine Antwort vom Server gibt.
    const error = { message: 'Error: The network connection was lost.', details: '', code: '' };
    expect(isOffline(toApiError(error))).toBe(true);
  });

  it('hält fachliche Fehler nicht für ein Netzproblem', () => {
    const soldOut = toApiError({ message: 'AUSGEBUCHT', details: null, code: 'P0001' });
    expect(soldOut.code).toBe('AUSGEBUCHT');
    expect(isOffline(soldOut)).toBe(false);

    const timeout = { message: 'canceling statement due to statement timeout', code: '57014' };
    expect(isOffline(toApiError(timeout))).toBe(false);
    // Fehler ohne Feld „code“, z. B. aus der Anmeldung
    expect(isOffline(toApiError({ message: 'Invalid login credentials' }))).toBe(false);
  });

  it('zeigt nie einen rohen Fehlertext', () => {
    expect(errorMessage(new Error('relation "x" does not exist'))).not.toContain('relation');
  });
});
