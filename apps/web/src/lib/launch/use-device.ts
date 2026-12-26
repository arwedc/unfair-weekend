'use client';

import { useSyncExternalStore } from 'react';
import { storeFor, type StoreName } from './stores';

const never = () => () => {};

/** Der Store zu diesem Gerät. `null` am Computer und solange die Skripte noch nicht da sind. */
export function useDevice(): StoreName | null {
  return useSyncExternalStore(
    never,
    () => storeFor(navigator.userAgent, navigator.maxTouchPoints),
    () => null,
  );
}
