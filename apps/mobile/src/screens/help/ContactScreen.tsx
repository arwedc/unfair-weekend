/** Support kontaktieren: öffnet die Mail-App mit einer angefangenen E-Mail an uns. */
import { Redirect } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Page, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { SUPPORT_EMAIL, writeToSupport } from '@/lib/support';
import { colors, space } from '@/theme';

export function ContactScreen() {
  const { t } = useT();
  const m = t.profile.contact;
  const [noMailApp, setNoMailApp] = useState(false);

  // Ohne Adresse gibt es nichts zu zeigen, die Hilfe verlinkt dann auch nicht hierher.
  if (!SUPPORT_EMAIL) return <Redirect href="/hilfe" />;

  const write = async () => setNoMailApp(!(await writeToSupport({ subject: m.subject })));

  return (
    <Page title={m.title} intro={m.intro}>
      <Button label={m.write} icon={Mail} size="lg" fullWidth onPress={() => void write()} />
      {noMailApp ? (
        <Text variant="callout" accessibilityLiveRegion="polite">
          {m.noMailApp(SUPPORT_EMAIL)}
        </Text>
      ) : null}

      <View style={styles.address}>
        <Text variant="callout" color="secondary">
          {m.address}
        </Text>
        <Text variant="headline" selectable>
          {SUPPORT_EMAIL}
        </Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  address: {
    gap: space[0.5],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border.strong,
  },
});
