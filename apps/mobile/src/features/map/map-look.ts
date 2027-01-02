/**
 * Aussehen aller Karten: Farben, Beschriftung und Nadeln, für die große Karte (`map-html.ts`) und
 * die Vorschau auf der Angebotsseite (`mini-map-html.ts`).
 *
 * Der Stadtplan soll wirken wie der gezeichnete aus dem Onboarding: Papier, weiße Straßen, blaues
 * Wasser, Häuser mit versetztem Schatten. Gold kommt nur in den Nadeln vor. So heißt Gold auf der
 * Karte immer „hier gibt es etwas“. Orte, die gerade nichts anbieten, stehen in Weiß daneben.
 */
import type { OfferCategory } from '@repo/shared';
import { logoColors, logoMark, type LogoParts } from '@repo/shared/tokens';

import { figureColors, figureGhost } from '../../theme/figure-palette';

import { PIN_GOODS, type PinGood } from './pin-goods';

/**
 * Kartenfarben. Bewusst hier und nicht im Theme: Sie gelten nur für den Kartenstil, nicht für
 * Komponenten. Angewendet auf den OpenFreeMap-Stil „Positron“; fehlt eine Ebene (anderer Stil),
 * wird sie übersprungen.
 */
export const MAP_PALETTE = {
  land: '#F8F3E8',
  residential: '#F5EEE0',
  building: '#F0E7D7',
  buildingShadow: '#DFD3BD',
  park: '#D3DFB6',
  wood: '#C3D4A4',
  grass: '#E1E8C9',
  cemetery: '#D7DFC1',
  sport: '#CBDBAC',
  hospital: '#F6E3D8',
  education: '#F6E8CB',
  water: '#B7C9F3',
  waterLabel: '#3F5FA8',
  road: '#FFFFFF',
  roadCasing: '#E7DCC8',
  path: '#EFE6D5',
  rail: '#DCD1BD',
  boundary: '#CFC2AC',
  label: '#4C443B',
  labelQuiet: '#7A7063',
  /** Eigener Standort: Blau wie in Karten-Apps üblich, klar getrennt von den goldenen Nadeln. */
  userLocation: '#2F6BEE',
} as const;

/** „Kategorie“ der hellen Nadel für Orte ohne aktuelles Angebot. */
export const QUIET_PIN = 'ruhig';

/** `text-shadow` der Quellenangabe: heller Rand, damit sie auf Straßen und Wasser lesbar bleibt. */
export const ATTRIBUTION_HALO = ['1px 0', '-1px 0', '0 1px', '0 -1px', '1px 1px', '-1px -1px']
  .map((offset) => `${offset} 0 ${MAP_PALETTE.land}`)
  .join(', ');

export interface MapLook {
  palette: typeof MAP_PALETTE;
  /** Nadel, gewählte Nadel, weißer Rand um den Gegenstand und Zeichen auf der Nadel. */
  pin: { base: string; active: string; edge: string; mark: string };
  /** Name der hellen Nadel. */
  quiet: typeof QUIET_PIN;
  ghost: { color: string; opacity: number };
  goods: Record<OfferCategory, PinGood>;
  logo: LogoParts;
  /** Farbe der Person im Logo. */
  logoPerson: string;
}

/** Alles, was die Zeichenfunktionen in der Kartenseite brauchen, als JSON einbettbar. */
export const MAP_LOOK: MapLook = {
  palette: MAP_PALETTE,
  pin: {
    base: figureColors.gold,
    active: figureColors.ink,
    edge: figureColors.white,
    mark: figureColors.ink,
  },
  quiet: QUIET_PIN,
  ghost: figureGhost,
  goods: PIN_GOODS,
  logo: {
    width: logoMark.width,
    height: logoMark.height,
    door: logoMark.door,
    wall: logoMark.wall,
    person: logoMark.person,
  },
  logoPerson: logoColors.person,
};

/**
 * Zeichenfunktionen für die Kartenseiten. Als Text, weil sie in der WebView laufen, nicht in der
 * App. `Look(MAP_LOOK)` liefert u. a. `colorize(map)`, `pin(category, active, size)` und `cityPin()`.
 * Nadeln kommen als Canvas; die Spitze sitzt unten in der Mitte.
 */
export const MAP_LOOK_SCRIPT = `
function Look(look) {
  var RATIO = 3;
  var p = look.palette;

  // Jede Änderung einzeln abgesichert, damit ein anderer Kartenstil die Karte nicht zerbricht.
  function change(map, ids, run) {
    [].concat(ids).forEach(function (id) {
      if (!map.getLayer(id)) return;
      try { run(id); } catch (e) {}
    });
  }
  function paint(map, ids, prop, value) {
    change(map, ids, function (id) { map.setPaintProperty(id, prop, value); });
  }
  function layout(map, ids, prop, value) {
    change(map, ids, function (id) { map.setLayoutProperty(id, prop, value); });
  }
  function addFill(map, id, sourceLayer, classes, color, minzoom) {
    if (map.getLayer(id) || !map.getSource('openmaptiles')) return;
    try {
      map.addLayer({
        id: id, type: 'fill', source: 'openmaptiles', 'source-layer': sourceLayer, minzoom: minzoom,
        filter: ['match', ['get', 'class'], classes, true, false],
        paint: { 'fill-color': color, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], minzoom, 0, minzoom + 1, 1] }
      }, map.getLayer('park') ? 'park' : undefined);
    } catch (e) {}
  }

  function colorize(map) {
    // Flächen
    paint(map, 'background', 'background-color', p.land);
    paint(map, 'landuse_residential', 'fill-color', p.residential);
    addFill(map, 'herein-grass', 'landcover', ['grass', 'farmland', 'wetland'], p.grass, 10);
    addFill(map, 'herein-cemetery', 'landuse', ['cemetery'], p.cemetery, 11);
    addFill(map, 'herein-sport', 'landuse', ['stadium', 'pitch', 'playground'], p.sport, 12);
    addFill(map, 'herein-hospital', 'landuse', ['hospital'], p.hospital, 12);
    addFill(map, 'herein-education', 'landuse', ['school', 'university', 'college', 'kindergarten'], p.education, 12);
    paint(map, 'park', 'fill-color', p.park);
    paint(map, 'landcover_wood', 'fill-color', p.wood);
    paint(map, 'water', 'fill-color', p.water);
    paint(map, 'waterway', 'line-color', p.water);
    paint(map, 'road_area_pier', 'fill-color', p.land);
    paint(map, 'road_pier', 'line-color', p.land);

    // Häuser mit versetztem Schatten wie bei den Figuren, sobald man nah genug ist.
    paint(map, 'building', 'fill-color', p.building);
    paint(map, 'building', 'fill-outline-color', p.building);
    change(map, 'building', function () {
      if (map.getLayer('herein-building-shadow')) return;
      map.addLayer({
        id: 'herein-building-shadow', type: 'fill', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
        paint: {
          'fill-color': p.buildingShadow,
          'fill-translate': ['interpolate', ['linear'], ['zoom'], 14, ['literal', [1, -1]], 17, ['literal', [5, -4]]],
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, 1]
        }
      }, 'building');
    });

    // Straßen: weiß auf Papier. Autobahnen bleiben weiß, Gelb gehört den Nadeln.
    paint(map, 'highway_path', 'line-color', p.path);
    paint(map, ['highway_minor', 'highway_major_inner', 'highway_major_subtle', 'highway_motorway_inner',
      'highway_motorway_bridge_inner', 'highway_motorway_subtle', 'tunnel_motorway_inner', 'aeroway-runway'], 'line-color', p.road);
    paint(map, 'highway_minor', 'line-opacity', 1);
    paint(map, ['highway_major_casing', 'highway_motorway_casing', 'highway_motorway_bridge_casing',
      'tunnel_motorway_casing', 'aeroway-runway-casing', 'aeroway-taxiway'], 'line-color', p.roadCasing);
    paint(map, 'aeroway-area', 'fill-color', p.residential);
    paint(map, ['railway', 'railway_transit', 'railway_service'], 'line-color', p.rail);
    paint(map, ['railway_dashline', 'railway_transit_dashline', 'railway_service_dashline'], 'line-color', p.land);
    paint(map, ['boundary_2', 'boundary_3', 'boundary_disputed'], 'line-color', p.boundary);

    // Beschriftung: weniger und ruhiger. Straßennummern und Flughäfen helfen hier niemandem.
    layout(map, ['highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us', 'airport', 'highway-name-path'], 'visibility', 'none');
    var places = ['label_other', 'label_village', 'label_town', 'label_city', 'label_city_capital', 'label_state',
      'label_country_1', 'label_country_2', 'label_country_3'];
    // Ortsnamen auf Deutsch (der Stil nimmt sonst die englischen, z. B. „Cologne“).
    layout(map, places, 'text-field', ['coalesce', ['get', 'name:de'], ['get', 'name:latin'], ['get', 'name']]);
    // Stadtteile heißen auf Deutsch amtlich „Münster-Kreuzviertel“, vor Ort nur „Kreuzviertel“.
    layout(map, 'label_other', 'text-field', ['coalesce', ['get', 'name'], ['get', 'name:latin']]);
    layout(map, 'label_other', 'text-font', ['Noto Sans Regular']);
    layout(map, ['label_city', 'label_town'], 'text-font', ['Noto Sans Bold']);
    paint(map, places, 'text-color', p.label);
    paint(map, 'label_other', 'text-color', p.labelQuiet);
    paint(map, places, 'text-halo-color', p.land);
    paint(map, places, 'text-halo-blur', 0);
    paint(map, places, 'text-halo-width', 1.5);
    // In der Stadt weiß jeder, wo er ist: Der große Stadtname läge nur unter den Nadeln.
    change(map, ['label_city', 'label_city_capital'], function (id) { map.setLayerZoomRange(id, 3, 11.5); });
    paint(map, ['highway-name-minor', 'highway-name-major'], 'text-color', p.labelQuiet);
    paint(map, ['highway-name-minor', 'highway-name-major'], 'text-halo-color', p.road);
    paint(map, ['water_name_point_label', 'water_name_line_label', 'waterway_line_label'], 'text-color', p.waterLabel);
    paint(map, ['water_name_point_label', 'water_name_line_label', 'waterway_line_label'], 'text-halo-color', p.water);
  }

  // Tropfen: runder Kopf mit Mitte (cx, cy) und Radius r, die Spitze bei y = tip.
  function drop(cx, cy, r, tip) {
    var angle = Math.acos(r / (tip - cy)) * 0.82;
    var a = Math.PI / 2 + angle, b = Math.PI / 2 - angle, soft = r * 0.18;
    var path = new Path2D();
    path.arc(cx, cy, r, a, b, false);
    path.quadraticCurveTo(cx + soft, tip - soft * 1.4, cx, tip);
    path.quadraticCurveTo(cx - soft, tip - soft * 1.4, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    path.closePath();
    return path;
  }

  function sheet(w, h, size) {
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(w * RATIO * size); canvas.height = Math.round(h * RATIO * size);
    var ctx = canvas.getContext('2d');
    ctx.scale(RATIO * size, RATIO * size);
    ctx.lineJoin = 'round';
    return { canvas: canvas, ctx: ctx };
  }

  // Körper der Nadel samt versetztem Schatten.
  function body(ctx, cx, cy, r, tip, fill) {
    var path = drop(cx, cy, r, tip);
    ctx.save();
    ctx.translate(r * 0.32, r * -0.22);
    ctx.globalAlpha = look.ghost.opacity;
    ctx.fillStyle = look.ghost.color;
    ctx.fill(path);
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.fill(path);
  }

  // Nadel eines Orts ohne Angebot: kleiner und weiß, mit einem Punkt statt eines Gegenstands.
  function quietPin(active, size) {
    var cx = 20, cy = 19, r = 12, tip = 40;
    var target = sheet(cx * 2, tip + 1, size), ctx = target.ctx;
    body(ctx, cx, cy, r, tip, active ? look.pin.active : look.pin.edge);
    // Feine Kontur, sonst verschwindet Weiß auf den weißen Straßen.
    ctx.strokeStyle = look.pin.mark;
    ctx.lineWidth = 1.5;
    ctx.stroke(drop(cx, cy, r, tip));
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? look.pin.edge : look.pin.mark;
    ctx.fill();
    return target.canvas;
  }

  // Nadel eines Angebots: Der Gegenstand klebt wie ein Aufkleber darauf und ragt über den Kopf.
  function pin(category, active, size) {
    if (category === look.quiet) return quietPin(active, size);
    var cx = 27, cy = 30, tip = 59, height = 41;
    var target = sheet(cx * 2, tip + 1, size), ctx = target.ctx;
    body(ctx, cx, cy, 17, tip, active ? look.pin.active : look.pin.base);
    var good = look.goods[category] || look.goods.sonstiges;
    if (!good) return target.canvas;
    var x = good.box[0], y = good.box[1], w = good.box[2], h = good.box[3];
    var scale = height / Math.sqrt(w * w + h * h) * 1.06;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(good.tilt * Math.PI / 180);
    ctx.scale(scale, scale);
    ctx.translate(-(x + w / 2), -(y + h / 2));
    var outline = new Path2D(good.outline);
    ctx.fillStyle = look.pin.edge; ctx.strokeStyle = look.pin.edge;
    ctx.lineWidth = 5 / scale;
    ctx.stroke(outline); ctx.fill(outline);
    good.shapes.forEach(function (shape) {
      ctx.fillStyle = shape.fill;
      ctx.fill(new Path2D(shape.d));
    });
    ctx.restore();
    return target.canvas;
  }

  // Nadel für eine ganze Stadt (weite Ansicht): größer, mit dem Logo im Kopf.
  function cityPin() {
    var cx = 31, cy = 30, tip = 65, size = 24;
    var target = sheet(cx * 2, tip + 1, 1), ctx = target.ctx;
    body(ctx, cx, cy, 21, tip, look.pin.base);
    var logo = look.logo, scale = size / logo.height;
    ctx.translate(cx - (logo.width * scale) / 2, cy - size / 2);
    ctx.scale(scale, scale);
    ctx.fillStyle = look.pin.edge;
    ctx.fill(new Path2D(logo.door));
    ctx.fillStyle = look.pin.mark;
    ctx.fill(new Path2D(logo.wall));
    ctx.fillStyle = look.logoPerson;
    ctx.fill(new Path2D(logo.person));
    return target.canvas;
  }

  // Bild für eine Symbol-Ebene der Karte.
  function addImage(map, name, canvas) {
    var pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    map.addImage(name, pixels, { pixelRatio: RATIO });
  }

  // Dieselbe Nadel als Element, z. B. für Marker, die sich bewegen dürfen.
  function element(canvas) {
    canvas.style.cssText = 'display:block;width:' + canvas.width / RATIO + 'px;height:' + canvas.height / RATIO + 'px';
    return canvas;
  }

  return { colorize: colorize, pin: pin, cityPin: cityPin, addImage: addImage, element: element };
}
`;
