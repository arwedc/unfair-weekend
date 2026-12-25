import { describe, expect, it } from 'vitest';
import { formatShortCodeInput } from './short-code';

describe('formatShortCodeInput', () => {
  it('setzt Großbuchstaben und Bindestrich', () => {
    expect(formatShortCodeInput('k7q')).toBe('K7Q');
    expect(formatShortCodeInput('k7q4')).toBe('K7Q-4');
    expect(formatShortCodeInput('k7q 4mx')).toBe('K7Q-4MX');
  });

  it('lässt den Bindestrich beim Löschen wieder verschwinden', () => {
    expect(formatShortCodeInput('K7Q-')).toBe('K7Q');
  });

  it('verändert eingefügte Links und Token nicht', () => {
    const link = 'https://example.com/einloesen/aB3_xYz9';
    expect(formatShortCodeInput(link)).toBe(link);
  });
});
