import { describe, expect, it } from 'vitest';
import { getMessages } from '@/lib/i18n/messages';
import type { OfferFormValues } from './form';
import { remainingErrors, validateStep } from './steps';

const context = {
  minDiscountPercent: 20,
  messages: getMessages('de').offers.validation,
  now: new Date('2026-12-01T12:00:00Z'),
};

const valid: OfferFormValues = {
  title: 'Pasta-Abend',
  description: 'Wir kneten Teig und kochen drei Soßen.',
  category: 'kochen_essen',
  type: 'einzeltermin',
  starts_at: '2026-12-10T19:00',
  ends_at: '2026-12-10T22:00',
  original_price: '50',
  deal_price: '35',
  capacity: '10',
  max_per_user: '2',
  street: 'Teststraße 1',
  postal_code: '48143',
  city: 'Münster',
};

describe('remainingErrors', () => {
  it('blendet einen Fehler aus, sobald die Eingabe stimmt', () => {
    const errors = validateStep('preis', { ...valid, deal_price: '45' }, context);
    expect(errors.deal_price).toContain('20 %');
    expect(remainingErrors(errors, 'deal_price', valid, context)).toEqual({});
  });

  it('zeigt den passenden Text, wenn die Eingabe anders falsch ist', () => {
    const errors = validateStep('preis', { ...valid, deal_price: '' }, context);
    const next = remainingErrors(errors, 'deal_price', { ...valid, deal_price: '60' }, context);
    expect(next.deal_price).toBe(context.messages.dealBelowOriginal);
  });

  it('prüft verbundene Felder mit: Der neue Beginn behebt den Fehler am Ende', () => {
    const errors = validateStep('wann', { ...valid, starts_at: '2026-12-10T23:00' }, context);
    expect(Object.keys(errors)).toEqual(['ends_at']);
    expect(remainingErrors(errors, 'starts_at', valid, context)).toEqual({});
  });

  it('meldet beim Tippen keine neuen Fehler', () => {
    const errors = { original_price: 'Fehlt.' };
    const next = remainingErrors(errors, 'original_price', { ...valid, deal_price: '' }, context);
    expect(next).toEqual({});
  });

  it('lässt Fehler an anderen Feldern stehen', () => {
    const errors = { title: 'Vom Server abgelehnt.', street: 'Nicht gefunden.' };
    expect(remainingErrors(errors, 'capacity', valid, context)).toBe(errors);
    expect(remainingErrors(errors, 'city', valid, context)).toEqual({ title: errors.title });
  });
});
