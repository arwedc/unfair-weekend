import { OFFER_CATEGORIES } from '@repo/shared';
import { logoMarkSmall } from '@repo/shared/tokens';
import { describe, expect, it } from 'vitest';

import type { OfferPlace } from '@/features/offers/feed-logic';
import type { MapLocation } from '@/features/offers/types';

import {
  buildMapHtml,
  CITY_PIN_MAX_ZOOM,
  fitPlacesScript,
  MAP_ATTRIBUTION,
  parseMapMessage,
  placesToGeoJson,
  selectPlaceScript,
  setCitiesScript,
  setCenterScript,
  setInsetScript,
  setPlacesScript,
  showUserScript,
  toScriptJson,
} from './map-html';
import { MAPLIBRE_CSS, MAPLIBRE_JS, MAPLIBRE_VERSION } from './maplibre.generated';
import { buildMiniMapHtml } from './mini-map-html';
import { MAP_LOOK_SCRIPT, MAP_PALETTE, QUIET_PIN } from './map-look';
import { PIN_GOODS } from './pin-goods';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

const place = (overrides: Partial<OfferPlace> = {}): OfferPlace => ({
  key: '51.96000,7.62000',
  lat: 51.96,
  lng: 7.62,
  offers: [],
  maxDiscount: 40,
  ...overrides,
});

describe('placesToGeoJson', () => {
  it('setzt Koordinaten als [lng, lat] und den Schlüssel des Orts', () => {
    const geojson = placesToGeoJson([place()]);
    expect(geojson.features).toHaveLength(1);
    expect(geojson.features[0]?.geometry.coordinates).toEqual([7.62, 51.96]);
    expect(geojson.features[0]?.properties.key).toBe('51.96000,7.62000');
  });

  it('zählt die Angebote pro Ort', () => {
    const offer = { free_seats: 3 } as OfferPlace['offers'][number];
    expect(placesToGeoJson([place({ offers: [offer, offer] })]).features[0]?.properties.count).toBe(
      2,
    );
  });

  it('gibt jeder Nadel die Kategorie für das Symbol mit', () => {
    const offer = { free_seats: 3, category: 'sport_bewegung' } as OfferPlace['offers'][number];
    expect(placesToGeoJson([place({ offers: [offer] })]).features[0]?.properties.category).toBe(
      'sport_bewegung',
    );
  });

  it('gibt Orten ohne Angebot die helle Nadel und einen eigenen Schlüssel', () => {
    const quiet = { id: 'abc', lat: 50.95, lng: 6.92 } as MapLocation;
    const [gold, white] = placesToGeoJson([place()], [quiet]).features;
    expect(gold?.properties.key).toBe('51.96000,7.62000');
    expect(white?.properties).toEqual({ key: 'ort:abc', count: 0, category: QUIET_PIN });
    expect(white?.geometry.coordinates).toEqual([6.92, 50.95]);
  });

  it('liefert ohne Standorte eine leere Sammlung', () => {
    expect(placesToGeoJson([]).features).toEqual([]);
  });
});

describe('Nadeln mit Gegenständen aus der Kiepe', () => {
  const html = buildMapHtml({ styleUrl: STYLE_URL });

  it('legt pro Kategorie eine goldene Nadel an', () => {
    expect(html).toContain("'pin-' + category");
    for (const category of OFFER_CATEGORIES) expect(html).toContain(`"${category}":{"box"`);
  });

  it('legt die weiße Nadel an und hält sie unter den goldenen', () => {
    expect(html).toContain("look.addImage(map, 'pin-' + config.quiet");
    expect(html.indexOf("addPins('quiet-pins'")).toBeLessThan(html.indexOf("addPins('pins'"));
    expect(html.indexOf("addPins('quiet-pins'")).toBeGreaterThan(0);
  });

  it('bettet die Zeichnungen aller Gegenstände ein', () => {
    for (const good of Object.values(PIN_GOODS)) {
      expect(html).toContain(good.outline);
      expect(html).toContain(good.shapes[0]?.d);
    }
  });

  it('stellt die gewählte Nadel als eigenes Element über die Karte', () => {
    expect(html).toContain('look.pin(feature.properties.category, true, config.pickedScale)');
    expect(html).toContain('prefers-reduced-motion');
  });
});

describe('Skripte der Seite', () => {
  // Der Code steht als Text in TypeScript, ein Tippfehler fiele sonst erst in der WebView auf.
  const scripts = [
    ...buildMapHtml({ styleUrl: STYLE_URL }).matchAll(/<script>([\s\S]*?)<\/script>/g),
  ];

  it('sind gültiges JavaScript', () => {
    expect(scripts).toHaveLength(2);
    for (const [, code = ''] of scripts) {
      // eslint-disable-next-line @typescript-eslint/no-implied-eval -- übersetzt den Code nur, er läuft nicht
      expect(() => new Function(code)).not.toThrow();
    }
  });

  it('färben die Karte, bevor die erste Kachel gezeichnet ist', () => {
    expect(scripts[1]?.[1]).toContain("map.on('style.load', function () { look.colorize(map); });");
  });
});

describe('setInsetScript', () => {
  it('schiebt die Quellenangabe über die Tab-Leiste', () => {
    expect(setInsetScript(82.6)).toContain('window.setInset(83)');
    expect(setInsetScript(-4)).toContain('window.setInset(0)');
  });
});

describe('toScriptJson', () => {
  it('entschärft schließende Script-Tags', () => {
    expect(toScriptJson({ text: '</script>' })).not.toContain('</script>');
  });
});

describe('setPlacesScript', () => {
  it('ruft setPlaces auf und endet mit true', () => {
    const script = setPlacesScript([place()]);
    expect(script).toContain('window.setPlaces(');
    expect(script.trim().endsWith('true;')).toBe(true);
  });
});

describe('selectPlaceScript', () => {
  it('übergibt Schlüssel und Abstände', () => {
    const script = selectPlaceScript('a', { top: 120, bottom: 200 });
    expect(script).toContain('window.selectPlace("a", {"top":120,"bottom":200})');
    expect(selectPlaceScript(null, { top: 0, bottom: 0 })).toContain('window.selectPlace(null');
  });
});

describe('showUserScript', () => {
  it('fährt zum Standort oder setzt nur den Punkt nach', () => {
    expect(showUserScript(51.96, 7.62)).toContain('window.showUser([7.62,51.96], true)');
    expect(showUserScript(51.96, 7.62, false)).toContain('window.showUser([7.62,51.96], false)');
  });
});

describe('setCenterScript', () => {
  it('springt mit [lng, lat] auf die Stadt', () => {
    const script = setCenterScript(54.6872, 25.2797);
    expect(script).toContain('window.setCenter([25.2797,54.6872])');
    expect(script.trim().endsWith('true;')).toBe(true);
  });
});

describe('buildMapHtml', () => {
  const html = buildMapHtml({ styleUrl: STYLE_URL });

  it('enthält die Stil-URL und die Pflicht-Quellenangabe', () => {
    expect(html).toContain('https://tiles.openfreemap.org/styles/positron');
    expect(html).toContain(MAP_ATTRIBUTION);
  });

  it('färbt Parks grün und Wasser blau ein', () => {
    expect(html).toContain(MAP_PALETTE.park);
    expect(html).toContain(MAP_PALETTE.water);
    expect(MAP_LOOK_SCRIPT).toContain("paint(map, 'water', 'fill-color', p.water)");
  });

  it('zeichnet Nadeln statt Kreisen mit Rabatt', () => {
    expect(html).toContain("'icon-image'");
    expect(html).toContain("'icon-anchor': 'bottom'");
    expect(html).not.toContain('pin-labels');
  });

  it('fasst nah beieinanderliegende Nadeln nicht zusammen', () => {
    expect(html).not.toContain('cluster: true');
    expect(html).not.toContain("id: 'clusters'");
  });

  it('zeigt die Quellenangabe als feste Zeile statt der automatischen (doppelten)', () => {
    expect(html).toContain('id="attribution"');
    expect(html).toContain('attributionControl: false');
    expect(html).toContain('https://www.openstreetmap.org/copyright');
  });

  it('bringt MapLibre (5er-Reihe) selbst mit und lädt keine fremden Skripte', () => {
    // Ab Version 6 gibt es keine dist/maplibre-gl.js mehr, die Karte bliebe leer.
    expect(MAPLIBRE_VERSION).toMatch(/^5\.\d+\.\d+$/);
    for (const page of [
      html,
      buildMiniMapHtml({ styleUrl: 'https://example.org', lat: 1, lng: 2 }),
    ]) {
      expect(page).toContain(MAPLIBRE_JS);
      expect(page).toContain(MAPLIBRE_CSS);
      expect(page).not.toMatch(/<script src|<link /);
    }
  });
});

describe('Meldung an die App: Karte bereit oder Fehler', () => {
  /** Lässt das Skript der Seite mit einer nachgebauten Karte laufen und sammelt, was die App erfährt. */
  function runPage() {
    const html = buildMapHtml({ styleUrl: 'https://example.org/style' });
    const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
    const messages: string[] = [];
    const handlers: Partial<Record<string, ((event: object) => void)[]>> = {};
    const page = { tilesDone: false };
    const nothing = () => undefined;
    const known: Record<string, unknown> = {
      on: (type: string, ...rest: unknown[]) => {
        // Mit Ebene (z. B. Tipp auf „pins“) hier nicht gebraucht.
        if (rest.length === 1) (handlers[type] ??= []).push(rest[0] as (event: object) => void);
      },
      areTilesLoaded: () => page.tilesDone,
      touchZoomRotate: { disableRotation: nothing },
    };
    const map = new Proxy(known, { get: (target, key: string) => target[key] ?? nothing });
    const maplibregl = {
      Map: function FakeMap() {
        return map;
      },
    };
    const canvas = {
      getContext: () => new Proxy({}, { get: () => nothing, set: () => true }),
    };
    const window = {
      maplibregl,
      ReactNativeWebView: {
        postMessage: (raw: string) => messages.push(parseMapMessage(raw)?.type ?? '?'),
      },
    };
    const document = { addEventListener: nothing, createElement: () => canvas };
    // Das eigene Skript der Seite, genau das soll hier laufen.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const run = new Function('window', 'document', 'maplibregl', 'Path2D', script) as (
      ...parts: unknown[]
    ) => void;
    run(window, document, maplibregl, function FakePath() {
      return new Proxy({}, { get: () => nothing });
    });
    const fire = (type: string, event: object = {}) =>
      handlers[type]?.forEach((handler) => handler(event));
    return { messages, page, fire };
  }

  const tileError = { tile: {}, sourceId: 'openmaptiles', error: { message: 'Failed to fetch' } };
  const tileLoaded = { tile: {}, sourceId: 'openmaptiles' };

  it('meldet „bereit“, wenn alles lädt', () => {
    const { messages, fire } = runPage();
    fire('style.load');
    fire('data', tileLoaded);
    expect(messages).toEqual([]);
    fire('load');
    expect(messages).toEqual(['ready']);
  });

  it('behält die Karte, wenn nur eine Kachel fehlt', () => {
    const { messages, page, fire } = runPage();
    fire('style.load');
    fire('error', tileError);
    // MapLibre meldet 'load' schon nach dem ersten Kachelfehler, die übrigen laden noch.
    fire('load');
    expect(messages).toEqual([]);
    fire('data', tileLoaded);
    page.tilesDone = true;
    fire('idle');
    expect(messages).toEqual(['ready']);
  });

  it('meldet einen Fehler, wenn gar keine Kachel ankommt, auch wenn die eigenen Nadeln da sind', () => {
    const { messages, page, fire } = runPage();
    fire('style.load');
    fire('error', tileError);
    fire('load');
    fire('error', tileError);
    page.tilesDone = true;
    fire('data', { tile: {}, sourceId: 'places' });
    fire('idle');
    expect(messages).toEqual(['error']);
  });

  it('meldet einen Fehler sofort, wenn der Kartenstil fehlt', () => {
    const { messages, fire } = runPage();
    fire('error', { error: { message: 'Failed to fetch' } });
    expect(messages).toEqual(['error']);
  });
});

describe('parseMapMessage', () => {
  it('liest bekannte Nachrichten', () => {
    expect(parseMapMessage('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(parseMapMessage('{"type":"place","key":"a"}')).toEqual({ type: 'place', key: 'a' });
    expect(parseMapMessage('{"type":"link","url":"https://x.de"}')).toEqual({
      type: 'link',
      url: 'https://x.de',
    });
  });

  it('verwirft Unbekanntes und kaputtes JSON', () => {
    expect(parseMapMessage('{"type":"place"}')).toBeNull();
    expect(parseMapMessage('{"type":"boom"}')).toBeNull();
    expect(parseMapMessage('kein json')).toBeNull();
  });
});

describe('setCitiesScript', () => {
  it('übergibt eine Nadel pro Stadt, ohne Zahl', () => {
    const script = setCitiesScript([
      { id: 'muenster', name: 'Münster', lat: 51.96, lng: 7.62, count: 6 },
    ]);
    expect(script).toContain('window.setCities(');
    expect(script).toContain('"coordinates":[7.62,51.96]');
    expect(script).not.toContain('count');
    expect(buildMapHtml({ styleUrl: STYLE_URL })).not.toContain("['get', 'count']");
  });

  it('zeigt Städte nur in der weiten Ansicht, einzelne Angebote erst darunter', () => {
    const html = buildMapHtml({ styleUrl: STYLE_URL });
    expect(html).toContain("id: 'city-pins'");
    expect(html).toContain('maxzoom: config.cityPinMaxZoom');
    expect(html).toContain("source: 'places', minzoom: config.cityPinMaxZoom");
    expect(CITY_PIN_MAX_ZOOM).toBeGreaterThan(3);
  });

  it('zeichnet das Logo in die Stadt-Nadel', () => {
    const html = buildMapHtml({ styleUrl: STYLE_URL });
    const { letter, cap, basket } = logoMarkSmall;
    for (const path of [letter, cap, basket]) expect(html).toContain(path);
    expect(html).toContain("look.addImage(map, 'pin-city', look.cityPin())");
  });
});

describe('fitPlacesScript', () => {
  it('übergibt alle Orte als [lng, lat] und die Abstände', () => {
    const script = fitPlacesScript(
      [
        { key: 'a', lat: 51.96, lng: 7.62, offers: [], maxDiscount: 0 },
        { key: 'b', lat: 51.95, lng: 7.64, offers: [], maxDiscount: 0 },
      ],
      { top: 100, bottom: 40 },
    );
    expect(script).toContain(
      'window.fitPlaces([[7.62,51.96],[7.64,51.95]], {"top":100,"bottom":40}, false)',
    );
  });

  it('kann in der Karte auf alle Nadeln zoomen', () => {
    const html = buildMapHtml({ styleUrl: STYLE_URL });
    expect(html).toContain('window.fitPlaces = function');
    expect(html).toContain('fitBounds');
  });
});
