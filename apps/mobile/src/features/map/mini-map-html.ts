/**
 * Kleine, feste Kartenvorschau (eine Nadel mit Namensschild) für die Anfahrt auf der Angebotsseite.
 * Nicht verschiebbar; ein Tipp darauf öffnet in der App die Karten-App.
 * Nutzt dieselbe MapLibre-Version, dasselbe Aussehen und dieselbe Quellenangabe wie die große Karte.
 */
import type { OfferCategory } from '@repo/shared';

import { MAP_ATTRIBUTION, MAPLIBRE_CDNS, toScriptJson } from './map-html';
import { ATTRIBUTION_HALO, MAP_LOOK, MAP_LOOK_SCRIPT, MAP_PALETTE } from './map-look';

/** Nah genug, dass Straßennamen lesbar sind. */
export const MINI_MAP_ZOOM = 16;

export interface MiniMapOptions {
  styleUrl: string;
  lat: number;
  lng: number;
  /** Bestimmt den Gegenstand auf der Nadel. */
  category?: OfferCategory;
  /** Name an der Nadel, z. B. der Standort. Leer: nur die Nadel. */
  label?: string;
}

export function buildMiniMapHtml(options: MiniMapOptions): string {
  const category = options.category ?? 'sonstiges';
  const config = toScriptJson({
    styleUrl: options.styleUrl,
    center: [options.lng, options.lat],
    zoom: MINI_MAP_ZOOM,
    category,
    label: options.label?.trim() ?? '',
    look: { ...MAP_LOOK, goods: { [category]: MAP_LOOK.goods[category] } },
  });
  const [cdn, fallbackCdn] = MAPLIBRE_CDNS;

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="${cdn}/maplibre-gl.css" onerror="this.onerror=null;this.href='${fallbackCdn}/maplibre-gl.css'">
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; overflow: hidden; }
  body { background: ${MAP_PALETTE.land}; }
  #attribution {
    position: absolute; left: 14px; bottom: 6px; z-index: 2;
    font: 500 9px/1.4 -apple-system, Roboto, sans-serif; color: ${MAP_PALETTE.label};
    text-shadow: ${ATTRIBUTION_HALO};
  }
  /* Schild wie eine Fahne: Es kommt hinter der Nadel hervor, der Text beginnt erst daneben. */
  .label {
    max-width: 200px; padding: 6px 14px 6px 36px; border-radius: 0 14px 6px 0; white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis;
    font: 600 12px/1.3 -apple-system, Roboto, sans-serif; color: ${MAP_LOOK.pin.active};
    background: ${MAP_LOOK.pin.edge};
  }
</style>
</head>
<body>
<div id="map"></div>
<div id="attribution">${MAP_ATTRIBUTION}</div>
<script src="${cdn}/maplibre-gl.js"></script>
<script>
  if (!window.maplibregl) document.write('<script src="${fallbackCdn}/maplibre-gl.js"><\\/script>');
</script>
<script>
${MAP_LOOK_SCRIPT}
(function () {
  var config = ${config};
  if (!window.maplibregl) return;
  var look = Look(config.look);
  var map = new maplibregl.Map({
    container: 'map',
    style: config.styleUrl,
    center: config.center,
    zoom: config.zoom,
    interactive: false,
    attributionControl: false
  });
  map.on('style.load', function () { look.colorize(map); });
  if (config.label) {
    var label = document.createElement('div');
    label.className = 'label';
    label.textContent = config.label;
    new maplibregl.Marker({ element: label, anchor: 'left', offset: [0, -40] })
      .setLngLat(config.center)
      .addTo(map);
  }
  new maplibregl.Marker({ element: look.element(look.pin(config.category, false, 1.3)), anchor: 'bottom' })
    .setLngLat(config.center)
    .addTo(map);
})();
</script>
</body>
</html>`;
}
