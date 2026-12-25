import { Stack, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';

import { NameForm } from '@/components/auth/NameForm';
import { EmptyState, IconButton, Page } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { useT } from '@/lib/i18n/context';

/** Vor- und Nachname ändern (aus dem Profil heraus). */
export function NameScreen() {
  const router = useRouter();
  const { account } = useAuth();
  const { t } = useT();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/profil'));

  // Das Blatt lässt sich herunterziehen. Der Knopf zeigt, dass man auch ohne Speichern rauskommt.
  const closeButton = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <IconButton
            icon={X}
            variant="plain"
            accessibilityLabel={t.common.close}
            onPress={close}
          />
        ),
      }}
    />
  );

  if (!account) {
    return (
      <Page>
        {closeButton}
        <EmptyState
          figure="kiepe"
          title={t.common.auth.pleaseSignIn}
          message={t.common.auth.nameNeedsSignIn}
          actionLabel={t.common.signIn}
          onAction={() => router.replace('/anmelden')}
        />
      </Page>
    );
  }

  return (
    <Page title={t.common.screens.name} intro={t.common.auth.nameIntro}>
      {closeButton}
      <NameForm
        initialFirstName={account.firstName}
        initialLastName={account.lastName}
        submitLabel={t.common.save}
        onSaved={close}
      />
    </Page>
  );
}
