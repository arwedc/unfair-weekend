/**
 * Abschnitts-Seite („Auf der Karte“ neben einer Feed-Reihe): die Karte füllt den Bildschirm,
 * darüber liegt die Liste als Blatt, das man frei hoch- und runterzieht. Es bleibt dort liegen,
 * wo man es loslässt (mit etwas Schwung). Die Karte ist sichtbar, bis das Blatt sie ganz verdeckt.
 *  - ganz unten: Titel und das oberste Angebot
 *  - ganz oben: nur die Liste; der Knopf „Karte“ holt die Karte zurück
 * Tippen auf eine Nadel blendet das Blatt aus und zeigt unten eine Vorschau-Kachel wie im
 * Karten-Tab (wischbar durch die Angebote). Das Kreuz holt die Liste in der Startlage zurück.
 */
import { ChevronLeft, Map as MapIcon, X } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import { scheduleOnRN } from 'react-native-worklets';

import { MapOfferCarousel } from '@/components/map/MapOfferCarousel';
import { MAP_TILE_HEIGHT } from '@/components/map/MapOfferTile';
import { OfferListRow, OfferListRowSkeleton } from '@/components/offers/OfferListRow';
import {
  EmptyState,
  GlassSurface,
  IconButton,
  LoadError,
  PressableScale,
  Text,
} from '@/components/ui';
import { APP_MAP_HTML } from '@/features/map/app-map-html';
import {
  fitPlacesScript,
  parseMapMessage,
  selectPlaceScript,
  setInsetScript,
  setPlacesScript,
} from '@/features/map/map-html';
import { MAP_PALETTE } from '@/features/map/map-look';
import { firstIndexAtPlace, mapOffers } from '@/features/map/map-logic';
import { clampSheetTop, isSheetAtTop, sheetBounds } from '@/features/map/sheet-logic';
import { groupByPlace, placeKeyOf } from '@/features/offers/feed-logic';
import { useSectionOffers } from '@/features/offers/use-section-offers';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arc, colors, fonts, layout, radii, shadow, space } from '@/theme';

type MapWebView = WebView<object>;

/** Ruhige Feder ohne Nachschwingen, wie bei System-Sheets. */
const SHEET_SPRING = { damping: 32, stiffness: 320, mass: 1 } as const;
/** Schätzwert, bis der Kopf gemessen ist. */
const DEFAULT_HEAD = 96;
/** Abstand zwischen zwei Angeboten. */
const SEPARATOR_HEIGHT = space[5];
/** Höhe einer Nadel, damit auch die oberste frei unter dem Zurück-Knopf steht. */
const PIN_ROOM = space[12];
/** Weiter als so viele Punkte über den Listenanfang gezogen: Blatt wieder auf Startgröße. */
const PULL_DOWN_TO_SHRINK = 56;
/** Endet ein Zug so nah am oberen Rand, rastet das Blatt ganz oben ein (Liste voll). */
const TOP_MAGNET = 72;
/** Zeit, mit der der Schwung in die Endposition hochgerechnet wird. */
const FLING_PROJECTION_S = 0.18;

export function SectionScreen({ sectionKey }: { sectionKey: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const { t } = useT();
  const m = t.screens.section;
  const { title, offers, error, isPending, refetch } = useSectionOffers(sectionKey);

  const webview = useRef<MapWebView>(null);
  const list = useRef<FlatList<(typeof offers)[number]>>(null);
  const [mapReady, setMapReady] = useState(false);
  // Erst sichtbar, wenn der Ausschnitt auf den Angeboten liegt (sonst blitzt der Startpunkt Münster auf).
  const [mapFitted, setMapFitted] = useState(false);
  // Angebot in der Vorschau-Kachel (nach Tipp auf eine Nadel). Solange gesetzt, ist das Blatt weg.
  const [previewId, setPreviewId] = useState<string | null>(null);
  // Liegt das Blatt ganz oben? Dann scrollt die Liste und der Knopf „Karte“ erscheint.
  const [atTop, setAtTop] = useState(false);
  const [headHeight, setHeadHeight] = useState(DEFAULT_HEAD);
  // Wurde schon gezogen? Vorher folgt das Blatt der gemessenen Startlage.
  const [touched, setTouched] = useState(false);
  // Wo das Blatt nach dem Ziehen liegen blieb. Die Quellenangabe rückt dann nach.
  const [restTop, setRestTop] = useState<number | null>(null);

  const {
    min: minTop,
    start: startTop,
    max: maxTop,
  } = sheetBounds({
    screenHeight: height,
    topInset: insets.top,
    bottomInset: insets.bottom,
    headHeight,
    separatorHeight: SEPARATOR_HEIGHT,
  });

  // Obere Kante des Blatts in Punkten vom Bildschirmrand.
  const sheetTop = useSharedValue(startTop);
  const dragStart = useSharedValue(0);

  const places = groupByPlace(offers);
  const placesScript = setPlacesScript(places);
  // Ausschnitt für die Startlage: Nadeln zwischen Zurück-Knopf und Blatt.
  const fitPadding = {
    top: insets.top + space[16] + PIN_ROOM,
    bottom: height - startTop + space[8],
  };
  const fitScript = fitPlacesScript(places, fitPadding);
  // Die Quellenangabe steht knapp über dem Blatt, in der Vorschau zwischen Kachel und Rand.
  const previewBottom = Math.max(insets.bottom, space[5]) + space[4];
  const insetScript = setInsetScript(
    previewId ? previewBottom - space[8] : height - (restTop ?? startTop),
  );
  useEffect(() => {
    if (mapReady) webview.current?.injectJavaScript(insetScript);
  }, [mapReady, insetScript]);

  // Nadeln setzen und den Ausschnitt so wählen, dass alle zu sehen sind.
  useEffect(() => {
    if (!mapReady) return;
    webview.current?.injectJavaScript(placesScript);
    webview.current?.injectJavaScript(fitScript);
    // Kurz warten, bis die Karte den neuen Ausschnitt gezeichnet hat, dann einblenden.
    const timer = setTimeout(() => setMapFitted(true), 120);
    return () => clearTimeout(timer);
  }, [mapReady, placesScript, fitScript]);

  // Grenzen ändern sich, wenn Kopf oder Zeile gemessen sind: Blatt in den Grenzen halten.
  useEffect(() => {
    // Während der Vorschau liegt das Blatt bewusst unter dem Bildschirm.
    if (previewId) return;
    if (sheetTop.get() > maxTop) sheetTop.set(maxTop);
    else if (!touched) sheetTop.set(startTop);
    // Nur bei neuen Maßen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startTop, maxTop, touched]);

  // Aus dem Gesten-Worklet: merken, ob das Blatt jetzt ganz oben liegt.
  const markAtTop = (top: boolean) => {
    setTouched(true);
    if (top && !atTop) haptics.selection();
    setAtTop(top);
  };

  const slideSheet = (target: number) =>
    sheetTop.set(reduceMotion ? withTiming(target) : withSpring(target, SHEET_SPRING));

  // Blatt animiert an eine Stelle bewegen, wo es liegen bleibt (Knopf „Karte“, Tipp auf den Griff).
  const moveTo = (target: number) => {
    setTouched(true);
    setRestTop(target);
    slideSheet(target);
    setAtTop(isSheetAtTop(target, minTop));
  };

  // Verlässt das Blatt die oberste Lage, beginnt die Liste wieder oben (oberstes Angebot sichtbar).
  useEffect(() => {
    if (!atTop) list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [atTop]);

  // Vorschau: buchbare Angebote mit Ort, von West nach Ost wie im Karten-Tab.
  const previewOffers = mapOffers(offers);
  const preview = previewId ? previewOffers.find((offer) => offer.id === previewId) : undefined;
  // Nach dem Nachladen weg, z. B. weil man selbst den letzten Platz geholt hat: Vorschau zu.
  if (previewId !== null && !preview) setPreviewId(null);
  const previewIndex = preview ? previewOffers.indexOf(preview) : -1;
  // Platz unten für die Kachel, damit die gewählte Nadel darüber sichtbar bleibt.
  const previewPadding = {
    top: insets.top + space[16],
    bottom: previewBottom + MAP_TILE_HEIGHT + space[12],
  };

  const showPreview = (offerId: string, placeKey: string | null) => {
    setPreviewId(offerId);
    webview.current?.injectJavaScript(selectPlaceScript(placeKey, previewPadding));
  };

  // Kreuz oder Tipp auf freie Karte.
  const closePreview = () => setPreviewId(null);

  // Geht die Vorschau zu, egal warum: Nadel abwählen, Ausschnitt und Liste wieder wie am Anfang.
  const previewOpen = previewId !== null;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !previewOpen) {
      webview.current?.injectJavaScript(selectPlaceScript(null, { top: 0, bottom: 0 }));
      webview.current?.injectJavaScript(fitPlacesScript(places, fitPadding, true));
      slideSheet(startTop);
    }
    wasOpen.current = previewOpen;
    // Nur beim Öffnen und Schließen, nicht bei neuen Maßen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewOpen]);

  const panConfig = (enabled: boolean) => ({
    enabled,
    activeOffsetY: [-8, 8] as [number, number],
    failOffsetX: [-16, 16] as [number, number],
    onActivate: () => {
      'worklet';
      cancelAnimation(sheetTop);
      dragStart.set(sheetTop.get());
    },
    onUpdate: (event: { translationY: number }) => {
      'worklet';
      sheetTop.set(clampSheetTop(dragStart.get() + event.translationY, minTop, maxTop));
    },
    onDeactivate: (event: { velocityY: number }) => {
      'worklet';
      const top = sheetTop.get();
      const projected = top + event.velocityY * FLING_PROJECTION_S;
      // Nah am oberen Rand oder kräftig nach oben gewischt: ganz oben einrasten.
      if (projected <= minTop + TOP_MAGNET) {
        sheetTop.set(
          reduceMotion
            ? withTiming(minTop)
            : withSpring(minTop, { ...SHEET_SPRING, velocity: event.velocityY }),
        );
        scheduleOnRN(markAtTop, true);
        return;
      }
      // Über den unteren Rand gezogen: zurück an die unterste Lage.
      if (top >= maxTop) {
        sheetTop.set(reduceMotion ? withTiming(maxTop) : withSpring(maxTop, SHEET_SPRING));
        scheduleOnRN(markAtTop, false);
        scheduleOnRN(setRestTop, maxTop);
        return;
      }
      // Sonst bleibt das Blatt liegen, wo man es loslässt, mit etwas Schwung.
      if (reduceMotion) {
        scheduleOnRN(setRestTop, top);
      } else {
        sheetTop.set(
          withDecay({ velocity: event.velocityY, clamp: [minTop + TOP_MAGNET, maxTop] }, () => {
            scheduleOnRN(setRestTop, sheetTop.get());
          }),
        );
      }
      scheduleOnRN(markAtTop, false);
    },
  });
  // Griff und Titel ziehen immer; die Liste zieht das Blatt nur, solange es nicht ganz oben
  // liegt (dort scrollt sie stattdessen).
  const handlePan = usePanGesture(panConfig(true));
  const listPan = usePanGesture(panConfig(!atTop));

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: sheetTop.get() }] }));

  const handleMessage = (raw: string) => {
    const message = parseMapMessage(raw);
    if (!message) return;
    if (message.type === 'ready') setMapReady(true);
    if (message.type === 'dismiss' && previewId) closePreview();
    if (message.type === 'place') {
      const index = firstIndexAtPlace(previewOffers, message.key);
      const offer = previewOffers[index];
      if (!offer) return;
      haptics.selection();
      // Das Blatt fährt nach unten aus dem Bild, die Vorschau-Kachel übernimmt. Danach kommt es in
      // die Startlage zurück, die Quellenangabe der Karte richtet sich schon jetzt danach.
      slideSheet(height);
      setAtTop(false);
      setRestTop(null);
      showPreview(offer.id, message.key);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const onHeadLayout = (event: LayoutChangeEvent) =>
    setHeadHeight(Math.round(event.nativeEvent.layout.height));

  const hasOffers = offers.length > 0;

  const backButton = (
    <GlassSurface style={[styles.back, { top: insets.top + space[2] }]}>
      <IconButton
        variant="plain"
        icon={ChevronLeft}
        iconSize={28}
        accessibilityLabel={m.back}
        onPress={back}
        style={styles.backButton}
      />
    </GlassSurface>
  );

  // Ohne Angebote gibt es nichts auf der Karte: eine ruhige Seite statt eines halben Blatts.
  if (!isPending && !hasOffers) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + space[16] }]}>
        {error ? (
          <LoadError error={error} onRetry={() => void refetch()} />
        ) : (
          <EmptyState figure="pause" title={m.emptyTitle} message={m.emptyText} />
        )}
        {backButton}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.mapWrap}>
        {hasOffers ? (
          <WebView<object>
            ref={webview}
            source={{ html: APP_MAP_HTML }}
            originWhitelist={['*']}
            style={[styles.map, !mapFitted && styles.mapLoading]}
            onMessage={(event) => handleMessage(event.nativeEvent.data)}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            setSupportMultipleWindows={false}
            accessibilityLabel={m.showMapAria}
          />
        ) : null}
      </View>

      {/* Das Blatt reicht nie höher als unter den Zurück-Knopf; so passt die Höhe genau. */}
      <Animated.View style={[styles.sheet, { height: height - minTop }, sheetStyle]}>
        <GestureDetector gesture={handlePan}>
          <View onLayout={onHeadLayout}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={atTop ? m.showMapAria : m.expandAria}
              onPress={() => moveTo(atTop ? startTop : minTop)}
              pressedScale={1}
              style={styles.grabberHit}
            >
              <View style={styles.grabber} />
            </PressableScale>
            <View style={styles.header}>
              <Text variant="title1" accessibilityRole="header" numberOfLines={2}>
                {title}
              </Text>
              {!isPending && hasOffers ? (
                <Text variant="subhead" color="secondary">
                  {m.count(offers.length)}
                </Text>
              ) : null}
            </View>
          </View>
        </GestureDetector>

        <GestureDetector gesture={listPan}>
          <FlatList
            ref={list}
            data={isPending ? [] : offers}
            keyExtractor={(offer) => offer.id}
            renderItem={({ item }) => <OfferListRow offer={item} />}
            ListEmptyComponent={
              <View style={styles.skeletons}>
                <OfferListRowSkeleton />
                <OfferListRowSkeleton />
                <OfferListRowSkeleton />
              </View>
            }
            ItemSeparatorComponent={Separator}
            scrollEnabled={atTop}
            onScrollEndDrag={(event) => {
              // Ganz oben und über den Listenanfang hinaus nach unten gezogen: Karte wieder zeigen.
              if (atTop && event.nativeEvent.contentOffset.y < -PULL_DOWN_TO_SHRINK) {
                moveTo(startTop);
              }
            }}
            style={styles.list}
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space[20] }]}
            showsVerticalScrollIndicator={false}
          />
        </GestureDetector>
      </Animated.View>

      {/* Gleiches Glas wie Stadt-Kachel und Lupe in „Entdecken“. */}
      {backButton}

      {preview ? (
        <View style={[styles.preview, { bottom: previewBottom }]}>
          <GlassSurface style={styles.close}>
            <IconButton
              variant="plain"
              icon={X}
              accessibilityLabel={m.closePreview}
              onPress={closePreview}
              style={styles.closeButton}
            />
          </GlassSurface>
          <MapOfferCarousel
            // Neue Trefferliste: Kacheln frisch aufbauen.
            key={previewOffers.map((offer) => offer.id).join(',')}
            offers={previewOffers}
            index={previewIndex}
            onIndexChange={(index) => {
              const offer = previewOffers[index];
              if (!offer || offer.id === previewId) return;
              haptics.selection();
              showPreview(offer.id, placeKeyOf(offer));
            }}
          />
        </View>
      ) : null}

      {hasOffers && atTop ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={m.showMapAria}
          onPress={() => moveTo(startTop)}
          style={[styles.toggle, { bottom: insets.bottom + space[4] }]}
        >
          <MapIcon size={18} color={colors.text.inverse} strokeWidth={2.5} />
          <Text variant="subhead" style={styles.toggleText}>
            {m.showMap}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.default },
  mapWrap: { ...StyleSheet.absoluteFill, backgroundColor: MAP_PALETTE.land },
  map: { flex: 1, backgroundColor: MAP_PALETTE.land },
  mapLoading: { opacity: 0 },
  sheet: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background.default,
    borderTopLeftRadius: radii['2xl'],
    borderTopRightRadius: arc.lg,
    borderCurve: 'continuous',
    boxShadow: shadow.sheet,
  },
  grabberHit: { alignItems: 'center', paddingTop: space[2], paddingBottom: space[3] },
  grabber: {
    width: 40,
    height: 5,
    borderRadius: radii.full,
    backgroundColor: colors.border.strong,
  },
  header: {
    gap: space[1],
    // Rechts Platz für den Bogen, damit lange Titel nicht hineinlaufen.
    paddingLeft: layout.screenPaddingX,
    paddingRight: space[12],
    paddingBottom: space[4],
  },
  list: { flex: 1 },
  content: { paddingHorizontal: layout.screenPaddingX },
  skeletons: { gap: SEPARATOR_HEIGHT },
  separator: { height: SEPARATOR_HEIGHT },
  back: { position: 'absolute', left: layout.screenPaddingX, width: 48, height: 48 },
  preview: { position: 'absolute', left: 0, right: 0, gap: space[2] },
  close: { alignSelf: 'flex-end', marginRight: layout.screenPaddingX, width: 40, height: 40 },
  closeButton: { width: 40, height: 40 },
  backButton: { width: 48, height: 48 },
  toggle: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[5],
    height: 48,
    borderRadius: radii.full,
    backgroundColor: colors.background.inverse,
    boxShadow: shadow.floating,
  },
  toggleText: { fontFamily: fonts.bold, color: colors.text.inverse },
});
