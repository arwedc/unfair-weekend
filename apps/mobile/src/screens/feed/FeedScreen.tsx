import { useRouter } from 'expo-router';
import { ChevronDown, MapPin, Search, X } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { Keyboard, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryRow } from '@/components/feed/CategoryRow';
import { DealOfDay } from '@/components/feed/DealOfDay';
import { FeedEnd } from '@/components/feed/FeedEnd';
import { FeedStage } from '@/components/feed/FeedStage';
import { LiveDot } from '@/components/feed/LiveDot';
import {
  CardRow,
  CrewStage,
  ListRows,
  MiniRow,
  PercentRow,
  RankedRow,
} from '@/components/feed/section-layouts';
import { CityMenu, fallbackCity } from '@/components/offers/CityMenu';
import { OfferMetaProvider } from '@/components/offers/offer-meta';
import { OfferCard, OfferCardSkeleton } from '@/components/offers/OfferCard';
import {
  Appear,
  EmptyState,
  FadeEdge,
  GlassSurface,
  IconButton,
  Input,
  SectionHeader,
  Text,
} from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { getCity, offersInCity } from '@/features/offers/cities';
import {
  buildSections,
  dayPart,
  filterOffers,
  hasActiveFilters,
  isListMode,
  pickDealOfTheDay,
  ratingsFromOffers,
  sectionsByCategory,
  type FeedSection,
} from '@/features/offers/feed-logic';
import { useOfferFilters } from '@/features/offers/filters-context';
import { useOffers } from '@/features/offers/queries';
import { useCityFromLocation } from '@/features/offers/use-location-city';
import { errorMessage, isOffline } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, layout, space } from '@/theme';

/** Welche Darstellung eine Reihe bekommt. Alles andere (z. B. Kategorien) sind große Karten. */
const SECTION_LAYOUTS: Record<string, typeof CardRow> = {
  trending: RankedRow,
  rabatt: PercentRow,
  neu: MiniRow,
  guenstig: ListRows,
};

/** Ein Abschnitt mit Titel. Der Karten-Knopf rechts öffnet alle Angebote des Abschnitts mit Karte. */
function Section({ section }: { section: FeedSection }) {
  const { t } = useT();
  const router = useRouter();
  const Layout = SECTION_LAYOUTS[section.key] ?? CardRow;
  const crew = section.key === 'crew';
  return (
    <View style={styles.section}>
      {crew ? (
        <CrewStage title={section.title} />
      ) : (
        <SectionHeader
          title={section.title}
          inset
          accessory={section.key === 'last-minute' ? <LiveDot /> : undefined}
          onMore={() => router.push({ pathname: '/abschnitt/[key]', params: { key: section.key } })}
          moreAccessibilityLabel={t.screens.feed.showAllAria(section.title)}
        />
      )}
      <Layout offers={section.offers} />
    </View>
  );
}

function LoadingState() {
  const { t } = useT();
  return (
    <View style={styles.loading} accessibilityLabel={t.screens.feed.loading} accessible>
      <View style={styles.skeletonRow}>
        <OfferCardSkeleton variant="compact" />
        <OfferCardSkeleton variant="compact" />
      </View>
      <View style={styles.inset}>
        <OfferCardSkeleton />
      </View>
    </View>
  );
}

/**
 * Weißer Verlauf hinter Stadt und Suche. Über der goldenen Bühne unsichtbar, danach blendet er ein,
 * damit alles, was unter den Kacheln durchscrollt, sauber verschwindet.
 */
function TopFade({ scrollY, stageEnd }: { scrollY: SharedValue<number>; stageEnd: number }) {
  const style = useAnimatedStyle(() => ({
    opacity:
      stageEnd <= 0
        ? 1
        : interpolate(
            scrollY.get(),
            [stageEnd - space[16], stageEnd - space[4]],
            [0, 1],
            Extrapolation.CLAMP,
          ),
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.fade, style]}>
      <FadeEdge edge="top" style={styles.fill} />
    </Animated.View>
  );
}

/**
 * Tab „Entdecken“: goldene Bühne mit Begrüßung, Kategorien, dann Abschnitte (Zeit, Themen) in
 * wechselnden Darstellungen. Eine Liste gibt es nur bei Kategorie oder Suche.
 *
 * Die Kopfzeile steht bewusst vor der Liste: So findet die native Tab-Leiste auf iOS keine
 * ScrollView in der „ersten Kette“ und setzt oben keinen zweiten Abstand. Den Platz für die
 * Tab-Leiste unten setzt die Liste deshalb selbst.
 */
export function FeedScreen() {
  const insets = useSafeAreaInsets();
  const { t, locale, labels } = useT();
  const m = t.screens.feed;
  const { filters, setFilters, resetFilters, cityId, setCityId } = useOfferFilters();
  const { data, error, isPending, isRefetching, refetch } = useOffers();
  const [searchOpen, setSearchOpen] = useState(false);
  // Höhe des schwebenden Kopfs, damit der Feed darunter beginnt. Startwert, bis er gemessen ist.
  const [topHeight, setTopHeight] = useState(insets.top + TOP_ROW_HEIGHT);
  const [stageHeight, setStageHeight] = useState(0);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });
  // Beim App-Start die Stadt des eigenen Standorts wählen (danach von Hand änderbar).
  useCityFromLocation();

  const city = getCity(cityId);
  // Begrüßung: Vorname aus dem Profil, sonst die Stadt. Tageszeit nach Berliner Uhr.
  const { account } = useAuth();
  const firstName = account?.firstName.trim() || null;
  const part = dayPart();
  const cityOffers = offersInCity(data ?? [], cityId);
  const listMode = isListMode(filters);
  const filtering = hasActiveFilters(filters);
  const visible = filterOffers(cityOffers, filters);
  // Für „Community-Lieblinge“: Bewertungen der Anbieter in dieser Stadt.
  const ratings = ratingsFromOffers(cityOffers);
  // Mehrere Kategorien (ohne Suche): je Kategorie eine Reihe zum Wischen, untereinander.
  const byCategory = filters.categories.length > 1 && filters.query.trim() === '';
  // Ohne Kategorie und Suche ist `visible` nur nach Zeit eingegrenzt: Die Abschnitte folgen dem Tag.
  const sections: FeedSection[] = isPending
    ? []
    : byCategory
      ? sectionsByCategory(visible, filters.categories).map(({ category, offers }) => ({
          key: `kategorie-${category}`,
          title: labels.offerCategory[category],
          offers,
        }))
      : listMode
        ? []
        : buildSections(visible, { locale, ratings, now: new Date() });
  // Bei Kategorie-Reihen steht darunter keine zweite, lange Liste.
  // Ohne Kategorie und Suche nur Reihen; bei mehreren Kategorien eine Reihe pro Kategorie.
  const listItems = isPending || byCategory || !listMode ? [] : visible;
  // Übersicht ohne Filter: ein großer „Deal des Tages“ nach der ersten Reihe bricht das Raster auf.
  const dealOfDay = !isPending && !listMode && !byCategory ? pickDealOfTheDay(visible) : null;
  // Die Übersicht endet mit dem Stadtplan, eine Trefferliste einfach mit dem letzten Treffer.
  const closing = !listMode && sections.length > 0;
  const showSearch = searchOpen || filters.query !== '';

  const toggleSearch = () => {
    if (showSearch) {
      Keyboard.dismiss();
      setFilters({ query: '' });
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
    }
  };

  const listTitle =
    filters.categories.length === 1 && filters.categories[0] && filters.query.trim() === ''
      ? labels.offerCategory[filters.categories[0]]
      : m.forYou;

  // Beim Suchen macht die Bühne Platz, damit die Treffer über der Tastatur stehen.
  const stage = !showSearch;

  // Kopf schwebt über dem Feed: zwei leicht durchsichtige Kacheln wie die Tab-Leiste.
  const top = (
    <View
      style={[styles.top, { paddingTop: insets.top + space[1] }]}
      onLayout={(event) => setTopHeight(event.nativeEvent.layout.height)}
      pointerEvents="box-none"
    >
      <TopFade scrollY={scrollY} stageEnd={stage ? stageHeight - topHeight : 0} />
      <View style={styles.titleRow} pointerEvents="box-none">
        <CityMenu style={styles.cityMenu}>
          <GlassSurface style={styles.cityTile}>
            <View
              style={styles.cityButton}
              accessible
              accessibilityRole="button"
              accessibilityLabel={m.cityAria(city.name)}
              accessibilityHint={m.cityHint}
            >
              <MapPin size={18} strokeWidth={2.5} color={colors.text.primary} />
              <Text variant="headline" numberOfLines={1} style={styles.cityName}>
                {city.name}
              </Text>
              <ChevronDown size={18} strokeWidth={2.5} color={colors.text.primary} />
            </View>
          </GlassSurface>
        </CityMenu>
        <GlassSurface style={styles.searchButton}>
          <IconButton
            variant="plain"
            icon={showSearch ? X : Search}
            accessibilityLabel={showSearch ? m.closeSearch : m.search}
            onPress={toggleSearch}
            style={styles.searchButton}
          />
        </GlassSurface>
      </View>

      {showSearch ? (
        <GlassSurface style={styles.searchField}>
          <Input
            shape="pill"
            icon={Search}
            placeholder={m.searchPlaceholder}
            accessibilityLabel={m.search}
            value={filters.query}
            onChangeText={(query) => setFilters({ query })}
            returnKeyType="search"
            autoCorrect={false}
            autoFocus={searchOpen}
            clearButtonMode="while-editing"
          />
        </GlassSurface>
      ) : null}
    </View>
  );

  const header = (
    <View style={styles.header}>
      <View style={styles.intro}>
        {stage ? (
          <View onLayout={(event) => setStageHeight(event.nativeEvent.layout.height)}>
            <FeedStage
              greeting={m.greeting(part, firstName, city.name)}
              question={m.greetingQuestion(part)}
              topInset={topHeight}
            />
          </View>
        ) : (
          <View style={{ height: topHeight }} />
        )}
        <CategoryRow />
      </View>

      {isPending ? <LoadingState /> : null}

      {sections.map((section, index) => (
        <Fragment key={section.key}>
          <Section section={section} />
          {index === 0 && dealOfDay ? <DealOfDay offer={dealOfDay} /> : null}
        </Fragment>
      ))}
      {sections.length === 0 && dealOfDay ? <DealOfDay offer={dealOfDay} /> : null}

      {listItems.length > 0 ? (
        <SectionHeader title={listTitle} detail={m.count(visible.length)} inset />
      ) : null}
    </View>
  );

  const empty = isPending ? null : error ? (
    <EmptyState
      figure="kabel"
      title={isOffline(error) ? t.common.noNetwork : t.common.failed}
      message={errorMessage(error)}
      actionLabel={t.common.retry}
      onAction={() => void refetch()}
    />
  ) : cityOffers.length === 0 && !city.launched ? (
    <EmptyState
      figure="nadel"
      title={m.comingSoonTitle(city.name)}
      message={m.comingSoonText}
      actionLabel={m.switchCity(fallbackCity(cityId).name)}
      onAction={() => setCityId(fallbackCity(cityId).id)}
    />
  ) : filtering && cityOffers.length > 0 ? (
    <EmptyState
      figure="ausguck"
      title={m.nothingFoundTitle}
      message={m.nothingFoundText}
      actionLabel={m.resetFilters}
      onAction={() => {
        resetFilters();
        setSearchOpen(false);
      }}
    />
  ) : (
    <EmptyState figure="pause" title={m.quietTitle} message={m.quietText} />
  );

  return (
    <OfferMetaProvider ratings={ratings}>
      <View style={styles.screen}>
        <Animated.FlatList
          onScroll={onScroll}
          scrollEventThrottle={16}
          // Ohne Kategorie und Suche zeigt der Feed nur die Reihen, keine Liste darunter.
          data={listItems}
          keyExtractor={(offer) => offer.id}
          renderItem={({ item, index }) => (
            <Appear index={index} style={styles.inset}>
              <OfferCard offer={item} priority={index < 2 ? 'high' : 'normal'} />
            </Appear>
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={
            (listMode && !byCategory) || sections.length === 0 ? (empty ?? undefined) : undefined
          }
          ListFooterComponent={closing ? <FeedEnd /> : undefined}
          ItemSeparatorComponent={Separator}
          style={styles.list}
          contentContainerStyle={closing ? undefined : { paddingBottom: insets.bottom + space[8] }}
          scrollIndicatorInsets={{ top: topHeight }}
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                haptics.selection();
                void refetch();
              }}
              tintColor={colors.accent.strong}
              colors={[colors.accent.strong]}
              progressViewOffset={topHeight}
            />
          }
        />
        {top}
      </View>
    </OfferMetaProvider>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

/** Stadt-Kachel und Suche samt Luft darüber und darunter. */
const TOP_ROW_HEIGHT = space[1] + 48 + space[2];

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.default },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: space[2],
    paddingHorizontal: layout.screenPaddingX,
    paddingBottom: space[2],
  },
  // Reicht etwas unter die Kacheln, damit der Übergang weich ausläuft.
  fade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: -space[2] },
  fill: { flex: 1 },
  // Leicht durchsichtige Kachel, wie die Tab-Leiste unten.
  // Glas wie die Tab-Leiste kommt aus GlassSurface; hier nur Größe und Platz.
  cityTile: { alignSelf: 'flex-start' },
  searchButton: { width: 48, height: 48 },
  searchField: { padding: space[1] },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
    // Kein eigener Rand: Der schwebende Kopf (styles.top) setzt ihn schon, links wie rechts gleich.
  },
  cityMenu: { flexShrink: 1 },
  cityButton: {
    minHeight: 48,
    paddingLeft: space[3],
    paddingRight: space[3],
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
  },
  cityName: { flexShrink: 1 },
  list: { flex: 1, backgroundColor: colors.background.default },
  header: { gap: space[10], paddingBottom: space[4] },
  intro: { gap: space[3] },
  inset: { paddingHorizontal: layout.screenPaddingX },
  section: { gap: space[4] },
  skeletonRow: { flexDirection: 'row', paddingHorizontal: layout.screenPaddingX, gap: space[4] },
  loading: { gap: space[8] },
  separator: { height: space[8] },
});
