import { Page, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

export type LegalPage = 'nutzungsbedingungen' | 'datenschutz' | 'impressum';

export function isLegalPage(value: unknown): value is LegalPage {
  return value === 'nutzungsbedingungen' || value === 'datenschutz' || value === 'impressum';
}

/** Platzhalter für Nutzungsbedingungen, Datenschutz und Impressum. Die echten Texte kommen vor dem Start. */
export function LegalScreen({ page }: { page: LegalPage }) {
  const { t } = useT();
  const content = {
    nutzungsbedingungen: { title: t.common.profile.terms, intro: t.common.legal.termsIntro },
    datenschutz: { title: t.common.profile.privacy, intro: t.common.legal.privacyIntro },
    impressum: { title: t.common.profile.imprint, intro: t.common.legal.imprintIntro },
  }[page];
  return (
    <Page title={content.title}>
      <Text variant="body">{content.intro}</Text>
      <Text variant="footnote" color="tertiary">
        {t.common.legal.notPublic}
      </Text>
    </Page>
  );
}
