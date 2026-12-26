import { LEGAL_UPDATED, legalDocument, type LegalBlock, type LegalPage } from '@repo/shared/legal';
import { formatDate } from '@repo/shared/utils';
import { StyleSheet, View } from 'react-native';

import { LegalInline } from '@/components/legal/LegalInline';
import { Page, Text } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { LEGAL_INPUT } from '@/lib/legal';
import { colors, radii, space } from '@/theme';

/** Rechtstext aus `@repo/shared/legal`, derselbe wie auf der Website. */
export function LegalScreen({ page }: { page: LegalPage }) {
  const { t, locale } = useT();
  const m = t.common.legal;
  const doc = legalDocument(page, locale, LEGAL_INPUT);
  const updated = m.updated(
    formatDate(LEGAL_UPDATED, { locale, withYear: true, withWeekday: false }),
  );
  return (
    <Page title={doc.title}>
      <Text variant="footnote" color="tertiary">
        {[updated, m.translation].filter(Boolean).join(' ')}
      </Text>
      {doc.draft ? (
        <View style={styles.draft} accessible>
          <Text variant="headline">{m.draftTitle}</Text>
          <Text variant="callout">{m.draftText}</Text>
          {doc.missing.length > 0 ? (
            <Text variant="callout">{m.missing(doc.missing.join(', '))}</Text>
          ) : null}
        </View>
      ) : null}
      {doc.intro ? (
        <Text variant="body" color="secondary">
          <LegalInline text={doc.intro} />
        </Text>
      ) : null}
      {doc.sections.map((section) => (
        <View key={section.id} style={styles.section}>
          <Text variant="title3" accessibilityRole="header">
            {section.title}
          </Text>
          {section.blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </View>
      ))}
    </Page>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') {
    return (
      <Text variant="body" color="secondary">
        <LegalInline text={block} />
      </Text>
    );
  }
  if ('facts' in block) {
    return (
      <View style={styles.facts}>
        {block.facts.map(({ label, value }) => (
          <View key={label}>
            <Text variant="bodyStrong">{label}</Text>
            <Text variant="body" color="secondary" selectable>
              <LegalInline text={value} />
            </Text>
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={styles.list}>
      {block.map((item) => (
        <View key={item} style={styles.item}>
          <Text variant="body" color="tertiary" accessible={false}>
            •
          </Text>
          <Text variant="body" color="secondary" style={styles.itemText}>
            <LegalInline text={item} />
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  draft: {
    gap: space[1],
    padding: space[4],
    borderRadius: radii.lg,
    backgroundColor: colors.background.muted,
  },
  section: { gap: space[2], paddingTop: space[3] },
  facts: { gap: space[3] },
  list: { gap: space[1.5] },
  item: { flexDirection: 'row', gap: space[2] },
  itemText: { flex: 1 },
});
