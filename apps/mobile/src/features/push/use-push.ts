/** React-Anbindung für Push: Einrichtung im Root-Layout und die Schalter in den Einstellungen. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import type { CityId } from '@/features/offers/cities';
import { useLocale } from '@/lib/i18n/context';

import {
  configureNotificationHandler,
  ensureAndroidChannels,
  getPushChoices,
  getPushPermission,
  pushAvailability,
  registerDevice,
  setPushChoice,
  setPushCity,
} from './push';
import { pushSettings, pushTargetFromData, type PushKind } from './push-logic';

/** Schon geöffnete Benachrichtigungen, damit ein Tap nicht zweimal navigiert. */
const handled = new Set<string>();

function openFromResponse(response: Notifications.NotificationResponse | null): void {
  if (!response) return;
  const id = response.notification.request.identifier;
  if (handled.has(id)) return;
  handled.add(id);
  const target = pushTargetFromData(response.notification.request.content.data);
  if (target) router.push(target);
}

/**
 * Einmal im Root-Layout, nachdem der Stack steht:
 * Anzeige-Regeln, Android-Kanäle, Tap auf eine Benachrichtigung öffnet die passende Seite,
 * und nach dem Anmelden wird das Gerät beim Server registriert (falls erlaubt). Wechselt jemand
 * Sprache oder Stadt, erfährt der Server das auch.
 */
export function usePushSetup(userId: string | null, cityId: CityId): void {
  const locale = useLocale();
  useEffect(() => {
    void ensureAndroidChannels().catch(() => undefined);
  }, [locale]);

  useEffect(() => {
    configureNotificationHandler();

    // App wurde durch einen Tap gestartet
    openFromResponse(Notifications.getLastNotificationResponse());
    // Tap, während die App läuft oder im Hintergrund ist
    const subscription = Notifications.addNotificationResponseReceivedListener(openFromResponse);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    setPushCity(cityId);
    if (userId) void registerDevice();
  }, [userId, cityId, locale]);
}

const pushStatusKey = ['push-status'] as const;

/** Stand für die Einstellungen. */
export function usePushSettings() {
  const locale = useLocale();
  return useQuery({
    queryKey: pushStatusKey,
    queryFn: async () => {
      const availability = pushAvailability();
      const [permission, choices] = await Promise.all([
        availability === 'ok' ? getPushPermission() : ('undetermined' as const),
        getPushChoices(),
      ]);
      return { availability, permission, choices };
    },
    // Erst hier entsteht der Text, damit er mit der Sprache wechselt.
    select: ({ availability, permission, choices }) =>
      pushSettings(availability, permission, choices, locale),
    staleTime: 0,
  });
}

export function useSetPushChoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, enabled }: { kind: PushKind; enabled: boolean }) =>
      setPushChoice(kind, enabled),
    onSettled: () => queryClient.invalidateQueries({ queryKey: pushStatusKey }),
  });
}
