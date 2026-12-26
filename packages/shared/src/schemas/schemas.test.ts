import { describe, expect, it } from 'vitest';
import { translateValidationMessage } from '../i18n';
import {
  createOfferInputSchema,
  createOfferTemplateSchema,
  joinWaitlistSchema,
  locationSignUpSchema,
  newPasswordSchema,
  normalizeShortCode,
  offerInputSchema,
  offerTemplateSchema,
  profileSchema,
  registerCompanySchema,
  reportReviewSchema,
  settingsSchema,
  toRpcArgs,
} from './index';

const validOffer = {
  title: 'Pasta-Kurs mit Nonna',
  description: 'Frische Pasta von Hand, inklusive Wein.',
  category: 'kochen_essen' as const,
  image_paths: ['loc/bild-1.jpg'],
  original_price_cents: 4000,
  deal_price_cents: 2400,
  capacity: 10,
  max_per_user: 2,
  address: 'Prinzipalmarkt 1, 48143 Münster',
  lat: 51.9625,
  lng: 7.628,
  type: 'einzeltermin' as const,
  starts_at: '2026-11-20T17:00:00Z',
  ends_at: '2026-11-20T20:00:00Z',
};

const issuePaths = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join('.')) ?? [];

describe('toRpcArgs', () => {
  it('ergänzt das Präfix p_', () => {
    expect(toRpcArgs({ first_name: 'Mia', last_name: 'Muster' })).toEqual({
      p_first_name: 'Mia',
      p_last_name: 'Muster',
    });
  });
});

describe('newPasswordSchema', () => {
  const message = (password: string) =>
    newPasswordSchema.safeParse(password).error?.issues[0]?.message;

  it('verlangt Länge, Groß- und Kleinbuchstaben und eine Zahl', () => {
    expect(newPasswordSchema.safeParse('Sommer2026').success).toBe(true);
    expect(message('Ab1')).toBe('Das Passwort braucht mindestens 8 Zeichen.');
    for (const weak of ['sommer2026', 'SOMMER2026', 'SommerSonne', 'ÄÖÜ!sommer1']) {
      expect(message(weak), weak).toMatch(/Groß- und Kleinbuchstaben/);
    }
  });

  it('gilt auch für die Registrierung und ist übersetzt', () => {
    const parsed = locationSignUpSchema.safeParse({
      email: 'a@example.com',
      password: 'einfach12',
    });
    const issue = parsed.error?.issues[0]?.message ?? '';
    expect(translateValidationMessage(issue, 'en')).toBe(
      'The password needs upper and lower case letters and at least one number.',
    );
  });
});

describe('profileSchema', () => {
  it('trimmt und prüft die Länge', () => {
    expect(profileSchema.parse({ first_name: ' Mia ', last_name: 'Muster' }).first_name).toBe(
      'Mia',
    );
    expect(profileSchema.safeParse({ first_name: '  ', last_name: 'Muster' }).success).toBe(false);
  });
});

describe('registerCompanySchema', () => {
  it('verlangt eine 5-stellige PLZ und beide oder keine Koordinaten', () => {
    const base = {
      company_name: 'Kochschule Münster',
      location_name: 'Kochschule Altstadt',
      street: 'Ludgeristraße 1',
      postal_code: '48143',
      city: 'Münster',
    };
    expect(registerCompanySchema.safeParse(base).success).toBe(true);
    expect(registerCompanySchema.safeParse({ ...base, postal_code: '4814' }).success).toBe(false);
    expect(registerCompanySchema.safeParse({ ...base, lat: 51.9 }).success).toBe(false);
  });

  it('macht leere optionale Felder zu undefined', () => {
    const parsed = registerCompanySchema.parse({
      company_name: 'Kochschule Münster',
      location_name: 'Altstadt',
      street: 'Ludgeristraße 1',
      postal_code: '48143',
      city: 'Münster',
      phone: '  ',
    });
    expect(parsed.phone).toBeUndefined();
  });
});

describe('offerInputSchema', () => {
  it('akzeptiert ein gültiges Angebot', () => {
    expect(offerInputSchema.safeParse(validOffer).success).toBe(true);
  });

  it('lehnt Deal-Preis ≥ Original, zu viele Plätze pro Person und falsche Zeiten ab', () => {
    expect(
      issuePaths(offerInputSchema.safeParse({ ...validOffer, deal_price_cents: 4000 })),
    ).toContain('deal_price_cents');
    expect(issuePaths(offerInputSchema.safeParse({ ...validOffer, max_per_user: 11 }))).toContain(
      'max_per_user',
    );
    expect(
      issuePaths(offerInputSchema.safeParse({ ...validOffer, ends_at: '2026-11-20T16:00:00Z' })),
    ).toContain('ends_at');
  });

  it('erlaubt 0 bis 5 Bilder', () => {
    expect(offerInputSchema.safeParse({ ...validOffer, image_paths: [] }).success).toBe(true);
    expect(
      offerInputSchema.safeParse({ ...validOffer, image_paths: Array(6).fill('x.jpg') }).success,
    ).toBe(false);
  });
});

describe('createOfferInputSchema', () => {
  const now = new Date('2026-11-12T10:00:00Z');

  it('prüft den Mindestrabatt wie der Server', () => {
    const schema = createOfferInputSchema({ minDiscountPercent: 20, now });
    expect(schema.safeParse({ ...validOffer, deal_price_cents: 3200 }).success).toBe(true);
    expect(issuePaths(schema.safeParse({ ...validOffer, deal_price_cents: 3201 }))).toContain(
      'deal_price_cents',
    );
  });

  it('verlangt beim Einzeltermin einen Beginn in der Zukunft, beim Zeitraum ein Ende', () => {
    const schema = createOfferInputSchema({ minDiscountPercent: 20, now });
    const past = {
      ...validOffer,
      starts_at: '2026-11-12T09:00:00Z',
      ends_at: '2026-11-12T12:00:00Z',
    };
    expect(issuePaths(schema.safeParse(past))).toContain('starts_at');
    expect(schema.safeParse({ ...past, type: 'zeitraum' }).success).toBe(true);
  });
});

describe('offerTemplateSchema', () => {
  const validTemplate = {
    name: 'Kochkurs Standard',
    title: validOffer.title,
    description: validOffer.description,
    category: validOffer.category,
    image_paths: [],
    original_price_cents: 4000,
    deal_price_cents: 2400,
    capacity: 10,
    max_per_user: 2,
    type: 'einzeltermin' as const,
    duration_minutes: 180,
  };

  it('akzeptiert eine gültige Vorlage ohne Bild', () => {
    expect(offerTemplateSchema.safeParse(validTemplate).success).toBe(true);
  });

  it('lehnt kurzen Namen, falsche Dauer und falsche Preise ab', () => {
    expect(issuePaths(offerTemplateSchema.safeParse({ ...validTemplate, name: 'K' }))).toContain(
      'name',
    );
    expect(
      issuePaths(offerTemplateSchema.safeParse({ ...validTemplate, duration_minutes: 0 })),
    ).toContain('duration_minutes');
    expect(
      issuePaths(offerTemplateSchema.safeParse({ ...validTemplate, duration_minutes: 129_601 })),
    ).toContain('duration_minutes');
    expect(
      issuePaths(offerTemplateSchema.safeParse({ ...validTemplate, deal_price_cents: 4000 })),
    ).toContain('deal_price_cents');
    expect(
      issuePaths(offerTemplateSchema.safeParse({ ...validTemplate, max_per_user: 11 })),
    ).toContain('max_per_user');
  });

  it('prüft den Mindestrabatt', () => {
    const schema = createOfferTemplateSchema({ minDiscountPercent: 20 });
    expect(schema.safeParse({ ...validTemplate, deal_price_cents: 3200 }).success).toBe(true);
    expect(issuePaths(schema.safeParse({ ...validTemplate, deal_price_cents: 3201 }))).toContain(
      'deal_price_cents',
    );
  });
});

describe('settingsSchema', () => {
  const valid = {
    min_discount_percent: 20,
    cancel_deadline_hours: 3,
    no_show_limit: 2,
    block_days: 30,
    reminder_hours_before: 2,
    max_active_vouchers: 5,
    max_claims_per_day: 10,
  };

  it('akzeptiert die Standardwerte und nennt sonst Feld und Bereich', () => {
    expect(settingsSchema.safeParse(valid).success).toBe(true);
    for (const value of [0, 101, 2.5, Number.NaN, undefined]) {
      const result = settingsSchema.safeParse({ ...valid, max_active_vouchers: value });
      expect(result.error?.issues[0]?.message).toBe('Aktive Codes: ganze Zahl von 1 bis 100.');
    }
  });

  it('hat einen englischen Text', () => {
    const result = settingsSchema.safeParse({ ...valid, block_days: 0 });
    expect(translateValidationMessage(result.error?.issues[0]?.message ?? '', 'en')).toBe(
      'Block duration: whole number from 1 to 365.',
    );
  });
});

describe('reportReviewSchema', () => {
  const review_id = '5eed0000-0000-4000-8000-000000000001';

  it('braucht einen Grund, der Text ist optional', () => {
    expect(reportReviewSchema.parse({ review_id, reason: 'spam', comment: '  ' })).toEqual({
      review_id,
      reason: 'spam',
      comment: undefined,
    });
    const missing = reportReviewSchema.safeParse({ review_id });
    expect(missing.error?.issues[0]?.message).toBe('Bitte einen Grund wählen.');
    expect(
      issuePaths(
        reportReviewSchema.safeParse({ review_id, reason: 'spam', comment: 'x'.repeat(501) }),
      ),
    ).toContain('comment');
  });
});

describe('joinWaitlistSchema', () => {
  const valid = { email: 'mia@example.com', city: 'koeln', figure: '01a2b3', locale: 'de' };

  it('schneidet Leerzeichen um die Adresse ab', () => {
    expect(joinWaitlistSchema.parse({ ...valid, email: ' mia@example.com ' }).email).toBe(
      'mia@example.com',
    );
  });

  it('verlangt Adresse und Stadt mit verständlicher Meldung', () => {
    const { error } = joinWaitlistSchema.safeParse({ ...valid, email: 'mia', city: undefined });
    expect(error?.issues.map((issue) => issue.message)).toEqual([
      'Bitte gib eine gültige E-Mail-Adresse an.',
      'Bitte wähle deine Stadt.',
    ]);
  });

  it('nimmt nur Figuren an, die auch die Datenbank annimmt', () => {
    for (const figure of ['', 'abc', 'ABCDEF', '<script>', 'x'.repeat(13)]) {
      expect(joinWaitlistSchema.safeParse({ ...valid, figure }).success, figure).toBe(false);
    }
  });
});

describe('normalizeShortCode', () => {
  it('vereinheitlicht Eingaben', () => {
    expect(normalizeShortCode('k7q4mx')).toBe('K7Q-4MX');
    expect(normalizeShortCode(' K7Q - 4MX ')).toBe('K7Q-4MX');
  });

  it('lehnt falsche Länge und verwechselbare Zeichen ab', () => {
    expect(normalizeShortCode('K7Q4M')).toBeNull();
    expect(normalizeShortCode('K0Q-4MX')).toBeNull();
  });
});
