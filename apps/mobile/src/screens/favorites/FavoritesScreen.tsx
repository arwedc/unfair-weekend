import { STORAGE_BUCKETS } from '@repo/shared';
import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';

import { OfferHeart } from '@/components/favorites/OfferHeart';
import { Figure } from '@/components/figures';
import { OfferImage } from '@/components/offers/OfferImage';
import { PlaceTag } from '@/components/offers/PriceTag';
import { Appear, EmptyState, Page, PressableScale, Skeleton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import type { FavoriteLocation } from '@/features/favorites/api';
import {
  favoriteCoverPath,
  sortFavorites,
  summarizeFavoriteOffers,
  type FavoriteOfferSummary,
} from '@/features/favorites/favorite-logic';
import { useFavoriteLocations } from '@/features/favorites/queries';
import { useSavedPlace } from '@/features/favorites/use-saved-place';
import { offerWhenText } from '@/features/offers/feed-logic';
import { useOffers } from '@/features/offers/queries';
import type { Offer } from '@/features/offers/types';
import { useLocationRatings } from '@/features/reviews/queries';
import { formatRating, reviewCountLabel } from '@/features/reviews/review-logic';
import { errorMessage, isOffline } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, blocks, colors, fonts, radii, space } from '@/theme';

/** Ein Lieblingsort: Foto im Bogen, Schild mit Preis und Anzahl, Name und das nächste Angebot. */
function FavoriteCard({
  place,
  summary,
  rating,
}: {
  place: FavoriteLocation;
  summary: FavoriteOfferSummary<Offer> | undefined;
  rating: { average: number; count: number } | undefined;
}) {
  const router = useRouter();
  const { t, locale } = useT();
  const f = t.parts.favorites;
  const { toggle } = useSavedPlace(place.id);
  const count = summary?.count ?? 0;
  const next = summary?.next ?? null;
  const cover = favoriteCoverPath(place.image_paths, next);
  const placeLine = [place.name !== place.company_name ? place.name : '', place.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' · ');
  const nextWhen = next ? offerWhenText(next, undefined, locale) : '';

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={f.open(
        place.company_name,
        [
          placeLine,
          rating
            ? `${t.parts.review.starsAria(formatRating(rating.average, locale))}, ${reviewCountLabel(rating.count, locale)}`
            : '',
          count > 0 ? f.offers(count) : f.noOffers,
          next ? `${f.next}: ${next.title}, ${nextWhen}` : '',
        ]
          .filter(Boolean)
          .join('. '),
      )}
      // Das Herz liegt in der Karte. VoiceOver erreicht es nur als Aktion.
      accessibilityActions={[{ name: 'unsave', label: t.parts.card.unsave(place.company_name) }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'unsave') toggle();
      }}
      onPress={() => router.push({ pathname: '/standort/[id]', params: { id: place.id } })}
      pressedScale={0.98}
    >
      <View>
        <View style={styles.photo}>
          {cover ? (
            <OfferImage path={cover} style={styles.fill} />
          ) : (
            <Figure name="lugt" width={260} style={styles.noPhoto} />
          )}
        </View>
        <OfferHeart locationId={place.id} name={place.company_name} />
        <PlaceTag count={count} fromCents={summary?.fromCents ?? null} style={styles.tag} />
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <Text variant="title3" numberOfLines={2}>
              {place.company_name}
            </Text>
            <View style={styles.meta}>
              {rating ? (
                <>
                  <Star size={13} color={colors.text.primary} fill={colors.text.primary} />
                  <Text variant="subhead" style={styles.rating}>
                    {formatRating(rating.average, locale)}
                  </Text>
                  <Text variant="subhead" color="tertiary">
                    ({rating.count}) ·
                  </Text>
                </>
              ) : null}
              <Text variant="subhead" color="tertiary" numberOfLines={1} style={styles.place}>
                {placeLine}
              </Text>
            </View>
          </View>
          {place.company_logo_path ? (
            <OfferImage
              path={place.company_logo_path}
              bucket={STORAGE_BUCKETS.companyLogos}
              style={styles.logo}
            />
          ) : null}
        </View>
        {next ? (
          <View>
            <Text variant="callout" numberOfLines={1}>
              <Text variant="callout" style={styles.nextLabel}>
                {f.next}:{' '}
              </Text>
              {next.title}
            </Text>
            <Text variant="subhead" color="secondary" numberOfLines={1}>
              {nextWhen}
            </Text>
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

function FavoriteCardSkeleton() {
  return (
    <View>
      <Skeleton height={undefined} style={styles.photo} />
      <View style={styles.body}>
        <Skeleton width="60%" height={22} />
        <Skeleton width="80%" height={14} />
      </View>
    </View>
  );
}

/** Gemerkte Standorte als große Karten, Orte mit freien Angeboten zuerst. */
export function FavoritesScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const f = t.parts.favorites;
  const { ready, userId } = useAuth();
  const { locations, isPending, error, refetch } = useFavoriteLocations();
  const offers = useOffers();
  const ratings = useLocationRatings(locations.map((place) => place.id));

  if (!ready || (userId !== null && isPending)) {
    return (
      <Page title={f.title}>
        <View style={styles.list} accessible accessibilityLabel={f.loading}>
          <FavoriteCardSkeleton />
          <FavoriteCardSkeleton />
        </View>
      </Page>
    );
  }

  if (userId === null) {
    return (
      <Page>
        <EmptyState
          figure="herz"
          title={f.signInTitle}
          message={f.signInText}
          actionLabel={t.common.signIn}
          onAction={() => router.push('/anmelden')}
        />
      </Page>
    );
  }

  const summary = summarizeFavoriteOffers(
    offers.data ?? [],
    locations.map((place) => place.id),
  );
  const sorted = sortFavorites(locations, summary, locale);
  const hasPlaces = !error && sorted.length > 0;

  return (
    <Page
      // Leer- und Fehlerzustand bringen ihre eigene Überschrift mit.
      title={hasPlaces ? f.title : undefined}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={() => {
            haptics.selection();
            void refetch();
            void offers.refetch();
          }}
          tintColor={colors.accent.strong}
          colors={[colors.accent.strong]}
        />
      }
    >
      {error ? (
        <EmptyState
          figure="kabel"
          title={isOffline(error) ? t.common.noNetwork : t.common.failed}
          message={errorMessage(error)}
          actionLabel={t.common.retry}
          onAction={() => void refetch()}
        />
      ) : sorted.length === 0 ? (
        <EmptyState
          figure="herz"
          title={f.noPlacesTitle}
          message={f.noPlacesText}
          actionLabel={f.discover}
          onAction={() => router.navigate('/')}
        />
      ) : (
        <View style={styles.list}>
          {sorted.map((place, index) => (
            <Animated.View key={place.id} layout={LinearTransition} exiting={FadeOut}>
              <Appear index={index}>
                <FavoriteCard
                  place={place}
                  summary={summary.get(place.id)}
                  rating={ratings.data?.get(place.id)}
                />
              </Appear>
            </Animated.View>
          ))}
        </View>
      )}
    </Page>
  );
}

/** So weit hängt das Schild über die untere Fotokante. */
const TAG_OVERHANG = space[3];
const LOGO_SIZE = 44;

const styles = StyleSheet.create({
  list: { gap: space[10] },
  photo: {
    width: '100%',
    aspectRatio: 16 / 10,
    overflow: 'hidden',
    backgroundColor: blocks.sky.bg,
    ...arcCorners('lg'),
  },
  fill: { flex: 1 },
  noPhoto: { position: 'absolute', bottom: 0, alignSelf: 'center' },
  tag: { position: 'absolute', left: space[4], bottom: -TAG_OVERHANG },
  body: { paddingTop: TAG_OVERHANG + space[3], gap: space[3] },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  titleText: { flex: 1, gap: space[0.5] },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  rating: { fontFamily: fonts.bold },
  place: { flexShrink: 1 },
  logo: { width: LOGO_SIZE, height: LOGO_SIZE, borderRadius: radii.md },
  nextLabel: { fontFamily: fonts.semibold },
});
