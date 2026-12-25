'use server';

import { revalidatePath } from 'next/cache';
import { locationSchema, parseRpcError } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { requireAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import {
  isPhoneLike,
  LOCATION_FORM_FIELDS,
  locationToFormValues,
  normalizeWebsite,
  sameAddress,
  type LocationFormField,
  type LocationFormState,
  type LocationFormValues,
} from '@/lib/location/form';
import { getMyLocationDetails } from '@/lib/location/queries';
import { geocode } from '@/lib/offers/geocode';
import { createClient } from '@/lib/supabase/server';

function readValues(formData: FormData): LocationFormValues {
  const entries = LOCATION_FORM_FIELDS.map((field) => [
    field,
    String(formData.get(field) ?? '').trim(),
  ]);
  return Object.fromEntries(entries) as LocationFormValues;
}

export async function updateLocationAction(
  _prev: LocationFormState,
  formData: FormData,
): Promise<LocationFormState> {
  const [{ location }, { locale, t }] = await Promise.all([requireAccount(), getT()]);
  const m = t.account.location;
  const values = readValues(formData);
  const website = normalizeWebsite(values.website);
  const parsed = locationSchema.safeParse({ ...values, website: website ?? values.website });

  const errors: LocationFormState['errors'] = {};
  if (website === null) errors.website = m.websiteInvalid;
  if (!isPhoneLike(values.phone)) errors.phone = m.phoneInvalid;
  for (const issue of parsed.error?.issues ?? []) {
    const field = String(issue.path[0] ?? '') as LocationFormField;
    errors[field] ??= translateValidationMessage(issue.message, locale);
  }
  if (!parsed.success || Object.keys(errors).length > 0) {
    return { errors, values, formError: t.common.checkFields };
  }

  const input = parsed.data;
  const supabase = await createClient();
  const existing = await getMyLocationDetails(location.id);
  const addressKept = sameAddress(existing, input);

  // Eine unveränderte Adresse behält ihre Koordinaten. Eine neue muss sich finden lassen: Sonst
  // stünde sie mit einem Tippfehler in der App und ließe sich für kein Angebot verwenden.
  let coords =
    addressKept && existing.lat !== null && existing.lng !== null
      ? { lat: existing.lat, lng: existing.lng }
      : null;
  if (!coords) {
    const found = await geocode(supabase, input.street, input.postal_code, input.city, locale);
    if (found.ok) coords = { lat: found.lat, lng: found.lng };
    else if (!addressKept) return { errors: { street: found.message }, values };
  }

  const { data, error } = await supabase.rpc('update_my_location', {
    p_name: input.name,
    p_street: input.street,
    p_postal_code: input.postal_code,
    p_city: input.city,
    ...(coords ? { p_lat: coords.lat, p_lng: coords.lng } : {}),
    ...(input.phone ? { p_phone: input.phone } : {}),
    ...(input.website ? { p_website: input.website } : {}),
  });
  if (error || !data) {
    const message = parseRpcError(error, locale)?.message ?? t.common.saveFailed;
    return { errors: {}, values, formError: message };
  }

  // Der Name steht auch im Menü, deshalb alles darunter neu laden.
  revalidatePath('/profil', 'layout');
  return { errors: {}, values: locationToFormValues(data), saved: true };
}
