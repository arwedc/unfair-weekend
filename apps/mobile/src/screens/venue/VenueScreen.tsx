import {
  formatDiscount,
  formatPrice,
  isFewSeatsLeft,
  seatsLabel,
  type OfferCategory,
} from '@repo/shared';
import type { Locale } from '@repo/shared/i18n';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FavoriteButton } from '@/components/favorites/FavoriteButton';
import { BuyBar, BuyBarNotice, buyBarSpace } from '@/components/offers/BuyBar';
import { LocationCard } from '@/components/offers/LocationCard';
import { COMPACT_CARD_WIDTH, OfferCard } from '@/components/offers/OfferCard';
import { OfferListRow } from '@/components/offers/OfferListRow';
import { ReviewsSection } from '@/components/reviews/ReviewsSection';
import {
  Appear,
  EmptyState,
  type Fact,
  FactList,
  LoadError,
  PressableScale,
  SectionHeader,
  type SheetRef,
  Skeleton,
  Text,
} from '@/components/ui';
import { ClaimSheet } from '@/components/vouchers/ClaimSheet';
import { useAuth } from '@/features/auth/auth-context';
import { logOfferView } from '@/features/offers/api';
import { cityOfOffer, getCity, offersInCity } from '@/features/offers/cities';
import { cancelPolicyText, offerWhenText, similarOffers } from '@/features/offers/feed-logic';
import {
  useLocation,
  useLocationOffers,
  useOffer,
  useOffers,
  useSettings,
} from '@/features/offers/queries';
import type { Offer, OfferDetail } from '@/features/offers/types';
import {
  distinctSubtitle,
  venueOfferState,
  venuePageState,
  type VenueQueries,
} from '@/features/offers/venue-logic';
import { useBookingMode } from '@/features/payments/queries';
import { useLocationRating } from '@/features/reviews/queries';
import { formatRating, reviewCountLabel } from '@/features/reviews/review-logic';
import { useActiveVoucherForOffer } from '@/features/vouchers/queries';
import { env } from '@/lib/env';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { getMessages, type Messages } from '@/lib/i18n/messages';
import { arc, colors, displayFont, fonts, layout, radii, space } from '@/theme';

import { ProviderCard } from './ProviderCard';
import { ReportOffer } from './ReportOffer';
import { VenueHero, venueHeroHeight } from './VenueHero';
import { VenueTopBar } from './VenueTopBar';

/** Zeilen, ab denen die Beschreibung gekürzt wird und „Mehr lesen“ erscheint. */
const DESCRIPTION_LINES = 5;

/** Warum man gerade keinen Code holen kann (oder null, wenn es geht). */
function unavailableReason(offer: OfferDetail, m: Messages['screens']['venue']): string | null {
  if (offer.status === 'abgesagt') return m.cancelled;
  if (offer.status !== 'aktiv') return m.unavailable;
  if (!offer.is_claimable) {
    return offer.type === 'einzeltermin' ? m.started : m.expired;
  }
  if (offer.free_seats === 0) return m.soldOut;
  return null;
}

async function shareOffer(offer: OfferDetail, locale: Locale): Promise<void> {
  const m = getMessages(locale).screens.venue;
  const path = `/angebot/${offer.id}`;
  // Der Link der Website zeigt in WhatsApp ein Bild und funktioniert auch ohne die App.
  const url = env.webUrl ? `${env.webUrl}${path}` : Linking.createURL(path);
  const price = m.sharePrice(
    formatPrice(offer.deal_price_cents, { locale }),
    formatPrice(offer.original_price_cents, { locale }),
  );
  try {
    await Share.share({ message: m.shareMessage(offer.title, offer.location_name, price, url) });
  } catch {
    // Abgebrochen oder nicht möglich: nichts zu tun.
  }
}

/** Beschreibung des Angebots: gekürzt, auf Wunsch ganz. */
function ExpandableText({ text }: { text: string }) {
  const { t } = useT();
  const v = t.screens.venue;
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  return (
    <View>
      {/* Unsichtbare volle Fassung zum Messen: iOS und Android melden gekürzte Zeilen verschieden. */}
      <Text
        variant="body"
        style={styles.measure}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onTextLayout={(event) => setCanExpand(event.nativeEvent.lines.length > DESCRIPTION_LINES)}
      >
        {text}
      </Text>
      <Text
        variant="body"
        color="secondary"
        numberOfLines={expanded ? undefined : DESCRIPTION_LINES}
      >
        {text}
      </Text>
      {canExpand ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((value) => !value)}
          pressedScale={0.98}
          hitSlop={space[2]}
          style={styles.readMore}
        >
          <Text variant="bodyStrong" style={styles.link}>
            {expanded ? v.readLess : v.readMore}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

/** „★ 4,9 (44)“ als ein vorgelesenes Element. */
function RatingText({ average, count }: { average: number; count: number }) {
  const { t, locale } = useT();
  const value = formatRating(average, locale);
  return (
    <View
      style={styles.rating}
      accessible
      accessibilityLabel={`${t.parts.review.starsAria(value)}, ${reviewCountLabel(count, locale)}`}
    >
      <Star size={15} color={colors.text.primary} fill={colors.text.primary} />
      <Text variant="bodyStrong">{value}</Text>
      <Text variant="body" color="tertiary">
        ({count})
      </Text>
    </View>
  );
}

export interface VenueScreenProps {
  /** Standort direkt (Route /standort/[id]). */
  locationId?: string;
  /** Angebot (Route /angebot/[id]). Bestimmt auch den Standort. */
  offerId?: string;
}

/**
 * Eine Seite für zwei Einstiege, jede Angabe steht nur einmal:
 * - Angebot: Foto mit Rabatt, Titel des Angebots, Fakten, Beschreibung, dann der Anbieter.
 *   Unten steht immer das Preisschild als Knopf (`BuyBar`).
 * - Standort: Foto, Name des Anbieters und alle Angebote dort als Liste.
 * Danach auf beiden Seiten Anfahrt, Bewertungen und Ähnliches in der Stadt.
 */
export function VenueScreen({ locationId, offerId }: VenueScreenProps) {
  const router = useRouter();
  const { t, locale, labels } = useT();
  const v = t.screens.venue;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const claimSheet = useRef<SheetRef>(null);
  const scroller = useRef<Animated.ScrollView>(null);
  // Ein anderes Angebot desselben Orts öffnet sich auf derselben Seite, „Zurück“ führt zur Liste.
  const [activeId, setActiveId] = useState(offerId ?? '');
  const [titleEnd, setTitleEnd] = useState(0);
  const offerPage = activeId !== '';

  const entry = useOffer(offerId ?? '', { enabled: Boolean(offerId) && !locationId });
  const resolvedLocationId = locationId ?? entry.data?.location_id ?? '';
  const place = useLocation(resolvedLocationId);
  const offers = useLocationOffers(resolvedLocationId);
  const selected = useOffer(activeId);
  const rating = useLocationRating(resolvedLocationId);
  const { data: settings } = useSettings();
  const { data: feed } = useOffers();
  const { userId, account } = useAuth();
  const myVoucher = useActiveVoucherForOffer(activeId);
  const needsLogin = userId === null || account?.profileComplete !== true;
  const paid = useBookingMode() === 'bezahlung';

  useEffect(() => {
    if (activeId) void logOfferView(activeId);
  }, [activeId]);

  const heroHeight = venueHeroHeight(width);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const offer = selected.data ?? null;
  // Standort nicht (mehr) öffentlich, aber das Angebot schon (z. B. mit eigenem Code): Daten vom Angebot.
  const name = place.data?.company_name ?? offer?.company_name ?? '';
  // Abfragen ohne ID laufen nie und dürfen deshalb weder Laden noch Fehler auslösen.
  const queries: VenueQueries = {
    entry: offerId && !locationId ? entry : null,
    place: resolvedLocationId ? place : null,
    offers: resolvedLocationId ? offers : null,
    selected: activeId ? selected : null,
  };
  const pageState = venuePageState(queries, name !== '');

  if (pageState === 'loading') {
    return (
      <View style={styles.screen} accessible accessibilityLabel={v.loading}>
        <Skeleton height={heroHeight} radius={0} style={styles.heroSkeleton} />
        <View style={styles.loading}>
          <Skeleton width="90%" height={36} />
          <Skeleton width="60%" height={36} />
          <Skeleton width="45%" height={18} />
        </View>
        <VenueTopBar />
      </View>
    );
  }

  const error = entry.error ?? place.error ?? selected.error ?? offers.error;
  const errorState = error ? (
    <LoadError
      compact={pageState === 'ready'}
      error={error}
      onRetry={() => {
        // Nur was fehlgeschlagen ist: Abfragen ohne ID würden sonst mit leerer ID losgeschickt.
        for (const query of [entry, place, offers, selected]) {
          if (query.isError) void query.refetch();
        }
      }}
    />
  ) : null;

  if (pageState !== 'ready') {
    return (
      <View style={[styles.screen, styles.message, { paddingTop: insets.top + space[16] }]}>
        {pageState === 'error' ? (
          errorState
        ) : (
          <EmptyState
            figure="ausguck"
            title={v.notFoundTitle}
            message={v.notFoundText}
            actionLabel={v.toOffers}
            onAction={() => router.dismissTo('/')}
          />
        )}
        <VenueTopBar />
      </View>
    );
  }

  const offerState = venueOfferState(queries);
  const list = offers.data ?? [];
  const locationName = place.data?.name ?? offer?.location_name ?? name;
  const subtitle = distinctSubtitle(name, locationName);
  const address = place.data
    ? [place.data.street, `${place.data.postal_code} ${place.data.city}`]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(', ')
    : (offer?.address ?? '');
  const lat = place.data?.lat ?? offer?.lat ?? null;
  const lng = place.data?.lng ?? offer?.lng ?? null;
  const phone = (place.data?.phone ?? offer?.location_phone ?? '').trim();
  const website = (place.data?.website ?? offer?.location_website ?? '').trim();
  const about = (place.data?.company_description ?? offer?.company_description ?? '').trim();
  const logo = place.data?.company_logo_path ?? offer?.company_logo_path ?? '';
  // Zuerst das Foto, das man angetippt hat, dann die des Orts.
  const photos = [
    ...new Set(
      [
        offer?.cover_image_path,
        ...(offer?.image_paths ?? []),
        ...(place.data?.image_paths ?? []),
        offerPage ? null : list[0]?.cover_image_path,
      ].filter((path): path is string => Boolean(path)),
    ),
  ];
  const categories = [
    ...new Set<OfferCategory>(
      (offer ? [offer.category] : []).concat(list.map((item) => item.category)),
    ),
  ];
  // Ohne Koordinaten wählt cityOfOffer selbst die Startstadt.
  const cityId = cityOfOffer({ lat, lng } as unknown as Pick<Offer, 'lat' | 'lng'>);
  const cityName = getCity(cityId).name;
  const reference = offer ?? list[0];
  const similar = reference
    ? similarOffers(offersInCity(feed ?? [], cityId), reference).filter(
        (item) => item.location_id !== resolvedLocationId,
      )
    : [];
  const others = list.filter((item) => item.id !== activeId);
  const reason = offer ? unavailableReason(offer, v) : null;
  const description = offer?.description.trim() ?? '';
  const hasProvider = about !== '' || phone !== '' || website !== '';
  const hasDirections = address !== '' || (lat !== null && lng !== null);
  const provider = hasProvider ? (
    <ProviderCard
      name={offerPage ? name : v.aboutProvider}
      about={about}
      phone={phone}
      website={website}
      logoPath={logo}
      category={categories[0] ?? 'sonstiges'}
    />
  ) : null;

  const facts: Fact[] = offer
    ? [
        { label: v.factWhen, value: offerWhenText(offer, undefined, locale) },
        {
          label: v.factSeats,
          value: seatsLabel(offer.free_seats, locale),
          note: v.perPerson(offer.max_per_user),
          urgent: isFewSeatsLeft(offer.free_seats),
        },
        { label: v.factPay, value: paid ? v.payInAppShort : v.payOnSiteShort },
        ...(myVoucher || reason
          ? []
          : [
              {
                label: v.factCancel,
                value: cancelPolicyText(offer.type, settings?.cancel_deadline_hours, locale),
              },
            ]),
      ]
    : [];

  const choose = (id: string) => {
    haptics.selection();
    scroller.current?.scrollTo({ y: 0, animated: true });
    setActiveId(id);
  };

  const price = offer
    ? formatPrice(offer.deal_price_cents, { omitZeroCents: true, locale })
    : undefined;
  const oldPrice = offer
    ? formatPrice(offer.original_price_cents, { omitZeroCents: true, locale })
    : undefined;
  const buyLabel = paid ? v.book : v.getCode;

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        ref={scroller}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: heroHeight,
          paddingBottom: offer ? buyBarSpace(insets.bottom) : insets.bottom + space[12],
        }}
      >
        <VenueHero
          paths={photos}
          title={offer?.title ?? locationName}
          category={categories[0] ?? 'sonstiges'}
          width={width}
          topInset={insets.top}
          scrollY={scrollY}
        />

        {/* Fotokante: links hängt der Rabatt über, rechts sitzt das Herz in der freien Ecke. */}
        <View style={styles.edge} pointerEvents="box-none">
          {offer ? (
            <View style={styles.discount} accessible>
              <Text maxFontSizeMultiplier={1.2} style={styles.discountText}>
                {formatDiscount(offer.discount_percent, locale)}
              </Text>
            </View>
          ) : null}
          {resolvedLocationId ? (
            <View style={styles.heart}>
              <FavoriteButton locationId={resolvedLocationId} name={name} />
            </View>
          ) : null}
        </View>

        {/* Kopf */}
        <View
          style={styles.title}
          onLayout={({ nativeEvent }) =>
            setTitleEnd(nativeEvent.layout.y + nativeEvent.layout.height)
          }
        >
          {offerPage && offerState === 'loading' ? (
            <View style={styles.titleSkeleton}>
              <Skeleton width="90%" height={34} />
              <Skeleton width="55%" height={34} />
            </View>
          ) : (
            <Text variant="title1" accessibilityRole="header">
              {offer?.title ?? name}
            </Text>
          )}
        </View>
        <View style={styles.byline}>
          <Text variant="body" color="secondary" style={styles.bylineName}>
            {offerPage
              ? [name, subtitle].filter(Boolean).join(' · ')
              : [subtitle, ...categories.map((item) => labels.offerCategory[item]), cityName]
                  .filter(Boolean)
                  .join(' · ')}
          </Text>
          {rating.data ? (
            <RatingText average={rating.data.average_rating} count={rating.data.review_count} />
          ) : null}
        </View>

        <View style={styles.body}>
          {offerPage ? (
            <>
              {offerState === 'offer' ? (
                <FactList facts={facts} style={styles.facts} />
              ) : offerState === 'loading' ? (
                <Skeleton height={180} radius={radii.xl} />
              ) : (
                (errorState ?? (
                  <EmptyState
                    compact
                    figure="pause"
                    title={v.noOfferTitle}
                    message={v.noOfferText}
                  />
                ))
              )}
              {description ? (
                <View style={styles.section}>
                  <SectionHeader title={v.whatToExpect} />
                  <ExpandableText key={activeId} text={description} />
                </View>
              ) : null}
              {provider}
              {others.length > 0 ? (
                <View style={styles.section}>
                  <SectionHeader title={v.moreFrom(name)} />
                  <View style={styles.rows}>
                    {others.map((item) => (
                      <OfferListRow
                        key={item.id}
                        offer={item}
                        showPlace={false}
                        onPress={() => choose(item.id)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          ) : (
            <>
              {list.length > 0 ? (
                <View style={styles.section}>
                  <SectionHeader title={v.offersHere} detail={String(list.length)} />
                  <View style={styles.rows}>
                    {list.map((item) => (
                      <OfferListRow key={item.id} offer={item} showPlace={false} />
                    ))}
                  </View>
                </View>
              ) : offerState === 'loading' ? (
                <Skeleton height={220} radius={radii.xl} />
              ) : offerState === 'error' ? (
                errorState
              ) : (
                <EmptyState compact figure="pause" title={v.noOfferTitle} message={v.noOfferText} />
              )}
              {provider}
            </>
          )}

          {/* Anfahrt: Karte und Adresse, Antippen öffnet die Karten-App */}
          {hasDirections ? (
            <View style={styles.section}>
              <SectionHeader title={v.directions} />
              <LocationCard
                name={locationName}
                address={address}
                lat={lat}
                lng={lng}
                category={categories[0] ?? 'sonstiges'}
              />
            </View>
          ) : null}

          {resolvedLocationId ? (
            <ReviewsSection locationId={resolvedLocationId} locationName={name} />
          ) : null}
          {offer ? <ReportOffer id={offer.id} title={offer.title} place={name} /> : null}
        </View>

        {/* Ähnliches bei anderen Anbietern */}
        {similar.length > 0 ? (
          <View style={styles.similar}>
            <SectionHeader title={v.similarIn(cityName)} inset />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carousel}
              decelerationRate="fast"
              snapToInterval={COMPACT_CARD_WIDTH + space[4]}
              snapToAlignment="start"
            >
              {similar.map((item, index) => (
                <Appear key={item.id} index={index}>
                  <OfferCard offer={item} variant="compact" />
                </Appear>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </Animated.ScrollView>

      <VenueTopBar
        title={offer?.title ?? name}
        scrollY={scrollY}
        photoEnd={heroHeight}
        titleEnd={titleEnd}
        onShare={offer ? () => void shareOffer(offer, locale) : undefined}
      />

      {offer && price && oldPrice ? (
        myVoucher ? (
          <BuyBar
            lead={myVoucher.short_code}
            label={v.showCodeShort}
            accessibilityLabel={v.showCode}
            onPress={() => router.push({ pathname: '/code/[id]', params: { id: myVoucher.id } })}
          />
        ) : reason ? (
          <BuyBarNotice>{reason}</BuyBarNotice>
        ) : (
          <BuyBar
            lead={price}
            was={oldPrice}
            label={buyLabel}
            accessibilityLabel={`${buyLabel}, ${v.sharePrice(price, oldPrice)}`}
            accessibilityHint={needsLogin ? v.loginHint : paid ? v.bookHint : v.claimHint}
            onPress={() => {
              if (needsLogin) router.push('/anmelden');
              else claimSheet.current?.present();
            }}
          />
        )
      ) : null}

      {offer ? <ClaimSheet ref={claimSheet} offer={offer} /> : null}
    </View>
  );
}

const DISCOUNT_HEIGHT = 48;
/** So weit hängt der Rabatt über die untere Fotokante. */
const DISCOUNT_OVERHANG = space[4];

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.default },
  message: { paddingHorizontal: layout.screenPaddingX },
  heroSkeleton: { borderBottomRightRadius: arc.xl },
  loading: { paddingHorizontal: layout.screenPaddingX, paddingTop: space[8], gap: space[3] },

  edge: {
    height: DISCOUNT_HEIGHT,
    marginTop: DISCOUNT_OVERHANG - DISCOUNT_HEIGHT,
    paddingHorizontal: layout.screenPaddingX,
  },
  discount: {
    height: DISCOUNT_HEIGHT,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: space[4],
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.background.inverse,
  },
  discountText: {
    fontFamily: displayFont(800),
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
    color: colors.text.inverse,
    fontVariant: ['tabular-nums'],
  },
  heart: { position: 'absolute', right: space[2], top: -space[3] },

  title: { paddingHorizontal: layout.screenPaddingX, paddingTop: space[5] },
  titleSkeleton: { gap: space[2] },
  byline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: space[3],
    rowGap: space[1],
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: space[2],
  },
  bylineName: { flexShrink: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: space[1] },

  body: { paddingHorizontal: layout.screenPaddingX, paddingTop: space[5], gap: space[10] },
  facts: { marginBottom: -space[3] },
  section: { gap: space[4] },
  rows: { gap: space[5] },
  measure: { position: 'absolute', left: 0, right: 0, opacity: 0 },
  readMore: { alignSelf: 'flex-start', paddingTop: space[2] },
  link: { fontFamily: fonts.semibold, textDecorationLine: 'underline' },

  similar: { gap: space[4], paddingTop: space[10] },
  carousel: { flexDirection: 'row', paddingHorizontal: layout.screenPaddingX, gap: space[4] },
});
