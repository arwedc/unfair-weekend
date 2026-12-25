import { useRouter } from 'expo-router';

import { useAuth } from '@/features/auth/auth-context';
import { haptics } from '@/lib/haptics';

import { useFavoriteLocationIds, useToggleFavoriteLocation } from './queries';

/** Ist der Ort gemerkt, und wie schaltet man um? Ohne Konto führt das Umschalten zur Anmeldung. */
export function useSavedPlace(locationId: string): { saved: boolean; toggle: () => void } {
  const router = useRouter();
  const { userId } = useAuth();
  const { data: ids } = useFavoriteLocationIds();
  const mutation = useToggleFavoriteLocation();
  const saved = ids?.includes(locationId) ?? false;

  const toggle = () => {
    if (userId === null) {
      router.push('/anmelden');
      return;
    }
    haptics.tap();
    mutation.mutate({ item: locationId, favorite: !saved });
  };

  return { saved, toggle };
}
