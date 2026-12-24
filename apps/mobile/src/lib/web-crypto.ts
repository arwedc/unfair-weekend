/**
 * Web Crypto für Supabase Auth. React Native bringt kein `crypto` mit. Ohne Ersatz würde auth-js
 * das Geheimnis hinter dem Anmelde-Link (PKCE) mit `Math.random` erzeugen und offen mitschicken
 * („plain“ statt SHA-256).
 *
 * Enthält nur, was auth-js dafür braucht, gestützt auf expo-crypto. `crypto.subtle` kann also
 * nur `digest`. Muss vor `createClient` laufen.
 */
import * as ExpoCrypto from 'expo-crypto';

export function installWebCrypto(): void {
  // Im Browser (und in Tests) ist es schon da.
  if (typeof globalThis.crypto?.subtle?.digest === 'function') return;

  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    writable: true,
    value: {
      getRandomValues: ExpoCrypto.getRandomValues,
      randomUUID: ExpoCrypto.randomUUID,
      subtle: {
        digest: (algorithm: string, data: BufferSource) =>
          ExpoCrypto.digest(algorithm as ExpoCrypto.CryptoDigestAlgorithm, data),
      },
    },
  });
}
