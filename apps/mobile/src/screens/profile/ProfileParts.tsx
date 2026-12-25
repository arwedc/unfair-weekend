/** Bausteine des Profils: Kopf mit Bild, Bilanz mit Kiepe, Interessen. */
import { formatPrice, OFFER_CATEGORIES, berlinParts } from '@repo/shared';
import { useRouter } from 'expo-router';
import { Pencil } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { CATEGORY_FIGURES, Figure } from '@/components/figures';
import {
  Button,
  IconButton,
  LoadError,
  PressableScale,
  SectionHeader,
  Skeleton,
  Text,
} from '@/components/ui';
import type { Account } from '@/features/auth/account';
import { useAuth } from '@/features/auth/auth-context';
import { useFavoriteCategories, useToggleFavoriteCategory } from '@/features/favorites/queries';
import { useProfileStats } from '@/features/profile/use-profile-stats';
import { useSeenStamps } from '@/features/profile/use-seen-stamps';
import { errorMessage } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, fonts, radii, radius, soft, space } from '@/theme';

import { BasketStage } from './Basket';
import { ProfileAvatar } from './ProfileAvatar';

/** Kopf: Profilbild (oder bunte Initialen), Name, „Dabei seit …“ und Bearbeiten-Knopf. */
export function ProfileHero({
  account,
  email,
  memberSince,
}: {
  account: Account;
  email: string | null;
  memberSince: string | null;
}) {
  const router = useRouter();
  const { t } = useT();
  const p = t.common.profile;
  const name = `${account.firstName} ${account.lastName}`.trim();

  let since: string | null = null;
  if (memberSince) {
    const { month, year } = berlinParts(memberSince);
    since = p.memberSince(p.months[month - 1] ?? '', year);
  }

  return (
    <View style={styles.hero}>
      <ProfileAvatar account={account} />
      <View style={styles.heroText}>
        <Text variant="title1" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
          {name || p.yourProfile}
        </Text>
        {since ? (
          <Text variant="subhead" color="secondary">
            {since}
          </Text>
        ) : null}
        {email ? (
          <Text variant="footnote" color="tertiary" numberOfLines={1}>
            {email}
          </Text>
        ) : null}
      </View>
      <IconButton
        icon={Pencil}
        variant="plain"
        accessibilityLabel={p.editProfile}
        onPress={() => router.push('/name')}
        style={styles.editButton}
      />
    </View>
  );
}

/** Eine Zahl der Bilanz: groß gesetzt, ohne Kasten. */
function Stat({ value, label, first = false }: { value: string; label: string; first?: boolean }) {
  return (
    <View
      style={[styles.stat, !first && styles.statDivider]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text variant="title1" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        {value}
      </Text>
      <Text variant="subhead" color="secondary" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** „Deine Kiepe“ mit der Stufe, darunter die Bilanz: gespart, erlebt, bewertet. */
export function StatsSection() {
  const { t, locale } = useT();
  const p = t.common.profile;
  const stats = useProfileStats();
  const { userId } = useAuth();
  const known = !stats.isPending && stats.error === null;
  const seen = useSeenStamps(userId, known ? stats.stamps.length : null);

  if (stats.error) return <LoadError compact error={stats.error} onRetry={stats.retry} />;

  return (
    <View style={styles.stats}>
      {stats.isPending || seen === null ? (
        <Skeleton height={BASKET_HEIGHT} style={arcCorners('lg')} />
      ) : (
        <BasketStage stamps={stats.stamps} seen={seen} />
      )}
      {stats.isPending ? (
        <Skeleton height={62} radius={radius.card} />
      ) : (
        <View style={styles.statRow}>
          <Stat
            first
            label={p.statSaved}
            value={formatPrice(stats.savedCents, { omitZeroCents: true, locale })}
          />
          <Stat label={p.statExperienced} value={String(stats.experienced)} />
          <Stat label={p.statReviewed} value={String(stats.reviewed)} />
        </View>
      )}
    </View>
  );
}

/** Interessen als Figuren wie in „Entdecken“. Steuern die Push-Nachrichten. */
export function Interests() {
  const { data: selected } = useFavoriteCategories();
  const toggle = useToggleFavoriteCategory();
  const { t, labels } = useT();
  const p = t.common.profile;

  return (
    <View style={styles.section}>
      <SectionHeader title={p.interests} />
      <Text variant="footnote" color="secondary">
        {p.interestsHint}
      </Text>
      <View style={styles.interests}>
        {OFFER_CATEGORIES.map((category) => {
          const active = selected?.includes(category) ?? false;
          return (
            <PressableScale
              key={category}
              accessibilityRole="button"
              accessibilityLabel={labels.offerCategory[category]}
              accessibilityState={{ selected: active }}
              onPress={() => {
                haptics.selection();
                toggle.mutate({ item: category, favorite: !active });
              }}
              style={styles.interest}
            >
              <View style={styles.interestStand}>
                <View style={[styles.interestPlane, active && styles.interestActive]} />
                <Figure name={CATEGORY_FIGURES[category].figure} width={92} plane={false} />
              </View>
              <Text
                variant="footnote"
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={active ? styles.interestLabelActive : styles.interestLabel}
              >
                {t.parts.categoryShort[category]}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      {toggle.error ? (
        <Text variant="footnote" style={{ color: colors.status.error.text }}>
          {errorMessage(toggle.error)}
        </Text>
      ) : null}
    </View>
  );
}

/** Ohne Konto: Bühne mit der leeren Kiepe als Einladung statt eines leeren Profils. */
export function GuestCard() {
  const router = useRouter();
  const { t } = useT();
  const p = t.common.profile;
  return (
    <View style={styles.guest}>
      <View style={styles.guestStage}>
        <Figure name="kiepe" width={236} waveKey={0} style={styles.guestFigure} />
      </View>
      <Text variant="title2" accessibilityRole="header">
        {p.guestTitle}
      </Text>
      <Text variant="body" color="secondary">
        {p.guestText}
      </Text>
      <Button
        label={t.common.signIn}
        size="lg"
        fullWidth
        onPress={() => router.push('/anmelden')}
        style={styles.guestButton}
      />
    </View>
  );
}

/** Ungefähre Höhe der Kiepen-Bühne, damit der Platzhalter nicht springt. */
const BASKET_HEIGHT = 330;

const styles = StyleSheet.create({
  section: { gap: space[2] },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  heroText: { flex: 1, gap: space[0.5] },
  editButton: { alignSelf: 'flex-start' },
  stats: { gap: space[6] },
  statRow: { flexDirection: 'row' },
  stat: { flex: 1 },
  statDivider: {
    paddingLeft: space[4],
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.border.strong,
  },
  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: space[5],
    paddingTop: space[4],
  },
  interest: { width: '30.5%', gap: space[1.5] },
  interestStand: { height: 98, alignItems: 'center', justifyContent: 'flex-end' },
  interestPlane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 66,
    backgroundColor: soft.tintStrong,
    ...arcCorners('sm', radii.md),
  },
  interestActive: { backgroundColor: colors.accent.solid },
  interestLabel: { color: colors.text.secondary, fontFamily: fonts.semibold },
  interestLabelActive: { color: colors.text.primary, fontFamily: fonts.bold },
  guest: { gap: space[2] },
  guestStage: {
    height: 200,
    marginTop: space[8],
    marginBottom: space[8],
    backgroundColor: colors.accent.solid,
    ...arcCorners('xl'),
  },
  guestFigure: { position: 'absolute', right: space[8], bottom: -space[5] },
  guestButton: { marginTop: space[3] },
});
