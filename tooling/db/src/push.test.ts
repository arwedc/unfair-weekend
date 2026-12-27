/** Tests der Push-Texte aus supabase/functions/_shared/push (ohne Deno, ohne Netz). */
import { describe, expect, it } from 'vitest';
import {
  pushContent,
  type PushLocale,
  type PushRow,
} from '../../../supabase/functions/_shared/push/content.ts';
import { readMigrationFiles } from './migrations';

const OFFER = '11111111-1111-4111-8111-111111111111';
const VOUCHER = '22222222-2222-4222-8222-222222222222';
const LOCATION = '33333333-3333-4333-8333-333333333333';
/** Donnerstag, 14. Januar 2027, 18:00 in Berlin */
const NOW = new Date('2027-01-14T17:00:00Z');

const OFFERS = [
  { title: 'Töpferkurs', discount_percent: 40, location_name: 'Atelier Ton' },
  { title: 'Pasta-Abend', discount_percent: 30, location_name: 'Kochwerk' },
  { title: 'Yoga', discount_percent: 0, location_name: 'Loft' },
];
const BOOKING = {
  offer_title: 'Töpferkurs',
  location_name: 'Atelier Ton',
  short_code: 'K7M4PX',
  starts_at: '2027-01-15T18:00:00+00:00',
  ends_at: '2027-01-15T20:00:00+00:00',
  cancel_until: '2027-01-15T15:00:00+00:00',
};

/** Zu jeder Art eine Zeile mit allem, was die Datenbank mitgibt. */
const ROWS: Record<string, Partial<PushRow>> = {
  neues_angebot: {
    offer_id: OFFER,
    payload: {
      count: 1,
      location_id: LOCATION,
      location_name: 'Atelier Ton',
      offers: OFFERS.slice(0, 1),
    },
  },
  neue_angebote: { payload: { count: 5, city_name: 'Münster', offers: OFFERS } },
  erinnerung: { voucher_id: VOUCHER, payload: BOOKING },
  erinnerung_vortag: { voucher_id: VOUCHER, payload: BOOKING },
  code_laeuft_ab: {
    voucher_id: VOUCHER,
    payload: { ...BOOKING, starts_at: '2027-01-01T09:00:00Z' },
  },
  angebot_abgesagt: {
    voucher_id: VOUCHER,
    payload: { ...BOOKING, message: 'Der Ofen ist kaputt.' },
  },
  support_antwort: { payload: {} },
};
const push = (type: string, extra: Partial<PushRow> = {}, locale: PushLocale = 'de', now = NOW) =>
  pushContent(
    {
      notification_type: type,
      offer_id: null,
      voucher_id: null,
      payload: null,
      ...ROWS[type],
      ...extra,
    },
    locale,
    now,
  );
const booking = (type: string, payload: object, locale: PushLocale = 'de', now = NOW) =>
  push(type, { payload: { ...BOOKING, ...payload } }, locale, now);

describe('alle Arten', () => {
  it('jede Art aus der Datenbank hat einen Text in beiden Sprachen', async () => {
    const sql = (await readMigrationFiles()).map((file) => file.sql).join('\n');
    const list = /create type public\.notification_type as enum \(([^)]*)\)/.exec(sql)?.[1] ?? '';
    const added = sql.matchAll(
      /alter type public\.notification_type add value (?:if not exists )?'(\w+)'/g,
    );
    const types = [...list.matchAll(/'(\w+)'/g), ...added].map((match) => match[1]!);
    expect(types.sort()).toEqual(Object.keys(ROWS).sort());

    for (const type of types) {
      const de = push(type)!;
      const en = push(type, {}, 'en')!;
      for (const content of [de, en]) {
        expect(`${content.title} ${content.body}`).not.toMatch(/undefined|null|NaN|\s{2}|\s[.,:]/);
        expect(content.title.length, content.title).toBeLessThanOrEqual(60);
        expect(content.validUntil!.getTime()).toBeGreaterThan(NOW.getTime());
      }
      expect(en.title).not.toBe(de.title);
      expect(en.url).toBe(de.url);
    }
  });

  it('ohne Pflichtangaben oder bei unbekannter Art kommt nichts', () => {
    // Eine Antwort vom Team braucht keine Angaben, siehe unten
    const types = Object.keys(ROWS).filter((type) => type !== 'support_antwort');
    for (const type of types) expect(push(type, { payload: {} })).toBeNull();
    expect(push('erinnerung', { voucher_id: null })).toBeNull();
    expect(push('gibt_es_nicht', { voucher_id: VOUCHER, payload: BOOKING })).toBeNull();
  });
});

describe('neue Angebote', () => {
  it('eins vom Lieblingsort führt direkt dorthin', () => {
    expect(push('neues_angebot')).toMatchObject({
      title: 'Neu bei Atelier Ton ✨',
      body: 'Töpferkurs · −40\u00a0%',
      url: `/angebot/${OFFER}`,
      channel: 'angebote',
    });
  });

  it('mehrere vom selben Ort führen zum Ort', () => {
    const payload = {
      count: 5,
      location_id: LOCATION,
      location_name: 'Atelier Ton',
      offers: OFFERS,
    };
    expect(push('neues_angebot', { offer_id: null, payload })).toMatchObject({
      title: '5 neue Angebote bei Atelier Ton ✨',
      body: 'Töpferkurs −40\u00a0%, Pasta-Abend −30\u00a0%, Yoga und 2 weitere',
      url: `/standort/${LOCATION}`,
    });
  });

  it('zu Interessen: gesammelt in die Liste, einzeln zum Angebot', () => {
    expect(push('neue_angebote', {}, 'en')).toMatchObject({
      title: '5 new offers in Münster ✨',
      body: 'Töpferkurs −40%, Pasta-Abend −30%, Yoga and 2 more',
      url: '/abschnitt/neu',
    });
    expect(
      push('neue_angebote', { offer_id: OFFER, payload: { count: 1, offers: OFFERS.slice(0, 1) } }),
    ).toMatchObject({
      title: 'Neu für dich ✨',
      body: 'Töpferkurs bei Atelier Ton · −40\u00a0%',
      url: `/angebot/${OFFER}`,
    });
    // Geräte in zwei Städten: keine Stadt im Titel
    expect(push('neue_angebote', { payload: { count: 3, offers: OFFERS } })!.title).toBe(
      '3 neue Angebote für dich ✨',
    );
  });
});

describe('Abend vorher', () => {
  it('nennt Uhrzeit und Stornofrist und gilt nur bis Mitternacht', () => {
    expect(push('erinnerung_vortag')).toEqual({
      title: 'Morgen um 19:00 Uhr: Töpferkurs',
      body: 'Bei Atelier Ton. Keine Zeit? Bis morgen, 16:00 Uhr, kannst du stornieren.',
      url: `/code/${VOUCHER}`,
      channel: 'default',
      validUntil: new Date('2027-01-14T23:00:00Z'),
    });
  });

  it('Frist noch heute, Frist schon vorbei', () => {
    expect(booking('erinnerung_vortag', { cancel_until: '2027-01-14T20:00:00Z' })!.body).toContain(
      'Bis heute, 21:00 Uhr, kannst du stornieren.',
    );
    expect(booking('erinnerung_vortag', { cancel_until: '2027-01-14T10:00:00Z' })!.body).toBe(
      'Bei Atelier Ton.',
    );
  });
});

describe('Code läuft ab', () => {
  const RUNNING = '2027-01-01T09:00:00Z';
  it.each([
    [
      'endet abends',
      RUNNING,
      '2027-01-15T17:00:00Z',
      'gilt noch bis morgen, 18:00 Uhr.',
      'valid until tomorrow, 18:00.',
    ],
    [
      'endet um Mitternacht',
      RUNNING,
      '2027-01-15T23:00:00Z',
      'gilt noch den ganzen Tag morgen.',
      'valid all day tomorrow.',
    ],
    [
      'nur morgen',
      '2027-01-15T09:00:00Z',
      '2027-01-15T17:00:00Z',
      'gilt nur morgen von 10:00 bis 18:00 Uhr.',
      'valid only tomorrow from 10:00 until 18:00.',
    ],
    [
      'nur morgen, ganzer Tag',
      '2027-01-14T23:00:00Z',
      '2027-01-15T23:00:00Z',
      'gilt nur morgen.',
      'valid only tomorrow.',
    ],
  ])('%s', (_name, starts_at, ends_at, de, en) => {
    expect(booking('code_laeuft_ab', { starts_at, ends_at })).toMatchObject({
      title: 'Dein Code läuft morgen ab',
      body: `Töpferkurs bei Atelier Ton: ${de}`,
      validUntil: new Date('2027-01-14T23:00:00Z'),
    });
    expect(booking('code_laeuft_ab', { starts_at, ends_at }, 'en')!.body).toBe(
      `Töpferkurs at Atelier Ton: ${en}`,
    );
  });

  it('kommt sie erst nach Mitternacht an die Reihe, heißt es „heute“', () => {
    const content = booking(
      'code_laeuft_ab',
      { starts_at: RUNNING, ends_at: '2027-01-15T17:00:00Z' },
      'de',
      new Date('2027-01-15T00:30:00Z'),
    );
    expect(content).toMatchObject({
      title: 'Dein Code läuft heute ab',
      validUntil: new Date('2027-01-15T17:00:00Z'),
    });
    expect(content!.body).toContain('gilt noch bis heute, 18:00 Uhr');
  });
});

describe('Erinnerung und Absage', () => {
  it('Erinnerung mit Uhrzeit und Code, auch in der Sommerzeit', () => {
    expect(booking('erinnerung', { starts_at: '2027-07-15T17:00:00Z' })!.body).toBe(
      'Töpferkurs startet um 19:00 Uhr bei Atelier Ton. Dein Code: K7M4PX',
    );
  });

  it('Absage mit und ohne Begründung, lange wird gekürzt', () => {
    expect(push('angebot_abgesagt')!.body).toBe(
      'Atelier Ton hat abgesagt: „Der Ofen ist kaputt“. Dein Code ist storniert, du musst nichts tun.',
    );
    expect(booking('angebot_abgesagt', { message: '' }, 'en')!.body).toBe(
      'Atelier Ton has cancelled. Your code is void, there’s nothing you need to do.',
    );
    expect(booking('angebot_abgesagt', { message: 'x'.repeat(500) })!.body.length).toBeLessThan(
      220,
    );
  });
});

describe('Antwort vom Team', () => {
  it('führt in den Chat und verrät nichts auf dem Sperrbildschirm', () => {
    const content = push('support_antwort', { payload: { answer: 'Dein Konto ist frei.' } })!;
    expect(content).toEqual({
      title: 'Antwort auf deine Frage',
      body: 'Unser Team hat dir geschrieben. Tippe hier, um es zu lesen.',
      url: '/hilfe/chat',
      channel: 'default',
      validUntil: new Date('2027-01-21T17:00:00Z'),
    });
  });
});
