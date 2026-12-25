/** Hilfe & Support: Häufige Fragen, Support kontaktieren und der Rundgang durch die App. */
import { useRouter } from 'expo-router';
import { CircleHelp, Compass, MessageCircle } from 'lucide-react-native';

import { ListGroup, ListRow, Page } from '@/components/ui';
import { useOnboarding } from '@/features/onboarding/onboarding-context';
import { useT } from '@/lib/i18n/context';
import { SUPPORT_EMAIL } from '@/lib/support';

export function HelpScreen() {
  const router = useRouter();
  const { replay } = useOnboarding();
  const { t } = useT();
  const m = t.profile.help;

  return (
    <Page title={m.title} intro={m.intro} figure="hilfe">
      <ListGroup>
        <ListRow
          icon={CircleHelp}
          title={m.faq}
          detail={m.faqHint}
          onPress={() => router.push('/hilfe/faq')}
        />
        {SUPPORT_EMAIL ? (
          <ListRow
            icon={MessageCircle}
            title={m.contact}
            detail={m.contactHint}
            onPress={() => router.push('/hilfe/kontakt')}
          />
        ) : null}
        <ListRow icon={Compass} title={m.tour} detail={m.tourHint} onPress={replay} />
      </ListGroup>
    </Page>
  );
}
