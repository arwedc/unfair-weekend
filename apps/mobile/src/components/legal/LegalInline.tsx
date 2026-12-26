import { parseLegalText, type LegalLinkTarget } from '@repo/shared/legal';
import { useRouter } from 'expo-router';
import { Linking, StyleSheet } from 'react-native';

import { Text, type TextProps } from '@/components/ui';
import { openWebsite } from '@/lib/open-external';
import { fonts } from '@/theme';

/** Text mit Verweisen der Form `[Text](datenschutz)`. Gehört in ein `<Text>`. */
export function LegalInline({
  text,
  variant = 'body',
}: {
  text: string;
  /** Wie der umgebende Text, sonst wären die Verweise größer als er. */
  variant?: TextProps['variant'];
}) {
  const router = useRouter();
  const openPage = (page: LegalLinkTarget) => {
    // Gelöscht wird das Konto in der App unter Einstellungen.
    if (page === 'konto-loeschen') router.push('/einstellungen');
    else router.push({ pathname: '/rechtliches/[seite]', params: { seite: page } });
  };
  const openAddress = (href: string) => {
    if (href.startsWith('mailto:')) void Linking.openURL(href).catch(() => undefined);
    else void openWebsite(href);
  };
  return parseLegalText(text).map((part, index) => {
    if (!('page' in part) && !('href' in part)) return part.text;
    return (
      <Text
        key={index}
        variant={variant}
        accessibilityRole="link"
        style={styles.link}
        onPress={() => ('page' in part ? openPage(part.page) : openAddress(part.href))}
      >
        {part.text}
      </Text>
    );
  });
}

const styles = StyleSheet.create({
  link: { fontFamily: fonts.semibold, textDecorationLine: 'underline' },
});
