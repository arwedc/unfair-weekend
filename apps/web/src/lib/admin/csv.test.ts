import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('trennt mit Semikolon und schützt Sonderzeichen', () => {
    expect(
      toCsv([
        ['Nr.', 'Köln; "Süd"'],
        [7, 'mia@example.com'],
      ]),
    ).toBe('\uFEFFNr.;"Köln; ""Süd"""\r\n7;mia@example.com\r\n');
  });

  it('entschärft Formeln', () => {
    expect(toCsv([['=1+1@example.com', '+49', -3]])).toBe("\uFEFF'=1+1@example.com;'+49;-3\r\n");
  });
});
