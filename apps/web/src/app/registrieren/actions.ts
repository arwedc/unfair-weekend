'use server';

import { redirect } from 'next/navigation';
import { parseRpcError, registerCompanySchema } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { getMyAccount } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';
import { isPhoneLike, normalizeWebsite } from '@/lib/location/form';
import { geocode } from '@/lib/offers/geocode';
import { createClient } from '@/lib/supabase/server';

const FIELDS = [
  'company_name',
  'company_description',
  'location_name',
  'street',
  'postal_code',
  'city',
  'phone',
  'website',
] as const;

export type RegistrationField = (typeof FIELDS)[number];

export interface RegistrationState {
  errors: Partial<Record<RegistrationField, string>>;
  formError?: string;
  values?: Partial<Record<RegistrationField, string>>;
}

export async function registerCompanyAction(
  _prev: RegistrationState,
  formData: FormData,
): Promise<RegistrationState> {
  const account = await getMyAccount();
  if (account?.role !== 'standort') redirect('/login');
  if (account.location) redirect('/antrag');

  const { locale, t } = await getT();
  const m = t.onboarding.registration;
  const values: RegistrationState['values'] = {};
  for (const field of FIELDS) values[field] = String(formData.get(field) ?? '').trim();

  const parsed = registerCompanySchema.safeParse(values);
  const errors: RegistrationState['errors'] = {};
  for (const issue of parsed.success ? [] : parsed.error.issues) {
    const key = String(issue.path[0] ?? '') as RegistrationField;
    errors[key] ??= translateValidationMessage(issue.message, locale);
  }
  // In der Datenbank ist die Nummer freiwillig, für die Prüfung brauchen wir sie.
  if (!values.phone) errors.phone = m.phoneRequired;
  else if (!isPhoneLike(values.phone)) errors.phone ??= m.phoneInvalid;
  // „www.cafe.de“ wird zu https://www.cafe.de, sonst ginge der Link in der App ins Leere.
  const website = normalizeWebsite(values.website ?? '');
  if (website === null) errors.website ??= m.websiteInvalid;
  if (!parsed.success || !parsed.data.phone || Object.keys(errors).length > 0) {
    return { errors, values, formError: t.common.checkFields };
  }

  const supabase = await createClient();
  // Koordinaten für die Karte, wenn die Adresse gefunden wird. Ohne sie geht der Antrag trotzdem
  // durch; Angebote holen ihre Koordinaten ohnehin selbst.
  const coords = await geocode(
    supabase,
    parsed.data.street,
    parsed.data.postal_code,
    parsed.data.city,
    locale,
  );

  const { error } = await supabase.rpc('register_company', {
    p_company_name: parsed.data.company_name,
    p_location_name: parsed.data.location_name,
    p_street: parsed.data.street,
    p_postal_code: parsed.data.postal_code,
    p_city: parsed.data.city,
    p_phone: parsed.data.phone,
    ...(parsed.data.company_description
      ? { p_company_description: parsed.data.company_description }
      : {}),
    ...(website ? { p_website: website } : {}),
    ...(coords.ok ? { p_lat: coords.lat, p_lng: coords.lng } : {}),
  });
  if (error) {
    return { errors: {}, values, formError: parseRpcError(error, locale)?.message ?? m.failed };
  }
  redirect('/antrag');
}
