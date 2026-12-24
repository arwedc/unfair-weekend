import { describe, expect, it } from 'vitest';
import { isProtectedPath } from '@/lib/protected-paths';
import { activeHref, NAV, TAB_ACTION } from './nav';

describe('NAV', () => {
  it('führt nur zu Seiten, die eine Anmeldung brauchen', () => {
    for (const item of [...NAV.portal, ...NAV.admin]) {
      expect(isProtectedPath(item.href), item.href).toBe(true);
    }
  });

  it('hat höchstens drei direkte Einträge in der Leiste auf dem Handy', () => {
    for (const items of Object.values(NAV)) {
      expect(items.filter((item) => item.tab).length).toBeLessThanOrEqual(3);
    }
  });
});

describe('activeHref', () => {
  it('markiert den Bereich auch auf Unterseiten', () => {
    expect(activeHref('/angebote', NAV.portal)).toBe('/angebote');
    expect(activeHref('/angebote/123', NAV.portal)).toBe('/angebote');
    expect(activeHref('/admin/standorte', NAV.admin)).toBe('/admin/standorte');
  });

  it('verwechselt keine ähnlich beginnenden Pfade', () => {
    expect(activeHref('/profilbild', NAV.portal)).toBeNull();
    expect(activeHref(null, NAV.portal)).toBeNull();
  });

  it('nimmt den genaueren Pfad, wenn mehrere passen', () => {
    const items = [...NAV.portal, ...(TAB_ACTION.portal ? [TAB_ACTION.portal] : [])];
    expect(activeHref('/angebote/neu', items)).toBe('/angebote/neu');
    expect(activeHref('/angebote/123', items)).toBe('/angebote');
  });
});
