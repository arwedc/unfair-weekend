import 'server-only';
import { cache } from 'react';
import type { OfferInput, Tables } from '@repo/shared';
import { SEAT_HOLDING_STATUSES } from '@/lib/offers/form';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/uuid';

export type Offer = Tables<'offers'>;

/** Eigene Angebote des Standorts (RLS liefert nur diese), neueste Termine zuerst. */
export async function listMyOffers(): Promise<Offer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .order('relevant_at', { ascending: false });
  if (error) throw new Error(`Angebote konnten nicht geladen werden: ${error.message}`);
  return data;
}

/**
 * Eigenes Angebot. `null` heißt: gibt es nicht oder gehört einem anderen Standort. Seite und
 * Seitentitel fragen beide danach, `cache` macht daraus eine Anfrage.
 */
export const getMyOffer = cache(async (id: string): Promise<Offer | null> => {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from('offers').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`Angebot konnte nicht geladen werden: ${error.message}`);
  return data;
});

/** Steht genau dieses Angebot schon in der App? Dann seine Kennung, sonst `null`. */
export async function findSameOffer(input: OfferInput): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('offers')
    .select('id')
    .eq('status', 'aktiv')
    .eq('title', input.title)
    .eq('deal_price_cents', input.deal_price_cents)
    .eq('starts_at', input.starts_at)
    .eq('ends_at', input.ends_at)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Angebote konnten nicht geladen werden: ${error.message}`);
  return data?.id ?? null;
}

/**
 * Gibt es schon Codes (aktiv, eingelöst oder No-Show)? Dann sperrt `update_offer`
 * Zeit, Adresse und Preise (wie `private.offer_has_codes`).
 */
export async function offerHasCodes(offerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from('vouchers')
    .select('id', { count: 'exact', head: true })
    .eq('offer_id', offerId)
    .in('status', SEAT_HOLDING_STATUSES);
  if (error) throw new Error(`Codes konnten nicht geladen werden: ${error.message}`);
  return (count ?? 0) > 0;
}

/** Aktuelle Admin-Einstellungen (Mindestrabatt). `settings` ist für alle lesbar. */
export async function getMinDiscountPercent(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from('settings').select('min_discount_percent').maybeSingle();
  return data?.min_discount_percent ?? 20;
}

/** Adresse des eigenen Standorts als Vorbelegung für neue Angebote. */
export async function getMyLocationAddress(
  locationId: string,
): Promise<{ street: string; postal_code: string; city: string }> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('locations')
    .select('street, postal_code, city')
    .eq('id', locationId)
    .maybeSingle();
  return data ?? { street: '', postal_code: '', city: '' };
}
