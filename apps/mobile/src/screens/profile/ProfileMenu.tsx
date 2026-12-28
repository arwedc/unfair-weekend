/** Profilordner in Gruppen sowie die Einladungskarte. */
import { useRouter, type Href } from 'expo-router';
import {
  BadgeCheck,
  BookText,
  CircleHelp,
  Heart,
  Settings,
  Share2,
  type LucideIcon,
} from 'lucide-react-native';
import { Share, StyleSheet, View } from 'react-native';

import { Figure } from '@/components/figures';
import { Button, ListGroup, ListRow, SectionHeader, Text } from '@/components/ui';
import { env } from '@/lib/env';
import { useT } from '@/lib/i18n/context';
import { arcCorners, blocks, space } from '@/theme';

interface MenuItem {
  icon: LucideIcon;
  title: string;
  href: Href;
}

/**
 * Die Profilordner sind in persönliche Bereiche und Service gegliedert. Ohne Konto fehlt die
 * Mitgliedschaft. Die Geschenkkarte (Route `/geschenkkarte`) ist noch ein Platzhalter und
 * deshalb nicht verlinkt: Der App Store lehnt Apps mit leeren Seiten ab.
 */
export function ProfileMenu({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const { t } = useT();
  const m = t.profile.menu;
  const personalItems: (MenuItem | false)[] = [
    { icon: Heart, title: m.favorites, href: '/favoriten' },
    signedIn && { icon: BadgeCheck, title: m.membership, href: '/mitgliedschaft' },
  ];
  const serviceItems: MenuItem[] = [
    { icon: CircleHelp, title: m.help, href: '/hilfe' },
    { icon: Settings, title: m.settings, href: '/einstellungen' },
    { icon: BookText, title: m.legal, href: '/rechtliches' },
  ];

  return (
    <View style={styles.sections}>
      <View style={styles.section}>
        <SectionHeader title={m.sections.personal} />
        <ListGroup>
          {personalItems
            .filter((item): item is MenuItem => item !== false)
            .map((item) => (
              <ListRow
                key={item.title}
                icon={item.icon}
                title={item.title}
                onPress={() => router.push(item.href)}
              />
            ))}
        </ListGroup>
      </View>
      <View style={styles.section}>
        <SectionHeader title={m.sections.service} />
        <ListGroup>
          {serviceItems.map((item) => (
            <ListRow
              key={item.title}
              icon={item.icon}
              title={item.title}
              onPress={() => router.push(item.href)}
            />
          ))}
        </ListGroup>
      </View>
    </View>
  );
}

/** Freunde einladen: drei Freunde auf einer blauen Fläche, dazu der Teilen-Knopf des Handys. */
export function InviteCard() {
  const { t } = useT();
  const m = t.profile.invite;
  return (
    <View style={styles.invite}>
      <Figure name="crew" width={250} plane={false} style={styles.inviteFigure} />
      <View style={styles.invitePlane}>
        <Text variant="title2">{m.title}</Text>
        <Text variant="callout">{m.text}</Text>
        <Button
          label={m.button}
          icon={Share2}
          onPress={() => void Share.share({ message: t.common.profile.inviteMessage(env.webUrl) })}
          style={styles.inviteButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: space[5] },
  section: { gap: space[2] },
  invite: { paddingTop: space[6] },
  // Steht hinter der Fläche, damit die drei wie über eine Mauer schauen.
  inviteFigure: { alignSelf: 'center', marginBottom: -space[5] },
  invitePlane: {
    gap: space[1.5],
    padding: space[5],
    paddingRight: space[10],
    backgroundColor: blocks.sky.bg,
    ...arcCorners('lg'),
  },
  inviteButton: { alignSelf: 'flex-start', marginTop: space[3] },
});
