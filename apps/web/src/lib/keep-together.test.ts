import { describe, expect, it } from 'vitest';
import { keepTogether } from './keep-together';

describe('keepTogether', () => {
  it('verbindet Beginn und Ende einer Uhrzeit', () => {
    expect(keepTogether('Fr., 24.10., 19:00–22:00')).toBe('Fr., 24.10., 19:00\u2060–\u206022:00');
  });

  it('verbindet PLZ und Ort', () => {
    expect(keepTogether('Hafenweg 14, 48155 Münster')).toBe('Hafenweg 14, 48155\u00a0Münster');
  });

  it('lässt einen Zeitraum mit Leerzeichen umbrechen', () => {
    expect(keepTogether('24.12. – 29.12.')).toBe('24.12. – 29.12.');
  });
});
