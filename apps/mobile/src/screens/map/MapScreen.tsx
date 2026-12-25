import { LocateFixed } from 'lucide-react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ReduceMotion,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { MapNote, type MapNoteProps } from '@/components/map/MapNote';
import { MapOfferCarousel } from '@/components/map/MapOfferCarousel';
import { MapPlaceTile } from '@/components/map/MapPlaceTile';
import { MapSearchBar } from '@/components/map/MapSearchBar';
import { FilterBar } from '@/components/offers/FilterBar';
import { Button, EmptyState, IconButton, Sheet, Text, type SheetRef } from '@/components/ui';
import { APP_MAP_HTML } from '@/features/map/app-map-html';
import {
  parseMapMessage,
  selectPlaceScript,
  setCenterScript,
  setCitiesScript,
  setInsetScript,
  setPlacesScript,
  showUserScript,
} from '@/features/map/map-html';
import { MAP_PALETTE } from '@/features/map/map-look';
import {
  citySummaries,
  firstIndexAtPlace,
  mapOffers,
  quietKeyOf,
  quietLocations,
  sameCityOffers,
} from '@/features/map/map-logic';
import { getCity, nearestCityId, offersInCity } from '@/features/offers/cities';
import { filterOffers, groupByPlace, placeKeyOf } from '@/features/offers/feed-logic';
import { useOfferFilters } from '@/features/offers/filters-context';
import { useMapLocations, useOffers } from '@/features/offers/queries';
import { useOnboarding } from '@/features/onboarding/onboarding-context';
import { errorMessage } from '@/lib/api-error';
import {
  peekPosition,
  quickPosition,
  watchPositionWhileOpen,
  type Coordinates,
} from '@/lib/location';
import { openWebsite } from '@/lib/open-external';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, duration, layout, space } from '@/theme';

type LocationNotice = 'denied' | 'failed' | null;

/** Länger dreht sich der Ladekreis im Standort-Knopf nie (falls die Karte nichts meldet). */
const LOCATING_MAX_MS = 12_000;
/** Meist ist die Karte schneller da, dann blitzt kein Ladekreis auf. */
const SPINNER_DELAY_MS = 1_500;

// Die Typen der Bibliothek brauchen einen Typparameter, sonst gelten alle Props als unzulässig.
type MapWebView = WebView<object>;

/**
 * Tab „Karte“: jedes Angebot mit freien Plätzen als goldene Nadel (passend zu den Filtern), dazu
 * alle übrigen Orte als weiße. Tipp auf eine Nadel zeigt unten eine Kachel; bei Angeboten führt
 * Wischen zum Angebot links oder rechts daneben.
 */
export function MapScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const m = t.parts.map;
  const webview = useRef<MapWebView>(null);
  const noticeSheet = useRef<SheetRef>(null);

  const { filters, resetFilters, cityId, setCityId } = useOfferFilters();
  const { data, error, refetch } = useOffers();
  const { data: locations, refetch: refetchLocations } = useMapLocations();
  const { mapHintVisible, dismissMapHint } = useOnboarding();

  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  // Angebot oder Ort ohne Angebot, nie beides. Die IDs sind UUIDs und überschneiden sich nicht.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState<LocationNotice>(null);
  // Maße für den Kartenausschnitt: Höhe des Screens, Unterkante der Suchleiste, Oberkante unten.
  const [screenHeight, setScreenHeight] = useState(0);
  const [topInset, setTopInset] = useState(0);
  const [bottomTop, setBottomTop] = useState(0);

  const city = getCity(cityId);
  const cityOffers = offersInCity(data ?? [], cityId);
  // Für Hinweise („In Vilnius gibt es noch nichts …“) zählt nur die gewählte Stadt.
  const visible = filterOffers(cityOffers, filters);
  const cityPinned = mapOffers(visible);
  // Auf der Karte stehen die Nadeln aller Städte (Filter gelten, die Stadtwahl nicht).
  // Nur buchbare Angebote, von West nach Ost. Ausgebuchte erscheinen gar nicht.
  const offers = mapOffers(filterOffers(data ?? [], filters));
  // Erst wenn die Angebote da sind, steht fest, welche Orte gerade keins haben.
  const quiet = data ? quietLocations(locations ?? [], data, filters) : [];
  const placesScript = setPlacesScript(groupByPlace(offers), quiet);
  // Weite Ansicht: eine Sammelnadel pro Stadt.
  const citiesScript = setCitiesScript(citySummaries([...offers, ...quiet]));

  // Fällt das gezeigte Angebot durch einen Filter weg, verschwindet auch die Kachel.
  const selected = selectedId ? offers.find((offer) => offer.id === selectedId) : undefined;
  // Gewischt wird durch die Angebote der Stadt, in der die gezeigte Nadel steht.
  const carouselOffers = sameCityOffers(offers, selected);
  const selectedIndex = selected ? carouselOffers.indexOf(selected) : -1;
  const selectedPlace = quiet.find((location) => location.id === selectedId);
  const selectedKey = selected
    ? placeKeyOf(selected)
    : selectedPlace
      ? quietKeyOf(selectedPlace)
      : null;
  const padding = {
    top: topInset + space[4],
    bottom: selectedKey && bottomTop > 0 ? screenHeight - bottomTop + space[6] : space[6],
  };
  const selectScript = selectPlaceScript(selectedKey, padding);

  // Nadeln neu setzen, sobald die Karte bereit ist oder sich Angebote bzw. Filter ändern.
  useEffect(() => {
    if (mapReady) webview.current?.injectJavaScript(placesScript);
  }, [mapReady, placesScript]);
  useEffect(() => {
    if (mapReady) webview.current?.injectJavaScript(citiesScript);
  }, [mapReady, citiesScript]);

  // Die Quellenangabe steht im Spalt über der Tab-Leiste, dort verdeckt sie nichts.
  const insetScript = setInsetScript(insets.bottom);
  useEffect(() => {
    if (mapReady) webview.current?.injectJavaScript(insetScript);
  }, [mapReady, insetScript]);

  // Auf die gewählte Stadt springen (beim Start und nach jedem Wechsel, auch aus „Entdecken“).
  // Kam der Wechsel vom Standort-Knopf, danach gleich zum eigenen Standort weiter.
  const pendingUser = useRef<Coordinates | null>(null);
  // Sicherheitsnetz: Meldet die Karte nichts zurück, verschwindet der Ladekreis trotzdem.
  const locatingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (locatingTimeout.current) clearTimeout(locatingTimeout.current);
    },
    [],
  );
  const centerScript = setCenterScript(city.center.lat, city.center.lng);
  useEffect(() => {
    if (!mapReady) return;
    const user = pendingUser.current;
    if (user) {
      // Wechsel kam vom Standort-Knopf: gleich zum Standort, die Stadtmitte überspringen.
      pendingUser.current = null;
      webview.current?.injectJavaScript(showUserScript(user.lat, user.lng));
      return;
    }
    webview.current?.injectJavaScript(centerScript);
  }, [mapReady, centerScript]);

  // Ausgewählte Nadel hervorheben und in den sichtbaren Bereich holen.
  useEffect(() => {
    if (mapReady) webview.current?.injectJavaScript(selectScript);
  }, [mapReady, selectScript]);

  const handleMessage = (raw: string) => {
    const message = parseMapMessage(raw);
    if (!message) return;
    switch (message.type) {
      case 'ready':
        setMapReady(true);
        setMapFailed(false);
        break;
      case 'userShown':
        setLocating(false);
        break;
      case 'place': {
        if (mapHintVisible) dismissMapHint();
        const place = quiet.find((location) => quietKeyOf(location) === message.key);
        if (place) {
          haptics.selection();
          setSelectedId(place.id);
          break;
        }
        const index = firstIndexAtPlace(offers, message.key);
        const offer = offers[index];
        if (!offer) break;
        haptics.selection();
        // Gleicher Ort wie die gezeigte Kachel: dort bleiben (z. B. 2. Angebot an der Adresse).
        if (selected && placeKeyOf(selected) === message.key) break;
        setSelectedId(offer.id);
        break;
      }
      case 'dismiss':
        setSelectedId(null);
        break;
      case 'link':
        void openWebsite(message.url);
        break;
      case 'error':
        if (!mapReady) setMapFailed(true);
        break;
    }
  };

  const reloadMap = () => {
    setMapFailed(false);
    setMapReady(false);
    setMapKey((key) => key + 1);
    void refetch();
    void refetchLocations();
  };

  // Eigener Standort: blauen Punkt zeigen und die Stadt dorthin wechseln. Die Stadt gilt
  // für Karte und „Entdecken“ gemeinsam, der Feed springt also mit.
  // Sofort springen (gemerkte oder letzte bekannte Position), die genaue Ortung setzt den
  // Punkt danach nur noch nach, ohne die Karte erneut zu bewegen.
  // Solange die Karte sichtbar ist, die Position im Hintergrund frisch halten. Dann springt
  // der Knopf sofort, statt erst auf die Ortung zu warten.
  useFocusEffect(useCallback(() => watchPositionWhileOpen(), []));

  const jumpToUser = (coords: Coordinates, move = true) => {
    const nextCity = nearestCityId(coords);
    if (move && nextCity !== cityId) {
      // Die Karte springt im Effekt oben direkt zum Standort (nicht erst zur Stadtmitte).
      pendingUser.current = coords;
      setSelectedId(null);
      setCityId(nextCity);
    } else {
      webview.current?.injectJavaScript(showUserScript(coords.lat, coords.lng, move));
    }
  };

  const showMyLocation = async () => {
    if (locating) return;
    haptics.selection();
    // Ab dem Tippen dreht sich ein Ladekreis im Knopf, bis die Karte meldet, dass sie am
    // Standort steht ('userShown'). So sieht man immer, dass etwas passiert.
    setLocating(true);
    if (locatingTimeout.current) clearTimeout(locatingTimeout.current);
    locatingTimeout.current = setTimeout(() => setLocating(false), LOCATING_MAX_MS);

    // Schnellster Weg: Position ist schon bekannt, sofort springen.
    const known = peekPosition();
    if (known) jumpToUser(known);

    const result = await quickPosition();
    if (result.status !== 'ok') {
      if (!known) {
        setLocating(false);
        setNotice(result.status);
        noticeSheet.current?.present();
      }
      return;
    }
    if (!known) jumpToUser(result.coords);
    void result.refined?.then((coords) => {
      if (coords) jumpToUser(coords, false);
    });
  };

  const allSoldOut = visible.length > 0 && visible.every((offer) => offer.free_seats === 0);
  const emptyMessage =
    cityOffers.length === 0
      ? m.noOffersInCity(city.name)
      : visible.length === 0
        ? m.noneForSelection
        : cityPinned.length === 0
          ? allSoldOut
            ? m.allSoldOut
            : m.noAddress
          : null;

  // Unten steht immer nur eins: Kachel, sonst Fehler, sonst „hier ist nichts“, sonst der Tipp.
  const note: MapNoteProps | null =
    !mapReady || mapFailed
      ? null
      : error
        ? {
            figure: 'kabel',
            title: errorMessage(error),
            action: { label: t.common.retry, onPress: () => void refetch() },
          }
        : data && emptyMessage
          ? {
              figure: 'ausguck',
              title: emptyMessage,
              ...(offersInCity(quiet, cityId).length > 0 ? { text: m.quietPlaces } : {}),
              ...(visible.length === 0 && cityOffers.length > 0
                ? { action: { label: t.parts.filter.showAll, onPress: resetFilters } }
                : {}),
            }
          : data && mapHintVisible
            ? {
                figure: 'zeig',
                title: m.hintTitle,
                text: m.hintText,
                close: { label: m.hintClose, onPress: dismissMapHint },
              }
            : null;

  return (
    <View
      style={styles.screen}
      onLayout={(event) => setScreenHeight(event.nativeEvent.layout.height)}
    >
      {mapFailed ? (
        <View style={[styles.fallback, { paddingTop: insets.top + space[20] }]}>
          <EmptyState
            figure="kabel"
            title={m.notLoadedTitle}
            message={m.notLoadedText}
            actionLabel={t.common.retry}
            onAction={reloadMap}
          />
        </View>
      ) : (
        <WebView
          key={mapKey}
          ref={webview}
          source={{ html: APP_MAP_HTML }}
          originWhitelist={['*']}
          style={styles.map}
          onMessage={(event) => handleMessage(event.nativeEvent.data)}
          onError={() => setMapFailed(true)}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setSupportMultipleWindows={false}
          accessibilityLabel={m.mapOf(city.name)}
        />
      )}

      {/* Leeres Papier, bis die Karte gezeichnet ist. Erst wenn es dauert, dreht sich etwas. */}
      {!mapReady && !mapFailed ? (
        <Animated.View
          exiting={FadeOut.duration(duration.base).reduceMotion(ReduceMotion.System)}
          style={styles.loading}
          pointerEvents="none"
        >
          <Animated.View entering={FadeIn.delay(SPINNER_DELAY_MS)}>
            <ActivityIndicator color={colors.accent.strong} />
          </Animated.View>
        </Animated.View>
      ) : null}

      <View
        style={[styles.top, { paddingTop: insets.top + space[2] }]}
        pointerEvents="box-none"
        onLayout={(event) => setTopInset(event.nativeEvent.layout.height)}
      >
        <MapSearchBar>
          {/* Ohne Städtewahl: Die Stadt kommt aus „Entdecken“ oder vom Standort-Knopf. */}
          <FilterBar />
        </MapSearchBar>
      </View>

      {/* Unterer Bereich: SafeAreaView kennt hier auch die Tab-Leiste, die Kachel liegt darüber. */}
      <SafeAreaView
        edges={['bottom']}
        style={styles.bottom}
        pointerEvents="box-none"
        onLayout={(event) => setBottomTop(event.nativeEvent.layout.y)}
      >
        <View pointerEvents="box-none">
          {!mapFailed ? (
            <IconButton
              icon={LocateFixed}
              accessibilityLabel={m.showMyLocation}
              loading={locating}
              onPress={() => void showMyLocation()}
              style={styles.locate}
            />
          ) : null}
          {selected ? (
            <Animated.View
              entering={FadeInDown.duration(duration.base).reduceMotion(ReduceMotion.System)}
              exiting={FadeOutDown.duration(duration.fast).reduceMotion(ReduceMotion.System)}
            >
              <MapOfferCarousel
                // Neue Trefferliste (Filter geändert): Kacheln frisch aufbauen.
                key={carouselOffers.map((offer) => offer.id).join(',')}
                offers={carouselOffers}
                index={selectedIndex}
                onIndexChange={(index) => {
                  const offer = carouselOffers[index];
                  if (!offer) return;
                  haptics.selection();
                  setSelectedId(offer.id);
                }}
              />
            </Animated.View>
          ) : selectedPlace ? (
            <Animated.View
              // Anderer Ort: neue Kachel statt eines stillen Textwechsels.
              key={selectedPlace.id}
              entering={FadeInDown.duration(duration.base).reduceMotion(ReduceMotion.System)}
              exiting={FadeOutDown.duration(duration.fast).reduceMotion(ReduceMotion.System)}
            >
              <MapPlaceTile place={selectedPlace} />
            </Animated.View>
          ) : note ? (
            <MapNote {...note} />
          ) : (
            <View style={styles.bottomSpacer} />
          )}
        </View>
      </SafeAreaView>

      <Sheet
        ref={noticeSheet}
        title={notice === 'denied' ? m.deniedTitle : m.notFoundTitle}
        onDismiss={() => setNotice(null)}
      >
        <Text variant="body" color="secondary">
          {notice === 'denied' ? m.deniedText : m.notFoundText}
        </Text>
        <Button label={m.okay} fullWidth onPress={() => noticeSheet.current?.dismiss()} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: MAP_PALETTE.land },
  map: { flex: 1, backgroundColor: MAP_PALETTE.land },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MAP_PALETTE.land,
  },
  fallback: { flex: 1, backgroundColor: colors.background.default },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  locate: { alignSelf: 'flex-end', marginRight: layout.screenPaddingX },
  // Ohne Kachel bleibt der Standort-Knopf mit etwas Abstand über dem unteren Rand.
  bottomSpacer: { height: space[6] },
});
