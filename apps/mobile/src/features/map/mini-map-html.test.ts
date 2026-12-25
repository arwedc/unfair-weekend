import { describe, expect, it } from 'vitest';

import { MAP_ATTRIBUTION } from './map-html';
import { buildMiniMapHtml, MINI_MAP_ZOOM } from './mini-map-html';

describe('buildMiniMapHtml', () => {
  const html = buildMiniMapHtml({
    styleUrl: 'https://tiles.openfreemap.org/styles/positron',
    lat: 51.9625,
    lng: 7.628,
  });

  it('zentriert auf den Ort und zeigt die Pflicht-Quellenangabe', () => {
    expect(html).toContain('"center":[7.628,51.9625]');
    expect(html).toContain(MAP_ATTRIBUTION);
  });

  it('ist nicht verschiebbar', () => {
    expect(html).toContain('interactive: false');
  });

  it('ist nah genug für lesbare Straßen', () => {
    expect(html).toContain(`"zoom":${MINI_MAP_ZOOM}`);
    expect(MINI_MAP_ZOOM).toBeGreaterThanOrEqual(15.5);
  });

  it('setzt den Namen als Text und lässt kein HTML durch', () => {
    const labelled = buildMiniMapHtml({
      styleUrl: 'https://tiles.openfreemap.org/styles/positron',
      lat: 51.9625,
      lng: 7.628,
      label: '</script><b>Kochschule</b>',
    });
    expect(labelled).toContain('label.textContent = config.label');
    expect(labelled).not.toContain('</script><b>');
    expect(labelled).toContain('u003c/script>');
  });

  it('zeigt ohne Namen kein Schild', () => {
    expect(html).toContain('"label":""');
  });

  it('zeigt den Gegenstand der Kategorie und lädt nur diesen', () => {
    const pottery = buildMiniMapHtml({
      styleUrl: 'https://tiles.openfreemap.org/styles/positron',
      lat: 51.9625,
      lng: 7.628,
      category: 'kreativ_workshops',
    });
    expect(pottery).toContain('"category":"kreativ_workshops"');
    expect(pottery).toContain('"goods":{"kreativ_workshops":');
    expect(pottery).not.toContain('"sport_bewegung"');
    expect(html).toContain('"goods":{"sonstiges":');
  });

  it('enthält gültiges JavaScript', () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts).toHaveLength(2);
    for (const [, code = ''] of scripts) {
      // eslint-disable-next-line @typescript-eslint/no-implied-eval -- übersetzt den Code nur, er läuft nicht
      expect(() => new Function(code)).not.toThrow();
    }
  });
});
