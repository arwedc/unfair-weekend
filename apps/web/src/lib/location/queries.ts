import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { LocationDetails } from './form';

/** Adresse und Kontakt des eigenen Standorts (RLS liefert nur den eigenen). */
export async function getMyLocationDetails(locationId: string): Promise<LocationDetails> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('locations')
    .select('name, street, postal_code, city, lat, lng, phone, website')
    .eq('id', locationId)
    .single();
  if (error) throw new Error(`Standort konnte nicht geladen werden: ${error.message}`);
  return data;
}
