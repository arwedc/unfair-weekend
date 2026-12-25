import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth, userKeys } from '@/features/auth/auth-context';
import { offerKeys } from '@/features/offers/queries';

import { cancelVoucher, claimVoucher, fetchMyVouchers } from './api';
import { loadOfflineCodes, saveOfflineCodes } from './offline-codes';

/** Eigene Codes. Lädt nur, wenn jemand angemeldet ist. */
export function useMyVouchers() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: userKeys.vouchers(userId ?? 'anon'),
    queryFn: fetchMyVouchers,
    enabled: userId !== null,
  });
}

/**
 * Eigene Codes zum Vorzeigen: vom Server, ohne Netz die auf dem Gerät gespeicherten.
 * Gespeichert sind nur die aktiven. Wer die ganze Liste braucht (z. B. die Stempelkarte),
 * nimmt deshalb `useMyVouchers`.
 */
export function useMyCodes() {
  const { userId } = useAuth();
  const online = useMyVouchers();
  const offline = useQuery({
    queryKey: userKeys.offlineVouchers(userId ?? 'anon'),
    queryFn: () => (userId === null ? null : loadOfflineCodes(userId)),
    enabled: userId !== null && online.data === undefined,
    networkMode: 'always',
    retry: false,
  });

  const saved = online.data === undefined ? (offline.data ?? null) : null;
  const vouchers = online.data ?? saved?.vouchers;
  return {
    vouchers,
    /** Der Server hat noch nicht geantwortet. `vouchers` kann trotzdem schon da sein. */
    isPending: online.isPending || (online.data === undefined && offline.isPending),
    error: online.error,
    /** Von wann die gezeigten Codes sind, wenn das Laden gescheitert ist. Sonst null. */
    staleSince: online.error && vouchers ? (saved?.savedAt ?? online.dataUpdatedAt) : null,
    /** true = nur die aktiven Codes aus dem Speicher, der Verlauf fehlt. */
    onlyActive: saved !== null,
    isRefetching: online.isRefetching,
    refetch: online.refetch,
  };
}

/**
 * Speichert die aktiven Codes nach jedem Laden auf dem Gerät. Steht einmal im Root-Layout,
 * damit sie auch dann bereitliegen, wenn „Buchungen“ seit dem Start nicht offen war.
 */
export function useKeepCodesOffline(): void {
  const { userId } = useAuth();
  const { data, dataUpdatedAt } = useMyVouchers();
  useEffect(() => {
    if (userId === null || data === undefined) return;
    // Nur Komfort: Klappt das Speichern nicht, gibt es die Codes eben nur mit Netz.
    saveOfflineCodes(userId, data, dataUpdatedAt).catch(() => undefined);
  }, [userId, data, dataUpdatedAt]);
}

/** Der aktive Code des Nutzers für ein Angebot, falls es einen gibt. */
export function useActiveVoucherForOffer(offerId: string) {
  const { data } = useMyVouchers();
  return (
    data?.find((voucher) => voucher.offer_id === offerId && voucher.status === 'aktiv') ?? null
  );
}

/** So lange warten Holen und Stornieren höchstens auf die neue Codeliste. */
const REFRESH_WAIT_MS = 3000;

/**
 * Nach Holen oder Stornieren ändern sich Codes, freie Plätze und evtl. die Sperre.
 * Gewartet wird nur auf die Codes, denn dorthin springt die App gleich danach. Konto, Feed und
 * Karte laden im Hintergrund nach. Bei schlechtem Netz lädt der Code-Screen selbst weiter.
 */
function useRefreshAfterVoucherChange() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  return () => {
    const codes = queryClient.invalidateQueries({ queryKey: userKeys.vouchers(userId ?? 'anon') });
    for (const queryKey of [userKeys.all, offerKeys.all]) {
      // Die Codes laden schon, sie sollen hier nicht noch einmal starten.
      void queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false });
    }
    return Promise.race([
      codes,
      new Promise<void>((resolve) => setTimeout(resolve, REFRESH_WAIT_MS)),
    ]);
  };
}

export function useClaimVoucher() {
  const refresh = useRefreshAfterVoucherChange();
  return useMutation({
    mutationFn: ({ offerId, seats }: { offerId: string; seats: number }) =>
      claimVoucher(offerId, seats),
    // Auch bei Fehlern neu laden: „ausgebucht“ heißt, unsere Zahlen waren veraltet.
    onSettled: refresh,
  });
}

export function useCancelVoucher() {
  const refresh = useRefreshAfterVoucherChange();
  return useMutation({ mutationFn: cancelVoucher, onSettled: refresh });
}
