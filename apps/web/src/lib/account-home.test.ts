import { describe, expect, it } from 'vitest';
import { accountHome, loginDestination } from './account-home';

describe('accountHome', () => {
  it('schickt jedes Konto auf seine Startseite', () => {
    expect(accountHome({ role: 'admin' })).toBe('/admin');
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

describe('loginDestination', () => {
  const admin = { role: 'admin' };
  const partner = { role: 'standort', location: { status: 'approved' } };
  const applicant = { role: 'standort', location: { status: 'pending' } };

  it('führt zurück auf die gewünschte Seite, wenn das Konto sie öffnen darf', () => {
    expect(loginDestination(partner, '/einloesen/abc')).toBe('/einloesen/abc');
    expect(loginDestination(admin, '/admin/nutzer?suche=mia')).toBe('/admin/nutzer?suche=mia');
    expect(loginDestination(admin, '/admin?wochen=4')).toBe('/admin?wochen=4');
  });

  it('führt sonst auf die Startseite des Kontos', () => {
    expect(loginDestination(partner, null)).toBe('/angebote');
    expect(loginDestination(partner, '/admin/nutzer')).toBe('/angebote');
    expect(loginDestination(partner, '/admin')).toBe('/angebote');
    expect(loginDestination(admin, '/angebote')).toBe('/admin');
    expect(loginDestination(admin, '/administration')).toBe('/admin');
    expect(loginDestination(applicant, '/angebote')).toBe('/antrag');
  });

  it('kennt kein Ziel für App-Nutzer', () => {
    expect(loginDestination({ role: 'nutzer' }, '/angebote')).toBeNull();
    expect(loginDestination(null, '/admin')).toBeNull();
  });
});
