import { focusManager, QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError, isOffline } from './api-error';
import { env } from './env';
import { createReconnect } from './reconnect';

const PING_TIMEOUT_MS = 8_000;

/** Kleinste Anfrage an Supabase. Was sie antwortet, ist egal, Hauptsache, es kommt etwas zurück. */
async function pingServer(): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);
  try {
    await fetch(`${env.supabaseUrl}/auth/v1/health`, {
      headers: { apikey: env.supabasePublishableKey },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

const reportConnectionLost = createReconnect({
  ping: pingServer,
  isActive: () => focusManager.isFocused(),
  // Nur, was am Netz gescheitert und gerade zu sehen ist.
  onBack: () =>
    void queryClient.refetchQueries(
      { type: 'active', predicate: (query) => isOffline(query.state.error) },
      { cancelRefetch: false },
    ),
});

/** Ein QueryClient für die ganze App. Angebote ändern sich oft (Plätze), deshalb kurze Frische. */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (isOffline(error)) reportConnectionLost();
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Fachliche Fehler (feste Codes) nicht wiederholen, nur Verbindungsprobleme.
      retry: (failureCount, error) =>
        failureCount < 2 && error instanceof ApiError && error.code === 'OFFLINE',
    },
  },
});
