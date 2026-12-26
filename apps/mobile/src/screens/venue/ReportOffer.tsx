import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { SUPPORT_EMAIL, writeToSupport } from '@/lib/support';
import { space } from '@/theme';

/**
 * Angebot melden (DSA Art. 16): öffnet eine angefangene E-Mail, die nach allem fragt, was wir für
 * die Prüfung brauchen. Geht deshalb auch ohne Konto.
 */
export function ReportOffer({ id, title, place }: { id: string; title: string; place: string }) {
  const { t } = useT();
  const m = t.parts.reportOffer;
  const [noMailApp, setNoMailApp] = useState(false);
  if (!SUPPORT_EMAIL) return null;

  const write = async () => {
    const sent = await writeToSupport({
      subject: m.mailSubject(title),
      text: m.mailText(title, place, id),
    });
    setNoMailApp(!sent);
  };

  return (
    <View style={styles.block}>
      <Button label={m.action} variant="ghost" onPress={() => void write()} />
      {noMailApp ? (
        <Text variant="callout" align="center" selectable accessibilityLiveRegion="polite">
          {t.profile.contact.noMailApp(SUPPORT_EMAIL)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ block: { alignItems: 'center', gap: space[2] } });
