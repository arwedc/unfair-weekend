import { BottomSheetModalProvider } from '@expo/ui/community/bottom-sheet';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { OnboardingExperience } from '@/components/onboarding/OnboardingExperience';
import { useQuietUpdates } from '@/features/app-version/use-quiet-updates';
import { AuthProvider, useAuth } from '@/features/auth/auth-context';
import { OnboardingProvider } from '@/features/onboarding/onboarding-context';
import { OfferFiltersProvider, useOfferFilters } from '@/features/offers/filters-context';
import { PaymentsProvider } from '@/features/payments/stripe-provider';
import { usePushSetup } from '@/features/push/use-push';
import { useKeepCodesOffline } from '@/features/vouchers/queries';
import { hideDevToolsButton } from '@/lib/dev-tools';
import { startErrorReports } from '@/lib/error-reports';
import { useLoadLocale, useT } from '@/lib/i18n/context';
import { queryClient } from '@/lib/query-client';
import { ErrorScreen } from '@/screens/error/ErrorScreen';
import { UpdateGate } from '@/screens/update/UpdateGate';
import { colors, displayFont } from '@/theme';
import { satoshiFonts } from '@/theme/satoshi.generated';

startErrorReports();

// Splash bleibt sichtbar, bis die Schrift geladen ist (sonst springt der Text).
void SplashScreen.preventAutoHideAsync();

/** Scheitert eine Seite, bleiben Kopfzeile und Tab-Leiste stehen, und man kommt weiter. */
export const unstable_settings = { screenErrorBoundary: ErrorScreen };

/** Fängt, was außerhalb der Seiten scheitert, z. B. im Rundgang. */
export { ErrorScreen as ErrorBoundary };

/** Push-Einrichtung. Steht hinter dem Stack, damit ein Tap auf eine Benachrichtigung navigieren kann. */
function PushBridge() {
  const { userId } = useAuth();
  const { cityId } = useOfferFilters();
  usePushSetup(userId, cityId);
  return null;
}

/** Holt Updates ohne Store. Steht hinter dem Stack, weil es wissen muss, welche Seite offen ist. */
function UpdatesBridge() {
  useQuietUpdates();
  return null;
}

/** Legt die aktiven Codes auf dem Gerät ab, damit man sie vor Ort auch ohne Netz zeigen kann. */
function OfflineCodesBridge() {
  useKeepCodesOffline();
  return null;
}

export default function RootLayout() {
  useLoadLocale();
  const { t } = useT();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    // Satoshi für Überschriften und Preise, falls beim Installieren geladen (sonst Inter).
    ...satoshiFonts(),
  });

  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Das blaue Zahnrad von Expo (Tools-Button) verdeckt sonst oben die Stadt und die Suche.
  useEffect(() => {
    hideDevToolsButton();
  }, []);

  // Kommt die App in den Vordergrund, lädt TanStack Query veraltete Daten neu (z. B. freie Plätze).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background.default }}>
      <QueryClientProvider client={queryClient}>
        <PaymentsProvider>
          <AuthProvider>
            <OfferFiltersProvider>
              <OnboardingProvider>
                <BottomSheetModalProvider>
                  <StatusBar style="dark" />
                  <Stack
                    screenOptions={{
                      // Unterseiten mit `Page` tragen ihre Überschrift im Inhalt und setzen den
                      // Titel selbst, sobald sie weggescrollt ist. Sonst stünde hier der Routenname.
                      title: '',
                      contentStyle: { backgroundColor: colors.background.default },
                      headerTintColor: colors.text.primary,
                      headerBackButtonDisplayMode: 'minimal',
                      headerShadowVisible: false,
                      headerStyle: { backgroundColor: colors.background.default },
                      headerTitleStyle: { fontFamily: displayFont(600), fontSize: 17 },
                    }}
                  >
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="angebot/[id]" options={{ headerShown: false }} />
                    <Stack.Screen name="standort/[id]" options={{ headerShown: false }} />
                    <Stack.Screen name="abschnitt/[key]" options={{ headerShown: false }} />
                    <Stack.Screen name="code/[id]" options={{ title: t.common.screens.code }} />
                    <Stack.Screen
                      name="bezahlen/[id]"
                      options={{ title: t.common.screens.checkout }}
                    />
                    <Stack.Screen
                      name="anmelden"
                      options={{ headerShown: false, presentation: 'modal' }}
                    />
                    <Stack.Screen name="name" options={{ presentation: 'modal' }} />
                    <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
                  </Stack>
                  <OnboardingExperience />
                  <PushBridge />
                  <OfflineCodesBridge />
                  <UpdatesBridge />
                  <UpdateGate />
                </BottomSheetModalProvider>
              </OnboardingProvider>
            </OfferFiltersProvider>
          </AuthProvider>
        </PaymentsProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
