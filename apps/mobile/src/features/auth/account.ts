/**
 * Das eigene Konto, so wie `get_my_account` es liefert (jsonb).
 * Reine Logik ohne React und ohne Netzwerk, damit sie sich testen lässt.
 */
import { formatDate, OFFER_CATEGORIES, type OfferCategory } from '@repo/shared';
import { DEFAULT_LOCALE, translateValidationMessage, type Locale } from '@repo/shared/i18n';
import type { Session } from '@supabase/supabase-js';

import { getMessages } from '../../lib/i18n/messages';

export interface Account {
  userId: string;
  role: 'nutzer' | 'standort' | 'admin';
  age: number | null;
  interests: OfferCategory[];
  firstName: string;
  lastName: string;
  /** Vor- und Nachname sind gesetzt. Ohne das gibt es keinen Code (`PROFIL_UNVOLLSTAENDIG`). */
  profileComplete: boolean;
  noShowCount: number;
  /** Ende der Sperre nach zu vielen No-Shows, sonst null. */
  blockedUntil: string | null;
  isBlocked: boolean;
  /** Profilbild im privaten Bucket `avatars` (<user_id>/<datei>), sonst null. */
  avatarPath: string | null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Liest die Antwort von `get_my_account`. Liefert null, wenn sie nicht wie erwartet aussieht. */
export function parseAccount(json: unknown): Account | null {
  if (typeof json !== 'object' || json === null) return null;
  const raw = json as Record<string, unknown>;
  const userId = text(raw.user_id);
  const role = raw.role;
  if (!userId || (role !== 'nutzer' && role !== 'standort' && role !== 'admin')) return null;
  return {
    userId,
    role,
    age: typeof raw.age === 'number' ? raw.age : null,
    interests: Array.isArray(raw.interests)
      ? raw.interests.filter((value): value is OfferCategory =>
          OFFER_CATEGORIES.includes(value as OfferCategory),
        )
      : [],
    firstName: text(raw.first_name),
    lastName: text(raw.last_name),
    profileComplete: raw.profile_complete === true,
    noShowCount: typeof raw.no_show_count === 'number' ? raw.no_show_count : 0,
    blockedUntil: typeof raw.blocked_until === 'string' ? raw.blocked_until : null,
    isBlocked: raw.is_blocked === true,
    avatarPath:
      typeof raw.avatar_path === 'string' && raw.avatar_path !== '' ? raw.avatar_path : null,
  };
}

export function fullName(account: Pick<Account, 'firstName' | 'lastName'>): string {
  return `${account.firstName} ${account.lastName}`.trim();
}

/** Hinweis für gesperrte Nutzer, mit dem Enddatum der Sperre. Sonst null. */
export function blockedNotice(
  account: Pick<Account, 'isBlocked' | 'blockedUntil'>,
  locale: Locale = DEFAULT_LOCALE,
): string | null {
  if (!account.isBlocked) return null;
  const until = account.blockedUntil
    ? formatDate(account.blockedUntil, { withYear: true, locale })
    : null;
  return getMessages(locale).logic.blocked(until);
}

/** Erste Meldung eines fehlgeschlagenen Zod-Checks in der gewählten Sprache. */
export function firstIssueMessage(
  error: { issues: { message: string }[] },
  locale: Locale,
  fallback: string,
): string {
  const message = error.issues[0]?.message;
  return message ? translateValidationMessage(message, locale) : fallback;
}

/** Code aus der E-Mail, so wie man ihn abtippt oder einfügt („123 456“ → „123456“). */
export function cleanEmailCode(input: string): string {
  return input.replace(/\s+/g, '');
}

/** Beim Anfordern eines Codes gibt es diese Fehler nur, wenn zu der Adresse ein Konto existiert. */
const ONLY_FOR_EXISTING_ACCOUNTS: readonly string[] = [
  'over_email_send_rate_limit',
  'email_address_not_authorized',
  'email_address_invalid',
];

/**
 * Verrät dieser Fehler, dass es das Konto gibt? Bei unbekannten Adressen meldet Supabase immer
 * Erfolg. Wer solche Fehler anzeigt, macht abfragbar, wer hier registriert ist.
 */
export function revealsAccount(code: string | null | undefined): boolean {
  return ONLY_FOR_EXISTING_ACCOUNTS.includes(code ?? '');
}

/** Zerlegt einen vollen Namen (z. B. von Apple) grob in Vor- und Nachname. */
export function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0] ?? '', lastName: '' };
  return { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1] ?? '' };
}

/**
 * Session, wie sie im Speicher des Geräts liegt. Prüft nur den Aufbau, nicht, ob sie noch gilt:
 * Das weiß allein der Server. Liefert null, wenn nichts Brauchbares da ist.
 */
export function parseStoredSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Partial<Session> | null;
    const complete =
      typeof session?.access_token === 'string' &&
      typeof session.refresh_token === 'string' &&
      typeof session.user?.id === 'string';
    return complete ? (session as Session) : null;
  } catch {
    return null;
  }
}

/**
 * Rücksprungadresse, die Supabase Auth auch annimmt. Supabase lehnt Adressen ab, deren Host
 * eine IP ist (außer 127.0.0.1 und ::1), egal was in „Redirect URLs“ steht, und leitet dann
 * auf die Site URL (localhost) um. Expo Go im WLAN liefert aber genau so eine Adresse
 * (exp://192.168.…:8081/--/auth/callback). Dann nehmen wir das App-Schema
 * (unfairweekend://auth/callback). Auf iOS fängt das Login-Fenster diesen Rücksprung auch
 * in Expo Go selbst ab.
 */
export function supabaseSafeRedirectUrl(linkingUrl: string, scheme: string, path: string): string {
  const authority = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]*)/i.exec(linkingUrl)?.[1] ?? '';
  const host = authority.replace(/^.*@/, '');
  const ipv6 = /^\[([^\]]*)\]/.exec(host)?.[1];
  const hostname = ipv6 ?? host.replace(/:\d*$/, '');
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const isIp = isIpv4 || ipv6 !== undefined;
  const isLoopback = (isIpv4 && hostname.startsWith('127.')) || hostname === '::1';
  if (!isIp || isLoopback) return linkingUrl;
  return `${scheme}://${path.replace(/^\/+/, '')}`;
}

/** Einmal-Code aus der Rücksprung-URL (E-Mail-Link oder Browser-Login). */
export function authCodeFromUrl(url: string): string | null {
  const [beforeHash, hash = ''] = url.split('#');
  const query = (beforeHash ?? '').split('?')[1] ?? '';
  for (const part of `${query}&${hash}`.split('&')) {
    const [key, value] = part.split('=');
    if (key === 'code' && value !== undefined) {
      return decodeURIComponent(value.replace(/\+/g, ' '));
    }
  }
  return null;
}
