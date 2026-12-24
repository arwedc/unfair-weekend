import { describe, expect, it } from 'vitest';

import {
  distinctSubtitle,
  venueOfferState,
  venuePageState,
  type LoadState,
  type VenueQueries,
} from './venue-logic';

const pending: LoadState = { error: null, isPending: true };
const failed: LoadState = { error: new Error('Kein Netz'), isPending: false };
const missing: LoadState = { data: null, error: null, isPending: false };
const loaded: LoadState = { data: { id: '1' }, error: null, isPending: false };
/** Geladen, danach ist das Nachladen im Hintergrund fehlgeschlagen. */
const stale: LoadState = { ...loaded, error: new Error('Kein Netz') };

const none: VenueQueries = { entry: null, place: null, offers: null, selected: null };

describe('venuePageState', () => {
  it('lädt, solange Angebot oder Standort fehlen', () => {
    expect(venuePageState({ ...none, entry: pending, selected: pending }, false)).toBe('loading');
    expect(venuePageState({ ...none, entry: loaded, place: pending }, true)).toBe('loading');
    expect(venuePageState({ ...none, place: pending, offers: pending }, false)).toBe('loading');
  });

  it('zeigt bei einem Angebot ohne Netz den Fehler, statt endlos zu laden', () => {
    expect(venuePageState({ ...none, entry: failed, selected: failed }, false)).toBe('error');
  });

  it('meldet ein gelöschtes Angebot als nicht gefunden, statt endlos zu laden', () => {
    expect(venuePageState({ ...none, entry: missing, selected: missing }, false)).toBe('notFound');
  });

  it('behält die Seite, wenn nur ein Teil fehlschlägt', () => {
    expect(venuePageState({ ...none, place: loaded, offers: failed }, true)).toBe('ready');
    expect(venuePageState({ ...none, place: stale, offers: stale, selected: stale }, true)).toBe(
      'ready',
    );
    // Standort nicht ladbar, das Angebot aber schon: Name und Adresse kommen vom Angebot.
    expect(
      venuePageState({ entry: loaded, place: failed, offers: failed, selected: loaded }, true),
    ).toBe('ready');
  });

  it('wartet bei einem Standort, der nicht öffentlich ist, noch auf seine Angebote', () => {
    expect(venuePageState({ ...none, place: missing, offers: pending }, false)).toBe('loading');
    expect(
      venuePageState({ ...none, place: missing, offers: loaded, selected: pending }, false),
    ).toBe('loading');
    expect(venuePageState({ ...none, place: missing, offers: missing }, false)).toBe('notFound');
  });
});

describe('venueOfferState', () => {
  it('zeigt das gewählte Angebot, auch wenn das Nachladen fehlschlägt', () => {
    expect(venueOfferState({ offers: loaded, selected: loaded })).toBe('offer');
    expect(venueOfferState({ offers: failed, selected: stale })).toBe('offer');
  });

  it('lädt, solange die Liste oder das gewählte Angebot fehlt', () => {
    expect(venueOfferState({ offers: pending, selected: null })).toBe('loading');
    expect(venueOfferState({ offers: loaded, selected: pending })).toBe('loading');
  });

  it('behauptet bei einem Fehler nicht, es gäbe kein Angebot', () => {
    expect(venueOfferState({ offers: failed, selected: null })).toBe('error');
    expect(venueOfferState({ offers: loaded, selected: failed })).toBe('error');
  });

  it('meldet „kein Angebot“ nur, wenn die Antwort da und leer ist', () => {
    expect(venueOfferState({ offers: { ...loaded, data: [] }, selected: null })).toBe('none');
    expect(venueOfferState({ offers: loaded, selected: missing })).toBe('none');
  });
});

describe('distinctSubtitle', () => {
  it('blendet einen gleichen Namen aus', () => {
    expect(distinctSubtitle('Kochschule Nord', 'Kochschule Nord')).toBeNull();
    expect(distinctSubtitle('Kochschule Nord', '  kochschule  nord ')).toBeNull();
  });

  it('blendet einen Namen aus, der im anderen steckt', () => {
    expect(
      distinctSubtitle(
        'Lithuanian Theatre, Music and Cinema Museum',
        'Theatre, Music and Cinema Museum',
      ),
    ).toBeNull();
    expect(distinctSubtitle('Café Über', 'cafe uber')).toBeNull();
  });

  it('zeigt einen Standortnamen, der den Firmennamen ergänzt', () => {
    expect(distinctSubtitle('Café Ü', 'Café Ü – Hafen')).toBe('Café Ü – Hafen');
  });

  it('zeigt einen wirklich anderen Standortnamen', () => {
    expect(distinctSubtitle('Kochschule Nord', ' Filiale Hafen ')).toBe('Filiale Hafen');
  });

  it('zeigt nichts ohne Standortnamen', () => {
    expect(distinctSubtitle('Kochschule Nord', '')).toBeNull();
    expect(distinctSubtitle('Kochschule Nord', ' – ')).toBeNull();
  });

  it('zeigt den Standortnamen, wenn der Firmenname fehlt', () => {
    expect(distinctSubtitle('', 'Filiale Hafen')).toBe('Filiale Hafen');
  });
});
