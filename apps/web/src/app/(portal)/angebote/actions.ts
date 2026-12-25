'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  createOfferInputSchema,
  offerInputSchema,
  offerReasonSchema,
  parseRpcError,
  toRpcArgs,
  type OfferInput,
} from '@repo/shared';
import { translateValidationMessage, type Locale } from '@repo/shared/i18n';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import type { Messages } from '@/lib/i18n/messages';
import { berlinLocalToUtc } from '@/lib/offers/berlin-time';
import {
  joinAddress,
  LOCKED_WHEN_CODES,
  OFFER_FORM_FIELDS,
  offerToFormValues,
  parseEuroToCents,
  utcToBerlinInput,
  type OfferFormField,
  type OfferFormState,
  type OfferFormValues,
} from '@/lib/offers/form';
import { geocode } from '@/lib/offers/geocode';
import {
  findSameOffer,
  getMinDiscountPercent,
  getMyOffer,
  offerHasCodes,
  type Offer,
} from '@/lib/offers/queries';
import { createClient } from '@/lib/supabase/server';

type Errors = OfferFormState['errors'];

/** Fehler aus Zod (Feldnamen wie in der DB) → Formularfeld. */
const SCHEMA_FIELD_TO_FORM: Record<string, OfferFormField> = {
  original_price_cents: 'original_price',
  deal_price_cents: 'deal_price',
  address: 'street',
  lat: 'street',
  lng: 'street',
};

/** RPC-Fehlercodes, die sich einem Feld zuordnen lassen. Alles andere oben im Formular. */
const RPC_CODE_TO_FIELD: Partial<Record<string, OfferFormField>> = {
  RABATT_ZU_GERING: 'deal_price',
  PREIS_UNGUELTIG: 'deal_price',
  ZEIT_UNGUELTIG: 'ends_at',
  ZEIT_IN_VERGANGENHEIT: 'starts_at',
  BILDER_UNGUELTIG: 'image_paths',
  ADRESSE_UNGUELTIG: 'street',
  KONTINGENT_ZU_KLEIN: 'capacity',
};

function readValues(formData: FormData): OfferFormValues {
  const values: OfferFormValues = {};
  for (const field of OFFER_FORM_FIELDS) values[field] = String(formData.get(field) ?? '').trim();
  values.image_paths = [];
  return values;
}

function toInt(value: string | undefined): number {
  return /^\d+$/.test(value ?? '') ? Number(value) : Number.NaN;
}

/**
 * Zeitpunkt aus dem Formular als UTC. Ein unverändertes Feld gibt genau den gespeicherten Wert
 * zurück: Das Formular kennt nur Minuten, und `update_offer` hielte fehlende Sekunden für eine
 * Änderung, die bei vorhandenen Codes gesperrt ist.
 */
function toTimestamp(value: string, saved: string | undefined): string | undefined {
  if (saved && utcToBerlinInput(saved) === value) return saved;
  return berlinLocalToUtc(value)?.toISOString();
}

/**
 * Wandelt Formularwerte in die Eingabe für create_offer/update_offer um,
 * inklusive Koordinaten. Gibt Feldfehler zurück, wenn etwas nicht passt.
 */
async function buildInput(
  values: OfferFormValues,
  context: { existing?: Offer; minDiscountPercent: number; strict: boolean },
): Promise<{ input?: OfferInput; errors: Errors }> {
  const { locale, t } = await getT();
  const m = t.offers.validation;
  const errors: Errors = {};
  const v = (field: (typeof OFFER_FORM_FIELDS)[number]) => values[field] ?? '';

  const originalCents = parseEuroToCents(v('original_price'));
  const dealCents = parseEuroToCents(v('deal_price'));
  if (originalCents === null) errors.original_price = m.priceOriginal;
  if (dealCents === null) errors.deal_price = m.priceDeal;

  const startsAt = toTimestamp(v('starts_at'), context.existing?.starts_at);
  const endsAt = toTimestamp(v('ends_at'), context.existing?.ends_at);
  if (!startsAt) errors.starts_at = m.dateTime;
  if (!endsAt) errors.ends_at = m.dateTime;

  const street = v('street');
  const postalCode = v('postal_code');
  const city = v('city');
  if (street.length < 2) errors.street = m.street;
  if (!/^\d{5}$/.test(postalCode)) errors.postal_code = m.postalCode;
  if (city.length < 2) errors.city = m.city;
  const address = joinAddress(street, postalCode, city);

  // Koordinaten: unveränderte Adresse behält ihre Koordinaten, sonst Geocoding.
  let lat = 0;
  let lng = 0;
  if (!errors.street && !errors.postal_code && !errors.city) {
    if (context.existing && context.existing.address === address) {
      lat = context.existing.lat;
      lng = context.existing.lng;
    } else {
      const supabase = await createClient();
      const result = await geocode(supabase, street, postalCode, city, locale);
      if (result.ok) {
        lat = result.lat;
        lng = result.lng;
      } else {
        errors.street = result.message;
      }
    }
  }

  // Trotzdem alles prüfen, damit alle Fehler auf einmal erscheinen. Die Texte von oben gehen vor.
  const schema = context.strict
    ? createOfferInputSchema({ minDiscountPercent: context.minDiscountPercent })
    : offerInputSchema;
  const parsed = schema.safeParse({
    title: v('title'),
    description: v('description'),
    category: v('category') || undefined,
    image_paths: values.image_paths ?? [],
    original_price_cents: originalCents,
    deal_price_cents: dealCents,
    capacity: toInt(v('capacity')),
    max_per_user: toInt(v('max_per_user')),
    address,
    lat,
    lng,
    type: v('type'),
    starts_at: startsAt,
    ends_at: endsAt,
  });

  for (const issue of parsed.error?.issues ?? []) {
    const key = String(issue.path[0] ?? '');
    const field = SCHEMA_FIELD_TO_FORM[key] ?? (key as OfferFormField);
    errors[field] ??= translateValidationMessage(issue.message, locale);
  }
  return Object.keys(errors).length === 0 ? { input: parsed.data, errors } : { errors };
}

function rpcFailure(
  error: Parameters<typeof parseRpcError>[0],
  values: OfferFormValues,
  locale: Locale,
  t: Messages,
): OfferFormState {
  const parsed = parseRpcError(error, locale);
  const message = parsed?.message ?? t.common.saveFailed;
  const field = parsed ? RPC_CODE_TO_FIELD[parsed.code] : undefined;
  return field
    ? { errors: { [field]: message }, values }
    : { errors: {}, formError: message, values };
}

export async function createOfferAction(
  prev: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  await requireAccount();
  const { locale, t } = await getT();
  const values = readValues(formData);
  const minDiscountPercent = await getMinDiscountPercent();
  const { input, errors } = await buildInput(values, { minDiscountPercent, strict: true });
  if (!input) return { errors, values, formError: t.common.checkFields };

  // Beim letzten Versuch ging vielleicht nur die Antwort verloren. Dann steht das Angebot schon in
  // der App, und ein zweites würde alle Nutzer noch einmal benachrichtigen.
  let offerId = prev.unanswered ? await findSameOffer(input) : null;
  if (!offerId) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('create_offer', toRpcArgs(input));
    if (error || !data) return rpcFailure(error, values, locale, t);
    offerId = data.id;
  }

  revalidatePath('/angebote');
  redirect(`/angebote/${offerId}?neu=1`);
}

export async function updateOfferAction(
  offerId: string,
  _prev: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  await requireAccount();
  const { locale, t } = await getT();
  const values = readValues(formData);

  let existing: Offer | null;
  let locked: boolean;
  try {
    [existing, locked] = await Promise.all([getMyOffer(offerId), offerHasCodes(offerId)]);
  } catch {
    // Datenbank gerade nicht erreichbar: Eingaben behalten statt auf die Fehlerseite zu wechseln.
    return { errors: {}, formError: t.common.saveFailed, values };
  }
  if (!existing) return { errors: {}, formError: t.offers.notFound };

  if (locked) {
    // Gesperrte Felder sind im Formular deaktiviert und kommen nicht mit. Gespeicherte Werte nehmen.
    const saved = offerToFormValues(existing);
    for (const field of LOCKED_WHEN_CODES) {
      if (field !== 'image_paths') values[field] = saved[field];
    }
  }

  // Mindestrabatt und „nicht in der Vergangenheit“ nur prüfen, wenn Preise oder Zeiten neu sind.
  const before = offerToFormValues(existing);
  const changedPriceOrTime = (
    ['original_price', 'deal_price', 'starts_at', 'ends_at', 'type'] as const
  ).some((f) => values[f] !== before[f]);
  const minDiscountPercent = await getMinDiscountPercent();
  const { input, errors } = await buildInput(values, {
    existing,
    minDiscountPercent,
    strict: changedPriceOrTime,
  });
  if (!input) return { errors, values, formError: t.common.checkFields };

  const supabase = await createClient();
  const { error } = await supabase.rpc('update_offer', {
    p_offer_id: offerId,
    ...toRpcArgs(input),
  });
  if (error) return rpcFailure(error, values, locale, t);

  revalidatePath('/angebote');
  revalidatePath(`/angebote/${offerId}`);
  return { errors: {}, values, saved: true };
}

export interface CancelOfferState {
  error?: string;
}

export async function cancelOfferAction(
  offerId: string,
  _prev: CancelOfferState,
  formData: FormData,
): Promise<CancelOfferState> {
  await requireAccount();
  const { locale, t } = await getT();
  const reasonRaw = String(formData.get('reason') ?? '').trim();
  const parsed = offerReasonSchema.safeParse({ reason: reasonRaw || undefined });
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message;
    return {
      error: issue ? translateValidationMessage(issue, locale) : t.offers.cancel.reasonTooLong,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('cancel_offer', {
    p_offer_id: offerId,
    ...(parsed.data.reason ? { p_reason: parsed.data.reason } : {}),
  });
  if (error) return { error: parseRpcError(error, locale)?.message ?? t.offers.cancel.failed };

  const cancelled = (data as { cancelled_vouchers?: number } | null)?.cancelled_vouchers ?? 0;
  revalidatePath('/angebote');
  revalidatePath(`/angebote/${offerId}`);
  redirect(`/angebote/${offerId}?abgesagt=${cancelled}`);
}
