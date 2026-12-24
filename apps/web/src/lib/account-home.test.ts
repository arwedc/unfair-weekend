import { describe, expect, it } from 'vitest';
import { accountHome } from './account-home';

describe('accountHome', () => {
  it('schickt jedes Konto auf seine Startseite', () => {
    expect(accountHome({ role: 'admin' })).toMatch(/^\/admin/);
    expect(accountHome({ role: 'standort', location: null })).toBe('/registrieren');
    expect(accountHome({ role: 'standort', location: { status: 'pending' } })).toBe('/antrag');
    expect(accountHome({ role: 'standort', location: { status: 'rejected' } })).toBe('/antrag');
    expect(accountHome({ role: 'standort', location: { status: 'approved' } })).toBe('/angebote');
  });

  it('kennt kein Ziel für App-Nutzer und fehlende Konten', () => {
    expect(accountHome({ role: 'nutzer' })).toBeNull();
    expect(accountHome(null)).toBeNull();
  });
});
