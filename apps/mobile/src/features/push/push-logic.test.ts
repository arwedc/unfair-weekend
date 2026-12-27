import { describe, expect, it } from 'vitest';

import { pushPlatform, pushSettings, pushTargetFromData } from './push-logic';

const ID = '3f2b8c1e-9a4d-4c7b-8e21-5d6f7a8b9c0d';

describe('pushTargetFromData', () => {
  it('öffnet bei /angebot/<id> die Angebotsseite', () => {
    expect(pushTargetFromData({ url: `/angebot/${ID}` })).toEqual({
      pathname: '/angebot/[id]',
      params: { id: ID },
    });
  });

  it('öffnet bei /code/<id> den Code', () => {
    expect(pushTargetFromData({ url: `/code/${ID}`, outboxId: 7 })).toEqual({
      pathname: '/code/[id]',
      params: { id: ID },
    });
  });

  it('öffnet bei mehreren neuen Angeboten den Ort oder „Frisch reingekommen“', () => {
    expect(pushTargetFromData({ url: `/standort/${ID}` })).toEqual({
      pathname: '/standort/[id]',
      params: { id: ID },
    });
    expect(pushTargetFromData({ url: '/abschnitt/neu' })).toEqual({
      pathname: '/abschnitt/[key]',
      params: { key: 'neu' },
    });
  });

  it('ignoriert fremde Pfade, kaputte IDs und fehlende Daten', () => {
    expect(pushTargetFromData({ url: `/profil` })).toBeNull();
    expect(pushTargetFromData({ url: `/angebot/123` })).toBeNull();
    expect(pushTargetFromData({ url: `https://example.com/angebot/${ID}` })).toBeNull();
    expect(pushTargetFromData({ url: `/angebot/${ID}/extra` })).toBeNull();
    expect(pushTargetFromData({ url: '/abschnitt/alles' })).toBeNull();
    expect(pushTargetFromData({ url: 42 })).toBeNull();
    expect(pushTargetFromData({})).toBeNull();
    expect(pushTargetFromData(null)).toBeNull();
    expect(pushTargetFromData('text')).toBeNull();
  });
});

describe('pushPlatform', () => {
  it('kennt iOS und Android, sonst null', () => {
    expect(pushPlatform('ios')).toBe('ios');
    expect(pushPlatform('android')).toBe('android');
    expect(pushPlatform('web')).toBeNull();
  });
});

describe('pushSettings', () => {
  const both = { bookings: true, offers: true };

  it('erklärt, warum es in Expo Go nicht geht', () => {
    const state = pushSettings('expo-go', 'granted', both);
    expect(state).toMatchObject({ action: 'none' });
    expect(state).toHaveProperty('detail', expect.stringContaining('Expo Go'));
  });

  it('ohne EAS-Projekt kein Schalter', () => {
    expect(pushSettings('no-project', 'undetermined', both).action).toBe('none');
  });

  it('abgelehnt: führt in die Handy-Einstellungen', () => {
    expect(pushSettings('ok', 'denied', both).action).toBe('settings');
  });

  it('erlaubt: jeder Schalter zeigt seinen eigenen Stand', () => {
    const choices = { bookings: true, offers: false };
    expect(pushSettings('ok', 'granted', choices)).toEqual({ action: 'toggle', choices });
  });

  it('noch nie gefragt: beide aus, weil noch nichts ankommt', () => {
    expect(pushSettings('ok', 'undetermined', both)).toEqual({
      action: 'toggle',
      choices: { bookings: false, offers: false },
    });
  });
});
