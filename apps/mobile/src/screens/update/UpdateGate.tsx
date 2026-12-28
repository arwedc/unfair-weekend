/**
 * „Bitte aktualisieren“: Liegt über der ganzen App, wenn diese Version zu alt für den Server ist
 * (`settings.min_app_version`, setzt der Admin). Ohne Netz oder ohne Mindestversion erscheint sie nie.
 *
 * Wer schon gebucht hat, steht vielleicht gerade vor der Tür. Die eigenen Codes bleiben deshalb
 * erreichbar.
 */
import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState } from '@/components/ui';
import { appVersion } from '@/features/app-version/app-version';
import { isTooOld } from '@/features/app-version/version-logic';
import { useAuth } from '@/features/auth/auth-context';
import { useSettings } from '@/features/offers/queries';
import { env } from '@/lib/env';
import { useT } from '@/lib/i18n/context';
import { openInBrowser } from '@/lib/open-external';
import { colors, layout, space } from '@/theme';

export function UpdateGate() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const m = t.common.update;
  const { userId } = useAuth();
  const { data: settings } = useSettings();
  const [codesAllowed, setCodesAllowed] = useState(false);

  if (!isTooOld(appVersion(), settings?.min_app_version)) return null;
  // Offen bleiben nur die Liste der Codes und der einzelne Code.
  if (codesAllowed && (pathname === '/codes' || pathname.startsWith('/code/'))) return null;

  const { webUrl } = env;
  return (
    <View style={styles.cover} accessibilityViewIsModal>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space[6], paddingBottom: insets.bottom + space[6] },
        ]}
      >
        <EmptyState
          figure="geschenk"
          title={m.title}
          message={webUrl ? m.text : m.textStore}
          actionLabel={webUrl ? m.button : undefined}
          // Die Website schickt jedes Handy in seinen Store
          onAction={webUrl ? () => void openInBrowser(`${webUrl}/app`) : undefined}
        />
        {userId !== null ? (
          <Button
            label={m.codes}
            variant="ghost"
            onPress={() => {
              setCodesAllowed(true);
              router.dismissTo('/codes');
            }}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.background.default },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: layout.screenPaddingX,
  },
});
