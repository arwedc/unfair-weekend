/**
 * Reine Logik für Push-Benachrichtigungen: Ziel eines Taps, Plattform und der Text im Profil.
 * Ohne React und ohne native Module, damit sie sich testen lässt.
 */
import type { PushPlatform } from '@repo/shared';
import { DEFAULT_LOCALE, type Locale } from '@repo/shared/i18n';

import { getMessages } from '../../lib/i18n/messages';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Wohin ein Tap auf die Benachrichtigung führt. Passt zu `data.url` aus der Edge Function send-push. */
export type PushTarget =
  | { pathname: '/angebot/[id]' | '/standort/[id]' | '/code/[id]'; params: { id: string } }
  | { pathname: '/abschnitt/[key]'; params: { key: 'neu' } };

/**
 * Liest das Ziel aus `data.url`: „/angebot/<uuid>“, „/standort/<uuid>“, „/code/<uuid>“ oder
 * „/abschnitt/neu“. Alles andere wird ignoriert, damit ein Push die App nicht auf beliebige
 * Seiten schickt.
 */
export function pushTargetFromData(data: unknown): PushTarget | null {
  if (typeof data !== 'object' || data === null) return null;
  const url = (data as { url?: unknown }).url;
  if (typeof url !== 'string') return null;
  if (url.trim() === '/abschnitt/neu') {
    return { pathname: '/abschnitt/[key]', params: { key: 'neu' } };
  }
  const match = /^\/(angebot|standort|code)\/([^/?#]+)$/.exec(url.trim());
  const kind = match?.[1] as 'angebot' | 'standort' | 'code' | undefined;
  const id = match?.[2];
  if (!kind || !id || !UUID.test(id)) return null;
  return { pathname: `/${kind}/[id]`, params: { id } };
}

/** Plattform für `register_push_token`. Web bekommt in der App keine Pushes. */
export function pushPlatform(os: string): Extract<PushPlatform, 'ios' | 'android'> | null {
  if (os === 'ios') return 'ios';
  if (os === 'android') return 'android';
  return null;
}

/** Kann dieses Gerät überhaupt Pushes bekommen? */
export type PushAvailability =
  | 'ok'
  /** Expo Go kann keine Push-Nachrichten empfangen (nur Development- oder Store-Build). */
  | 'expo-go'
  /** Simulator oder Emulator ohne Push-Dienst. */
  | 'simulator'
  /** Build ohne EAS-Projekt-ID (`eas init` fehlt noch). */
  | 'no-project'
  | 'web';

export type PushPermission = 'granted' | 'denied' | 'undetermined';

/**
 * Zwei Schalter. Über neue Angebote zu schreiben ist Werbung und braucht eine eigene
 * Einwilligung, deshalb ist das am Anfang aus.
 */
export type PushKind = 'bookings' | 'offers';
export type PushChoices = Record<PushKind, boolean>;

export type PushSettings =
  /** Geht (noch) nicht, `detail` sagt warum. Bei `settings` hilft ein Tipp in die Handy-Einstellungen. */
  { action: 'settings' | 'none'; detail: string } | { action: 'toggle'; choices: PushChoices };

/** Stand der Benachrichtigungen in den Einstellungen. */
export function pushSettings(
  availability: PushAvailability,
  permission: PushPermission,
  choices: PushChoices,
  locale: Locale = DEFAULT_LOCALE,
): PushSettings {
  const m = getMessages(locale).logic.push;
  switch (availability) {
    case 'expo-go':
      return { action: 'none', detail: m.expoGo };
    case 'simulator':
      return { action: 'none', detail: m.simulator };
    case 'no-project':
      return { action: 'none', detail: m.noProject };
    case 'web':
      return { action: 'none', detail: m.web };
    case 'ok':
      break;
  }
  if (permission === 'denied') return { action: 'settings', detail: m.denied };
  // Solange das Handy nicht gefragt hat, kommt nichts an. Dann stehen beide auf „aus“.
  const allowed = permission === 'granted';
  return {
    action: 'toggle',
    choices: { bookings: allowed && choices.bookings, offers: allowed && choices.offers },
  };
}
