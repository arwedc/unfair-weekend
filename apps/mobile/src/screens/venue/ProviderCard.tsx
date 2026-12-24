import { STORAGE_BUCKETS, type OfferCategory } from '@repo/shared';
import { Globe, Phone, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import { OfferImage } from '@/components/offers/OfferImage';
import { PressableScale, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { callPhone, openWebsite } from '@/lib/open-external';
import { arcCorners, blocks, colors, layout, radii, space } from '@/theme';

export interface ProviderCardProps {
  name: string;
  about: string;
  phone: string;
  website: string;
  logoPath: string;
  /** Bestimmt Figur und Farbe. */
  category: OfferCategory;
}

/**
 * „Über den Anbieter“ als Farbfläche mit Bogen, hinter der die Figur der Kategorie steht.
 * Zeigt nur, was es gibt: Text, Anrufen, Website.
 */
export function ProviderCard({
  name,
  about,
  phone,
  website,
  logoPath,
  category,
}: ProviderCardProps) {
  const { t } = useT();
  const v = t.screens.venue;
  const look = CATEGORY_FIGURES[category];
  const block = blocks[look.block];
  const on = { color: block.on };

  return (
    <View style={styles.wrap}>
      <Figure name={look.figure} width={FIGURE_WIDTH} plane={false} style={styles.figure} />
      <View style={[styles.card, arcCorners('md', radii['2xl']), { backgroundColor: block.bg }]}>
        <View style={styles.titleRow}>
          {logoPath ? (
            <OfferImage
              path={logoPath}
              bucket={STORAGE_BUCKETS.companyLogos}
              style={styles.logo}
              contentFit="cover"
              accessibilityLabel={v.logoOf(name)}
            />
          ) : null}
          <Text variant="title3" accessibilityRole="header" style={[styles.flex, on]}>
            {name}
          </Text>
        </View>
        {about ? (
          <Text variant="body" style={on}>
            {about}
          </Text>
        ) : null}
        {phone || website ? (
          <View style={styles.actions}>
            {phone ? (
              <ContactButton icon={Phone} label={v.call} onPress={() => void callPhone(phone)} />
            ) : null}
            {website ? (
              <ContactButton icon={Globe} label={v.web} onPress={() => void openWebsite(website)} />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Weiße Pille auf der Farbfläche. */
function ContactButton({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.contact}
    >
      <Icon size={18} strokeWidth={2.25} color={colors.text.primary} />
      <Text variant="bodyStrong">{label}</Text>
    </PressableScale>
  );
}

const FIGURE_WIDTH = 168;
/** So viel von der Figur schaut über die Karte (Kopf, Schultern, Hände). */
const FIGURE_VISIBLE = 118;

const styles = StyleSheet.create({
  wrap: { paddingTop: FIGURE_VISIBLE },
  figure: { position: 'absolute', top: 0, left: space[5] },
  card: { padding: space[5], gap: space[3] },
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  logo: { width: layout.minTouchTarget, height: layout.minTouchTarget, borderRadius: radii.full },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], paddingTop: space[2] },
  contact: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderRadius: radii.full,
    backgroundColor: colors.background.default,
  },
});
