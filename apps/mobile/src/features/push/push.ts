/**
 * Push-Benachrichtigungen auf dem Gerät: Berechtigung, Expo-Push-Token, An- und Abmelden beim Server.
 *
 * Verschickt wird serverseitig (Edge Function send-push, siehe docs/BACKEND.md). Die App meldet hier
 * nur ihr Gerät an (`register_push_token`) und wieder ab (`unregister_push_token`).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pushTokenSchema } from '@repo/shared';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';

import { DEFAULT_CITY_ID, type CityId } from '@/features/offers/cities';
import { toApiError } from '@/lib/api-error';
import { getLocale } from '@/lib/i18n/locale-store';
import { getMessages } from '@/lib/i18n/messages';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

import {
  pushPlatform,
  pushTargetFromData,
  type PushAvailability,
  type PushChoices,
  type PushKind,
  type PushPermission,
} from './push-logic';

/** Android-Kanäle. Müssen zu `channelId` in supabase/functions/_shared/push passen. */
const BOOKINGS_CHANNEL = 'default';
const OFFERS_CHANNEL = 'angebote';

const TOKEN_KEY = 'push.token';
/** „1“, wenn Nachrichten zu eigenen Buchungen ausgeschaltet sind. */
const BOOKINGS_OFF_KEY = 'push.bookingsOff';
/** Konto, das Nachrichten über neue Angebote erlaubt hat. Für ein anderes gilt das nicht. */
const OFFERS_KEY = 'push.offers';
const OFFERS_ASKED_KEY = 'push.offersAsked';
/** Abmelden soll nicht hängen, wenn das Netz weg ist. */
const UNREGISTER_TIMEOUT_MS = 3000;

function easProjectId(): string | null {
  // Laut Expo-Doku: erst app.json (extra.eas.projectId, setzt `eas init`), dann die EAS-Build-Konfiguration.
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: unknown } } | undefined;
  const easConfig = Constants.easConfig as unknown as { projectId?: unknown } | null | undefined;
  const id = extra?.eas?.projectId ?? easConfig?.projectId;
  return typeof id === 'string' && id.length > 0 ? id : null;
}

export function pushAvailability(): PushAvailability {
  if (Platform.OS === 'web') return 'web';
  if (isRunningInExpoGo()) return 'expo-go';
  if (!Device.isDevice) return 'simulator';
  if (!easProjectId()) return 'no-project';
  return 'ok';
}

/** Wie Benachrichtigungen erscheinen, während die App offen ist: als Banner, zu Buchungen mit Ton. */
export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: ({ request }) =>
      Promise.resolve({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: pushTargetFromData(request.content.data)?.pathname === '/code/[id]',
        shouldSetBadge: false,
      }),
  });
}

/**
 * Android braucht die Kanäle, bevor die Berechtigung abgefragt wird (ab Android 13). Fehlt einer,
 * zeigt das Handy die Nachricht nicht an. Neue Angebote kommen leise.
 */
export async function ensureAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const names = getMessages(getLocale()).common.pushChannels;
  await Notifications.setNotificationChannelAsync(BOOKINGS_CHANNEL, {
    name: names.bookings,
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: colors.accent.solid,
  });
  await Notifications.setNotificationChannelAsync(OFFERS_CHANNEL, {
    name: names.offers,
    importance: Notifications.AndroidImportance.LOW,
    lightColor: colors.accent.solid,
  });
}

function toPermission(status: string): PushPermission {
  if (status === 'granted') return 'granted';
  if (status === 'denied') return 'denied';
  return 'undetermined';
}

export async function getPushPermission(): Promise<PushPermission> {
  const { status } = await Notifications.getPermissionsAsync();
  return toPermission(status);
}

/** Zeigt die System-Abfrage (nur, wenn noch nie gefragt wurde; sonst liefert sie den Stand). */
export async function requestPushPermission(): Promise<PushPermission> {
  await ensureAndroidChannels();
  const { status } = await Notifications.requestPermissionsAsync();
  return toPermission(status);
}

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function getPushChoices(): Promise<PushChoices> {
  try {
    const [bookingsOff, offersFor, userId] = await Promise.all([
      AsyncStorage.getItem(BOOKINGS_OFF_KEY),
      AsyncStorage.getItem(OFFERS_KEY),
      currentUserId(),
    ]);
    return { bookings: bookingsOff !== '1', offers: userId !== null && offersFor === userId };
  } catch {
    return { bookings: true, offers: false };
  }
}

async function saveChoice(kind: PushKind, enabled: boolean): Promise<void> {
  if (kind === 'bookings') {
    if (enabled) await AsyncStorage.removeItem(BOOKINGS_OFF_KEY);
    else await AsyncStorage.setItem(BOOKINGS_OFF_KEY, '1');
    return;
  }
  const userId = enabled ? await currentUserId() : null;
  if (userId) await AsyncStorage.setItem(OFFERS_KEY, userId);
  else await AsyncStorage.removeItem(OFFERS_KEY);
}

/** Gewählte Stadt. Neue Angebote zu Interessen kommen nur von dort. */
let city: CityId = DEFAULT_CITY_ID;
export function setPushCity(next: CityId): void {
  city = next;
}

/** Schickt Gerät, Sprache, Stadt und die beiden Schalter an den Server. Wirft bei Fehlern. */
async function sendDevice(choices: PushChoices): Promise<boolean> {
  const projectId = easProjectId();
  const platform = pushPlatform(Platform.OS);
  if (pushAvailability() !== 'ok' || !projectId || !platform) return false;
  if ((await getPushPermission()) !== 'granted') return false;

  await ensureAndroidChannels();
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const device = pushTokenSchema.parse({ token, platform, locale: getLocale(), city, ...choices });
  const { error } = await supabase.rpc('register_push_token', {
    p_token: device.token,
    p_platform: device.platform,
    p_locale: device.locale,
    p_city: device.city,
    p_bookings: device.bookings,
    p_offers: device.offers,
  });
  if (error) throw toApiError(error);
  await AsyncStorage.setItem(TOKEN_KEY, device.token);
  return true;
}

/**
 * Meldet das Gerät beim Server an. Tut nichts ohne echtes Gerät, Berechtigung oder EAS-Projekt und
 * wirft nie. Braucht eine angemeldete Session. Liefert true, wenn das Gerät gespeichert wurde.
 */
export async function registerDevice(): Promise<boolean> {
  try {
    const choices = await getPushChoices();
    return choices.bookings || choices.offers ? await sendDevice(choices) : false;
  } catch {
    return false;
  }
}

/** Löscht das Gerät beim Server. Wirft bei Fehlern. */
async function removeDevice(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  const { error } = await supabase.rpc('unregister_push_token', { p_token: token });
  if (error) throw toApiError(error);
  await AsyncStorage.removeItem(TOKEN_KEY);
}

/**
 * Meldet das Gerät beim Server ab, solange die Session noch gilt (vor dem Abmelden aufrufen).
 * Wirft nie: Ohne Netz bleibt der Token auf dem Server, bis sich jemand anderes auf dem Gerät
 * anmeldet (`register_push_token` übernimmt ihn dann) oder Expo ihn als ungültig meldet.
 */
export async function unregisterDevice(): Promise<void> {
  try {
    await Promise.race([
      removeDevice(),
      new Promise((resolve) => setTimeout(resolve, UNREGISTER_TIMEOUT_MS)),
    ]);
  } catch {
    // bewusst ignoriert, Abmelden darf daran nicht scheitern
  }
  await forgetDevice();
}

/** Nur auf dem Gerät vergessen, z. B. nach dem Löschen des Kontos (Server hat es schon gelöscht). */
export async function forgetDevice(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([TOKEN_KEY, OFFERS_KEY, OFFERS_ASKED_KEY]);
  } catch {
    // bewusst ignoriert
  }
}

/**
 * Nach dem ersten geholten Code: einmal nach der Erlaubnis fragen (passender Moment, weil es
 * dann um die Erinnerung vor dem Start geht). Fragt nie zweimal und nie, wenn ausgeschaltet.
 */
export async function askForPushAfterClaim(): Promise<void> {
  try {
    if (pushAvailability() !== 'ok' || !(await getPushChoices()).bookings) return;
    if ((await getPushPermission()) !== 'undetermined') return;
    if ((await requestPushPermission()) === 'granted') await registerDevice();
  } catch {
    // bewusst ignoriert, Code holen ist schon geklappt
  }
}

/**
 * Nach dem ersten gemerkten Ort: einmal fragen, ob wir über neue Angebote schreiben dürfen. Ohne
 * diese Frage fände den Schalter kaum jemand. Ein Nein gilt, danach steht er nur in den Einstellungen.
 */
export async function askForOffersAfterFavorite(): Promise<void> {
  try {
    if (pushAvailability() !== 'ok' || (await getPushPermission()) === 'denied') return;
    if ((await getPushChoices()).offers || (await AsyncStorage.getItem(OFFERS_ASKED_KEY))) return;
    await AsyncStorage.setItem(OFFERS_ASKED_KEY, '1');
    const m = getMessages(getLocale()).common.offersPrompt;
    Alert.alert(m.title, m.text, [
      { text: m.no, style: 'cancel' },
      { text: m.yes, onPress: () => void setPushChoice('offers', true).catch(() => undefined) },
    ]);
  } catch {
    // bewusst ignoriert, der Ort ist schon gemerkt
  }
}

/**
 * Schalter in den Einstellungen. Kommt der Wunsch nicht beim Server an, gilt wieder der alte Stand
 * und die Funktion wirft: Wer Nachrichten abschaltet, muss sich darauf verlassen können.
 */
export async function setPushChoice(kind: PushKind, enabled: boolean): Promise<void> {
  const before = await getPushChoices();
  await saveChoice(kind, enabled);
  if (enabled && (await requestPushPermission()) !== 'granted') return;
  const choices = { ...before, [kind]: enabled };
  try {
    if (choices.bookings || choices.offers) await sendDevice(choices);
    else await removeDevice();
  } catch (error) {
    await saveChoice(kind, before[kind]);
    throw error;
  }
}
