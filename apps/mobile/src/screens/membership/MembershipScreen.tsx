/**
 * Mitgliedschaft: kostenlos (kein Abo, keine Gebühren), seit wann dabei, dazu die Entdecker-Stufe
 * mit Fortschritt. Alle Stufen stehen auf ihrer eigenen Seite.
 */
import { berlinParts } from '@repo/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Figure, LEVEL_FIGURES } from '@/components/figures';
import { EmptyState, ListRow, LoadError, Page, ProgressBar, Skeleton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import {
  currentCard,
  levelProgress,
  STAMPS_PER_CARD,
  type ExplorerLevel,
} from '@/features/profile/profile-logic';
import { useProfileStats } from '@/features/profile/use-profile-stats';
import { useT } from '@/lib/i18n/context';
import { arcCorners, blocks, colors, radius, space } from '@/theme';

/** Der Ausweis: Gold mit Bogen, darauf Name und Beitritt. Rechts steht die Kiepe der Stufe. */
function MemberCard({ level }: { level: ExplorerLevel | null }) {
  const { account, memberSince } = useAuth();
  const { t } = useT();
  const m = t.profile.membership;
  const p = t.common.profile;
  const name = [account?.firstName, account?.lastName].filter(Boolean).join(' ');
  let since: string | null = null;
  if (memberSince) {
    const { month, year } = berlinParts(memberSince);
    since = p.memberSince(p.months[month - 1] ?? '', year);
  }

  return (
    <View style={styles.card}>
      <View style={styles.plan}>
        <Text variant="title1" maxFontSizeMultiplier={1.3}>
          {m.plan}
        </Text>
        <Text variant="callout">{m.planText}</Text>
      </View>
      <View style={styles.holder}>
        {name ? (
          <Text variant="headline" numberOfLines={1}>
            {name}
          </Text>
        ) : null}
        {since ? <Text variant="footnote">{since}</Text> : null}
      </View>
      {level ? (
        <Figure name={LEVEL_FIGURES[level]} width={CARD_FIGURE} style={styles.cardFigure} />
      ) : null}
    </View>
  );
}

export function MembershipScreen() {
  const router = useRouter();
  const { userId } = useAuth();
  const { t } = useT();
  const m = t.profile.membership;
  const stats = useProfileStats();

  if (userId === null) {
    return (
      <Page>
        <EmptyState
          figure="kiepe"
          title={m.signInTitle}
          message={m.signInText}
          actionLabel={t.common.signIn}
          onAction={() => router.replace('/anmelden')}
        />
      </Page>
    );
  }

  const p = t.common.profile;
  const count = stats.stamps.length;
  const level = levelProgress(count);
  const name = p.levels[level.level];

  return (
    <Page title={m.title}>
      <MemberCard level={stats.isPending || stats.error ? null : level.level} />

      <View style={styles.level}>
        {stats.error ? (
          <LoadError compact error={stats.error} onRetry={stats.retry} />
        ) : stats.isPending ? (
          <Skeleton height={112} radius={radius.card} />
        ) : (
          <>
            <Text variant="subhead" color="tertiary">
              {m.levelTitle}
            </Text>
            <View style={styles.levelLine}>
              <Text variant="title2" accessibilityRole="header" style={styles.levelName}>
                {name}
              </Text>
              <Text variant="subhead" color="tertiary">
                {p.stampsCollected(count)}
              </Text>
            </View>
            <ProgressBar
              value={
                level.next === null ? 1 : currentCard(stats.stamps).stamps.length / STAMPS_PER_CARD
              }
              accessibilityLabel={name}
              style={styles.bar}
            />
            <Text variant="footnote" color="secondary">
              {level.next === null || level.left === null
                ? p.topLevel
                : p.stampsLeft(level.left, p.levels[level.next])}
            </Text>
          </>
        )}
        <View style={styles.more}>
          <ListRow title={m.levelsTitle} onPress={() => router.push('/stufen')} />
        </View>
      </View>
    </Page>
  );
}

const CARD_FIGURE = 124;

const styles = StyleSheet.create({
  card: {
    minHeight: 236,
    justifyContent: 'space-between',
    gap: space[6],
    padding: space[5],
    backgroundColor: blocks.gold.bg,
    ...arcCorners('xl'),
  },
  plan: { gap: space[1], paddingRight: space[16] },
  holder: { gap: space[0.5], paddingRight: CARD_FIGURE },
  // Steht auf der Unterkante des Ausweises. Unter dem Boden der Kiepe hat die Zeichnung etwas Luft.
  cardFigure: { position: 'absolute', right: space[5], bottom: -space[2] },
  level: { gap: space[1], paddingTop: space[4] },
  levelLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space[3],
  },
  levelName: { flexShrink: 1 },
  bar: { marginTop: space[3], marginBottom: space[1] },
  more: {
    marginTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border.strong,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.strong,
  },
});
