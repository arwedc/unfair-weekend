/**
 * Karte als Webseite (MapLibre GL JS) für die WebView.
 *
 * Warum WebView: Die native MapLibre-Bibliothek läuft nicht in Expo Go (siehe docs/SPEC-APP.md, Annahmen).
 * Kacheln und Stil kommen von OpenFreeMap, ohne API-Key. Die Seite spricht per postMessage mit der App.
 */
import type { OfferCategory } from '@repo/shared';

import type { OfferPlace } from '../offers/feed-logic';
import type { MapLocation } from '../offers/types';

import { quietKeyOf, type CitySummary } from './map-logic';
import { ATTRIBUTION_HALO, MAP_LOOK, MAP_LOOK_SCRIPT, MAP_PALETTE, QUIET_PIN } from './map-look';
import { placeCategory } from './pin-goods';

/**
 * MapLibre GL JS aus der 5er-Reihe (wird weiter gepflegt, npm-Tag `latest-5`).
 * Nicht auf 6 anheben: Ab Version 6 gibt es nur noch ES-Module (`.mjs`) und keine
 * `dist/maplibre-gl.js` mehr, die sich per <script> in die WebView laden lässt.
 */
const MAPLIBRE_VERSION = '5.24.1';

/** Zwei CDNs: Fällt das erste aus, lädt die Seite die Bibliothek vom zweiten. */
export const MAPLIBRE_CDNS = [
  `https://unpkg.com/maplibre-gl@${MAPLIBRE_VERSION}/dist`,
  `https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist`,
] as const;

/** Rathaus Münster als Kartenmitte. */
export const MUENSTER_CENTER = { lat: 51.9607, lng: 7.6261 } as const;
export const DEFAULT_ZOOM = 12.2;

/** Pflichtangabe von OpenFreeMap. Steht zusätzlich fest in der Karte. */
export const MAP_ATTRIBUTION = 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap';

/** Freiraum am Kartenrand (Suchleiste oben, Kachel unten), damit die Nadel sichtbar mittig landet. */
export interface MapPadding {
  top: number;
  bottom: number;
}

/** Nachrichten der Karte an die App. */
export type MapMessage =
  | { type: 'ready' }
  | { type: 'place'; key: string }
  | { type: 'dismiss' }
  /** Die Karte ist am eigenen Standort angekommen (Ladesymbol im Knopf ausblenden). */
  | { type: 'userShown' }
  | { type: 'link'; url: string }
  | { type: 'error'; message: string };

export function parseMapMessage(raw: string): MapMessage | null {
  try {
    const value = JSON.parse(raw) as {
      type?: unknown;
      key?: unknown;
      url?: unknown;
      message?: unknown;
    };
    switch (value.type) {
      case 'ready':
      case 'dismiss':
      case 'userShown':
        return { type: value.type };
      case 'place':
        return typeof value.key === 'string' ? { type: 'place', key: value.key } : null;
      case 'link':
        return typeof value.url === 'string' ? { type: 'link', url: value.url } : null;
      case 'error':
        return {
          type: 'error',
          message: typeof value.message === 'string' ? value.message : '',
        };
      default:
        return null;
    }
  } catch {
    return null;
  }
}

interface PlaceFeature {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: { key: string; count: number; category: OfferCategory | typeof QUIET_PIN };
}

/**
 * Standorte als GeoJSON für die Nadeln (eine Nadel pro Adresse, keine Gruppen, Gegenstand nach
 * Kategorie). `quiet` sind Orte, die gerade nichts anbieten: Sie bekommen eine helle Nadel.
 */
export function placesToGeoJson(
  places: readonly OfferPlace[],
  quiet: readonly MapLocation[] = [],
): {
  type: 'FeatureCollection';
  features: PlaceFeature[];
} {
  return {
    type: 'FeatureCollection',
    features: [
      ...places.map((place): PlaceFeature => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [place.lng, place.lat] },
        properties: {
          key: place.key,
          count: place.offers.length,
          category: placeCategory(place),
        },
      })),
      ...quiet.map((location): PlaceFeature => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [location.lng, location.lat] },
        properties: { key: quietKeyOf(location), count: 0, category: QUIET_PIN },
      })),
    ],
  };
}

/** Zeilentrenner U+2028/U+2029 beenden in JavaScript eine Zeile und würden das Skript zerbrechen. */
const LINE_SEPARATORS = new RegExp('[' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');

/** JSON so einbetten, dass es in einem <script> oder injectJavaScript sicher ist. */
export function toScriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(LINE_SEPARATORS, '');
}

/**
 * Bis zu dieser Zoomstufe (weite Ansicht, z. B. Europa) zeigt die Karte eine Nadel pro
 * Stadt statt der einzelnen Angebote. Ein Tipp darauf zoomt in die Stadt.
 */
export const CITY_PIN_MAX_ZOOM = 8;

/** Befehl für die WebView: Sammelnadeln der Städte ersetzen. */
export function setCitiesScript(cities: readonly CitySummary[]): string {
  const geojson = {
    type: 'FeatureCollection',
    features: cities.map((city) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [city.lng, city.lat] },
      properties: { id: city.id, name: city.name },
    })),
  };
  return `window.setCities && window.setCities(${toScriptJson(geojson)}); true;`;
}

/** Befehl für die WebView: Nadeln ersetzen. */
export function setPlacesScript(
  places: readonly OfferPlace[],
  quiet: readonly MapLocation[] = [],
): string {
  return `window.setPlaces && window.setPlaces(${toScriptJson(placesToGeoJson(places, quiet))}); true;`;
}

/**
 * Befehl für die WebView: Nadel hervorheben und die Karte so verschieben, dass sie
 * zwischen Suchleiste und Kachel sichtbar ist. `null` hebt die Auswahl auf.
 */
export function selectPlaceScript(key: string | null, padding: MapPadding): string {
  return `window.selectPlace && window.selectPlace(${toScriptJson(key)}, ${toScriptJson(padding)}); true;`;
}

/**
 * Befehl für die WebView: So viel Platz braucht die App unten (Tab-Leiste, Kachel). Die
 * Quellenangabe rückt darüber und bleibt immer lesbar.
 */
export function setInsetScript(bottom: number): string {
  return `window.setInset && window.setInset(${toScriptJson(Math.max(0, Math.round(bottom)))}); true;`;
}

/**
 * Befehl für die WebView: Ausschnitt so wählen, dass alle Orte zu sehen sind.
 * `padding` hält die Nadeln frei von Knöpfen oben und der Liste unten. `animate` fährt hin,
 * statt zu springen.
 */
export function fitPlacesScript(
  places: readonly OfferPlace[],
  padding: MapPadding,
  animate = false,
): string {
  const coords = places.map((place) => [place.lng, place.lat]);
  return `window.fitPlaces && window.fitPlaces(${toScriptJson(coords)}, ${toScriptJson(padding)}, ${animate}); true;`;
}

/** Befehl für die WebView: ohne Animation auf eine Stadt springen (Zoom wie beim Start). */
export function setCenterScript(lat: number, lng: number): string {
  return `window.setCenter && window.setCenter(${toScriptJson([lng, lat])}); true;`;
}

/**
 * Befehl für die WebView: eigenen Standort zeigen. `move: false` setzt nur den Punkt neu
 * (genauere Ortung kam nach), ohne die Karte zu bewegen.
 */
export function showUserScript(lat: number, lng: number, move = true): string {
  return `window.showUser && window.showUser(${toScriptJson([lng, lat])}, ${move}); true;`;
}

/** So viel größer ist die gewählte Nadel. */
const PICKED_SCALE = 1.3;

export function buildMapHtml(options: { styleUrl: string }): string {
  const config = toScriptJson({
    styleUrl: options.styleUrl,
    center: [MUENSTER_CENTER.lng, MUENSTER_CENTER.lat],
    zoom: DEFAULT_ZOOM,
    cityPinMaxZoom: CITY_PIN_MAX_ZOOM,
    pickedScale: PICKED_SCALE,
    quiet: QUIET_PIN,
    look: MAP_LOOK,
  });
  const [cdn, fallbackCdn] = MAPLIBRE_CDNS;

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${cdn}/maplibre-gl.css" onerror="this.onerror=null;this.href='${fallbackCdn}/maplibre-gl.css'">
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; }
  body { background: ${MAP_PALETTE.land}; -webkit-tap-highlight-color: transparent; }
  /* Schrift mit Rand in Papierfarbe statt Kasten: lesbar, ohne wie ein Etikett zu kleben. */
  #attribution {
    position: absolute; left: 20px; bottom: 4px; z-index: 2; white-space: nowrap;
    font: 500 10px/1.4 -apple-system, Roboto, sans-serif; color: ${MAP_PALETTE.label};
    text-shadow: ${ATTRIBUTION_HALO};
  }
  #attribution a { color: inherit; text-decoration: none; }
  @media (prefers-reduced-motion: no-preference) { #attribution { transition: bottom 200ms ease-out; } }
  /* Gewählte Nadel: wächst aus der Spitze heraus und wackelt einmal. */
  .picked { pointer-events: none; }
  .picked > * { transform-origin: 50% 100%; animation: pick 420ms ease-out both; }
  @keyframes pick {
    0% { transform: scale(0.76); }
    40% { transform: scale(1.1) rotate(-7deg); }
    70% { transform: scale(0.97) rotate(3deg); }
    100% { transform: none; }
  }
  @media (prefers-reduced-motion: reduce) { .picked > * { animation: none; } }
</style>
</head>
<body>
<div id="map"></div>
<!-- Pflicht-Quellenangabe, fest sichtbar (der Stil bringt sie doppelt mit, deshalb eigene Zeile). -->
<div id="attribution" aria-label="${MAP_ATTRIBUTION}"><a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></div>
<script src="${cdn}/maplibre-gl.js"></script>
<script>
  // Erstes CDN nicht erreichbar: synchron vom zweiten nachladen, bevor die Karte startet.
  if (!window.maplibregl) document.write('<script src="${fallbackCdn}/maplibre-gl.js"><\\/script>');
</script>
<script>
${MAP_LOOK_SCRIPT}
(function () {
  var config = ${config};
  var look = Look(config.look);
  function send(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  window.onerror = function (message) { send({ type: 'error', message: String(message) }); };
  if (!window.maplibregl) { send({ type: 'error', message: 'Karte konnte nicht geladen werden.' }); return; }

  // Links (Quellenangabe) öffnet die App im Browser, nicht in der Karte.
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a') : null;
    if (link && link.href) { event.preventDefault(); send({ type: 'link', url: link.href }); }
  }, true);

  var map = new maplibregl.Map({
    container: 'map',
    style: config.styleUrl,
    center: config.center,
    zoom: config.zoom,
    // Weit raus bis ganz Europa (der Kartenstil hat ab Zoom 0 Daten).
    minZoom: 3,
    maxZoom: 18,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false
  });
  map.touchZoomRotate.disableRotation();

  var pending = null;
  var loaded = false;
  var empty = { type: 'FeatureCollection', features: [] };
  var current = empty;
  var selectedKey = null;

  function featureOf(key) {
    return key ? current.features.find(function (f) { return f.properties.key === key; }) : undefined;
  }

  // Gewählte Nadel: in Tinte, größer und immer obenauf. Sie steht als eigenes Element über der
  // Karte, damit sie sich bewegen kann; die goldene darunter ist so lange unsichtbar (bleibt aber
  // antippbar).
  var picked = null;
  function applySelection() {
    if (!loaded) return;
    var feature = featureOf(selectedKey);
    var key = feature ? selectedKey : null;
    ['pins', 'quiet-pins'].forEach(function (layer) {
      map.setPaintProperty(layer, 'icon-opacity', ['case', ['==', ['get', 'key'], key || ''], 0, 1]);
    });
    if (picked && picked.key === key) { picked.marker.setLngLat(feature.geometry.coordinates); return; }
    if (picked) { picked.marker.remove(); picked = null; }
    if (!feature) return;
    var holder = document.createElement('div');
    holder.className = 'picked';
    holder.appendChild(look.element(look.pin(feature.properties.category, true, config.pickedScale)));
    picked = { key: key, holder: holder, marker: new maplibregl.Marker({ element: holder, anchor: 'bottom' })
      .setLngLat(feature.geometry.coordinates).addTo(map) };
    showPicked();
  }
  // In der weiten Ansicht stehen nur die Städte.
  function showPicked() {
    if (picked) picked.holder.style.visibility = map.getZoom() < config.cityPinMaxZoom ? 'hidden' : 'visible';
  }
  map.on('zoom', showPicked);

  var pendingCities = null;
  window.setCities = function (geojson) {
    if (!loaded) { pendingCities = geojson; return; }
    map.getSource('cities').setData(geojson);
  };

  window.setPlaces = function (geojson) {
    current = geojson;
    if (!loaded) { pending = geojson; return; }
    map.getSource('places').setData(geojson);
    applySelection();
  };

  window.setInset = function (bottom) {
    document.getElementById('attribution').style.bottom = bottom + 4 + 'px';
  };

  // Mitte des freien Streifens zwischen oben und unten. Bewusst nicht als \`padding\`: Das merkt
  // sich die Karte und rechnet es beim nächsten Ausschnitt noch einmal dazu.
  function shift(padding) { return [0, (padding.top - padding.bottom) / 2]; }

  window.selectPlace = function (key, padding) {
    selectedKey = key;
    applySelection();
    var feature = featureOf(key);
    if (!feature) return;
    map.easeTo({
      center: feature.geometry.coordinates,
      zoom: Math.max(map.getZoom(), 13.5),
      offset: shift(padding),
      duration: 280
    });
  };

  var userMarker = null;
  window.showUser = function (lngLat, move) {
    if (!userMarker) {
      var dot = document.createElement('div');
      dot.style.cssText = 'width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:4px -3px 0 rgba(122,74,0,.2);background:' + config.look.palette.userLocation;
      userMarker = new maplibregl.Marker({ element: dot }).setLngLat(lngLat).addTo(map);
    } else {
      userMarker.setLngLat(lngLat);
    }
    if (move === false) return;
    // Weit weg (andere Stadt): springen statt lange fliegen. In der Nähe: kurze Fahrt.
    var far = map.getCenter().distanceTo(maplibregl.LngLat.convert(lngLat)) > 20000;
    var target = { center: lngLat, zoom: Math.max(map.getZoom(), 14) };
    // Melden, sobald die Karte steht (und die Kacheln dort gezeichnet sind), damit die App das
    // Ladesymbol genau dann ausblendet.
    map.once('idle', function () { send({ type: 'userShown' }); });
    if (far) map.jumpTo(target); else map.easeTo(Object.assign(target, { duration: 300 }));
  };

  window.fitPlaces = function (coords, padding, animate) {
    if (!coords.length) return;
    var duration = animate ? 450 : 0;
    if (coords.length === 1) {
      map.easeTo({ center: coords[0], zoom: 14.5, offset: shift(padding), duration: duration });
      return;
    }
    var pad = { top: padding.top, bottom: padding.bottom, left: 40, right: 40 };
    var bounds = coords.reduce(function (b, c) { return b.extend(c); },
      new maplibregl.LngLatBounds(coords[0], coords[0]));
    map.fitBounds(bounds, { padding: pad, maxZoom: 15, linear: true, duration: duration });
  };

  window.setCenter = function (lngLat) {
    map.jumpTo({ center: lngLat, zoom: config.zoom });
  };

  // Meldet der App genau einmal, ob die Karte brauchbar ist. Fehlt nur eine Kachel oder ein Symbol,
  // ist sie das. MapLibre feuert 'load' aber schon beim ersten Kachelfehler, während die übrigen
  // noch laden: Dann warten, bis eine Kachel da ist oder alle fehlgeschlagen sind.
  var hasStyle = false, hasTile = false, problem = null, reported = false;
  function report() {
    if (reported) return;
    if (loaded && (hasTile || problem === null)) {
      reported = true;
      send({ type: 'ready' });
    } else if (problem !== null && (!hasStyle || (loaded && map.areTilesLoaded()))) {
      reported = true;
      send({ type: 'error', message: problem });
    }
  }
  map.on('style.load', function () { hasStyle = true; });
  map.on('data', function (event) {
    if (!event.tile) return;
    // Die eigenen Nadeln brauchen kein Netz und sagen nichts über die Karte aus.
    if (event.sourceId !== 'places' && event.sourceId !== 'cities') hasTile = true;
    report();
  });
  map.on('error', function (event) {
    problem = event && event.error ? String(event.error.message) : '';
    report();
  });
  map.on('idle', report);

  // Farben, bevor die erste Kachel gezeichnet ist, sonst blitzt der graue Stil auf.
  map.on('style.load', function () { look.colorize(map); });

  map.on('load', function () {
    Object.keys(config.look.goods).forEach(function (category) {
      look.addImage(map, 'pin-' + category, look.pin(category, false, 1));
    });

    look.addImage(map, 'pin-' + config.quiet, look.pin(config.quiet, false, 1));

    // Jede Adresse bekommt eine eigene Nadel, auch wenn sie nah beieinanderliegen (keine Gruppen).
    map.addSource('places', { type: 'geojson', data: pending || empty });

    // Nadelspitze sitzt genau auf der Adresse. Was weiter vorn (südlicher) steht, liegt oben.
    // Orte ohne Angebot liegen eine Ebene tiefer: Gold ist nie verdeckt.
    function addPins(id, filter) {
      map.addLayer({ id: id, type: 'symbol', source: 'places', minzoom: config.cityPinMaxZoom, filter: filter, layout: {
        'icon-image': ['concat', 'pin-', ['get', 'category']], 'icon-anchor': 'bottom', 'symbol-z-order': 'viewport-y',
        'icon-allow-overlap': true, 'icon-ignore-placement': true } });
    }
    addPins('quiet-pins', ['==', ['get', 'category'], config.quiet]);
    addPins('pins', ['!=', ['get', 'category'], config.quiet]);

    // Weite Ansicht: eine schlichte Nadel pro Stadt (ohne Zahl).
    look.addImage(map, 'pin-city', look.cityPin());
    map.addSource('cities', { type: 'geojson', data: pendingCities || empty });
    map.addLayer({ id: 'city-pins', type: 'symbol', source: 'cities', maxzoom: config.cityPinMaxZoom, layout: {
      'icon-image': 'pin-city', 'icon-anchor': 'bottom',
      'icon-allow-overlap': true, 'icon-ignore-placement': true } });

    // Tipp auf eine Stadt: hineinzoomen, dann erscheinen die einzelnen Angebote.
    map.on('click', 'city-pins', function (event) {
      var feature = event.features && event.features[0];
      if (!feature) return;
      send({ type: 'dismiss' });
      map.flyTo({ center: feature.geometry.coordinates, zoom: config.zoom, duration: 1200, essential: true });
    });

    // Die Auswahl übernimmt die App (Kachel unten). Die Karte meldet nur den Tipp, und zwar auf
    // die oberste Nadel (die Treffer kommen von oben nach unten).
    map.on('click', function (event) {
      var hit = map.queryRenderedFeatures(event.point, { layers: ['quiet-pins', 'pins', 'city-pins'] })[0];
      if (!hit) send({ type: 'dismiss' });
      else if (hit.layer.id !== 'city-pins') send({ type: 'place', key: hit.properties.key });
    });

    loaded = true;
    pending = null;
    pendingCities = null;
    applySelection();
    report();
  });
})();
</script>
</body>
</html>`;
}
