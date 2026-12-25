/** Daten-Hooks (TanStack Query): laden, zwischenspeichern, neu laden. */
import { useQuery } from '@tanstack/react-query';

import {
  fetchLocationOffers,
  fetchLocations,
  fetchMapLocations,
  fetchOffer,
  fetchOffers,
  fetchSettings,
} from './api';

export const offerKeys = {
  all: ['offers'] as const,
  feed: () => [...offerKeys.all, 'feed'] as const,
  detail: (offerId: string) => [...offerKeys.all, 'detail', offerId] as const,
  byLocation: (locationId: string) => [...offerKeys.all, 'location', locationId] as const,
};

export const locationKeys = {
  all: ['locations'] as const,
  map: () => [...locationKeys.all, 'map'] as const,
  detail: (locationId: string) => [...locationKeys.all, locationId] as const,
};

/** Feed und Karte teilen sich diese Abfrage. */
export function useOffers() {
  return useQuery({ queryKey: offerKeys.feed(), queryFn: fetchOffers });
}

export function useOffer(offerId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: offerKeys.detail(offerId),
    queryFn: () => fetchOffer(offerId),
    enabled: (options.enabled ?? true) && offerId !== '',
  });
}

export function useLocation(locationId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: locationKeys.detail(locationId),
    queryFn: async () => (await fetchLocations([locationId]))[0] ?? null,
    enabled: (options.enabled ?? true) && locationId !== '',
  });
}

/** Alle Standorte für die Karte. Neue kommen selten dazu, deshalb länger frisch. */
export function useMapLocations() {
  return useQuery({
    queryKey: locationKeys.map(),
    queryFn: fetchMapLocations,
    staleTime: 5 * 60_000,
  });
}

/** Einstellungen ändern sich selten, deshalb lange frisch. */
export function useSettings() {
  return useQuery({
    queryKey: ['settings'] as const,
    queryFn: fetchSettings,
    staleTime: 10 * 60_000,
  });
}

export function useLocationOffers(locationId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: offerKeys.byLocation(locationId),
    queryFn: () => fetchLocationOffers(locationId),
    enabled: (options.enabled ?? true) && locationId !== '',
  });
}
