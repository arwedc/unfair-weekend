import { isLegalPage } from '@repo/shared/legal';
import { Redirect, Stack, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';

import { IconButton } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { LegalScreen } from '@/screens/profile/LegalScreen';

export default function RechtlichesRoute() {
  const { seite } = useLocalSearchParams<{ seite: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const { t } = useT();
  if (!isLegalPage(seite)) return <Redirect href="/profil" />;

  // Über der Anmeldung liegt die Seite auf iOS als Blatt, dort fehlt der Zurück-Knopf.
  const overSignIn = navigation.getState()?.routes.some((route) => route.name === 'anmelden');
  return (
    <>
      {overSignIn ? (
        <Stack.Screen
          options={{
            headerRight: () => (
              <IconButton
                icon={X}
                variant="plain"
                accessibilityLabel={t.common.close}
                onPress={() => router.back()}
              />
            ),
          }}
        />
      ) : null}
      <LegalScreen page={seite} />
    </>
  );
}
