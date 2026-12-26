import { describe, expect, it } from 'vitest';
import { getErrorMessages, parseRpcError, RPC_ERROR_MESSAGES } from '../constants/errors';
import { offerTimeLabel, relativeDistance } from '../utils/time-labels';
import { formatDate, formatDateTime, formatDay } from '../utils/datetime';
import { formatDiscount, formatPrice } from '../utils/money';
import { seatsLabel } from '../utils/seats';
import { getLabels } from './labels';
import { isLocale, resolveLocale } from './locale';
import { translateValidationMessage } from './validation';
import {
  claimVoucherSchema,
  createOfferInputSchema,
  createOfferTemplateSchema,
  emailSchema,
  joinWaitlistSchema,
  offerInputSchema,
  paymentSettingsSchema,
  redeemCodeSchema,
  registerCompanySchema,
  userSignUpSchema,
} from '../schemas';

describe('Sprache', () => {
  it('erkennt Sprachen aus Browser- und Geräteangaben', () => {
    expect(resolveLocale('en-US')).toBe('en');
    expect(resolveLocale('de_DE')).toBe('de');
    expect(resolveLocale('fr')).toBe('de');
    expect(resolveLocale(undefined)).toBe('de');
    expect(isLocale('en')).toBe(true);
    expect(isLocale('EN')).toBe(false);
  });
});

describe('Labels', () => {
  it('liefert für beide Sprachen dieselben Schlüssel', () => {
    const de = getLabels('de');
    const en = getLabels('en');
    for (const key of Object.keys(de) as (keyof typeof de)[]) {
      expect(Object.keys(en[key]).sort()).toEqual(Object.keys(de[key]).sort());
    }
    expect(en.offerCategory.kochen_essen).toBe('Cooking & Food');
  });
});

describe('Fehlermeldungen', () => {
  it('hat für jeden Code einen englischen Text', () => {
    const en = getErrorMessages('en');
    for (const code of Object.keys(RPC_ERROR_MESSAGES)) {
      expect(en.rpc[code as keyof typeof en.rpc]).toBeTruthy();
    }
  });

  it('nimmt auf Englisch den Standardtext statt des deutschen Server-Details', () => {
    const error = { message: 'AUSGEBUCHT', details: 'Es sind nur noch 2 Plätze frei.' };
    expect(parseRpcError(error)?.message).toBe('Es sind nur noch 2 Plätze frei.');
    expect(parseRpcError(error, 'en')?.message).toBe(getErrorMessages('en').rpc.AUSGEBUCHT);
    expect(parseRpcError({ message: 'irgendwas' }, 'en')?.message).toBe(
      'Something went wrong. Please try again.',
    );
  });
});

describe('Formate auf Englisch', () => {
  const now = '2026-11-13T10:00:00Z';

  it('formatiert Datum und Tag', () => {
    expect(formatDate('2026-11-14T17:00:00Z', { locale: 'en' })).toBe('Sat 14 Nov');
    expect(formatDate('2026-11-14T17:00:00Z', { locale: 'en', withYear: true })).toBe(
      'Sat 14 Nov 2026',
    );
    expect(formatDay('2026-11-14T17:00:00Z', now, 'en')).toBe('tomorrow');
    expect(formatDateTime('2026-11-13T17:00:00Z', now, 'en')).toBe('today, 18:00');
  });

  it('formatiert Preise und Rabatte', () => {
    expect(formatPrice(245000, { locale: 'en' })).toBe('€2,450.00');
    expect(formatPrice(2400, { locale: 'en', omitZeroCents: true })).toBe('€24');
    expect(formatPrice(245000)).toBe('2.450,00 €');
    expect(formatDiscount(40, 'en')).toBe('−40%');
  });

  it('beschriftet Plätze und Zeiten', () => {
    expect(seatsLabel(0, 'en')).toBe('Sold out');
    expect(seatsLabel(2, 'en')).toBe('Only 2 spots left');
    expect(seatsLabel(10, 'en')).toBe('10 spots available');
    expect(relativeDistance('2026-11-13T11:00:00Z', now, 'en')).toBe('in 1 hr');
    expect(
      offerTimeLabel(
        { type: 'einzeltermin', startsAt: '2026-11-13T09:00:00Z', endsAt: '2026-11-13T12:00:00Z' },
        now,
        'en',
      ).text,
    ).toBe('happening now');
  });
});

describe('Validierungstexte', () => {
  it('übersetzt feste und parametrisierte Meldungen', () => {
    const email = emailSchema.safeParse('kein-mail');
    expect(email.success).toBe(false);
    expect(translateValidationMessage(email.error?.issues[0]?.message ?? '', 'en')).toBe(
      'Please enter a valid email address.',
    );
    expect(translateValidationMessage('Titel: mindestens 3 Zeichen.', 'en')).toBe(
      'Title: at least 3 characters.',
    );
    expect(translateValidationMessage('Der Rabatt muss mindestens 20 % betragen.', 'en')).toBe(
      'The discount must be at least 20%.',
    );
    expect(translateValidationMessage('Unbekannt.', 'en')).toBe('Unbekannt.');
    expect(translateValidationMessage('Titel fehlt.', 'de')).toBe('Titel fehlt.');
  });

  it('kennt jede Meldung der Formulare auf Deutsch und Englisch', () => {
    const long = 'x'.repeat(3000);
    // Leere Felder kommen aus den Formularen als NaN (Zahlen) oder '' (Texte).
    const offers = [
      {},
      { title: '', description: 'kurz', address: '', capacity: Number.NaN, max_per_user: 1.5 },
      { title: long, description: long, address: long, capacity: 0, max_per_user: 0 },
      { capacity: 5000, max_per_user: 50, original_price_cents: 0, deal_price_cents: -1 },
      { original_price_cents: 10_000_001, deal_price_cents: 12.5, lat: Number.NaN, lng: 500 },
      { image_paths: [''], original_price_cents: 9.5 },
      { image_paths: Array.from({ length: 6 }, () => long) },
    ];
    const results = [
      ...offers.map((input) => createOfferInputSchema({ minDiscountPercent: 20 }).safeParse(input)),
      ...[{}, { name: long, duration_minutes: 0 }, { duration_minutes: 1_000_000 }].map((input) =>
        createOfferTemplateSchema({ minDiscountPercent: 20 }).safeParse(input),
      ),
      ...[{}, { code: ' ' }, { code: long }].map((input) => redeemCodeSchema.safeParse(input)),
      ...[Number.NaN, 0, 1.5, 21].map((seats) =>
        claimVoucherSchema.safeParse({ offer_id: 'x', seats }),
      ),
      ...[Number.NaN, -1, 5001].map((commission_bps) =>
        paymentSettingsSchema.safeParse({ payments_enabled: true, commission_bps }),
      ),
      registerCompanySchema.safeParse({ company_name: 'A', postal_code: '4814', phone: long }),
      userSignUpSchema.safeParse({ email: 'x', password: 'kurz', age: 0, interests: ['x'] }),
      joinWaitlistSchema.safeParse({ email: 'x', figure: '01a2b3', locale: 'de' }),
    ];
    const messages = new Set(results.flatMap((r) => r.error?.issues.map((i) => i.message) ?? []));
    expect(messages.size).toBeGreaterThan(40);
    for (const message of messages) {
      // Zod-Standardtexte wie „Too big: expected number …“ gehören in kein Formular.
      expect(message).not.toMatch(/^(Invalid|Too|Expected|Unrecognized)/);
      expect(translateValidationMessage(message, 'en'), message).not.toBe(message);
      expect(translateValidationMessage(message, 'en')).not.toMatch(/[äöüß]|Bitte|fehlt/);
    }
  });

  it('nennt den höchsten Preis in der Schreibweise der Sprache', () => {
    const parsed = offerInputSchema.safeParse({ original_price_cents: 10_000_001 });
    const message = parsed.error?.issues.find((i) => i.path[0] === 'original_price_cents')?.message;
    expect(message).toBe('Der Originalpreis darf höchstens 100.000\u00a0€ betragen.');
    expect(translateValidationMessage(message ?? '', 'en')).toBe(
      'The original price can be at most €100,000.',
    );
  });
});
