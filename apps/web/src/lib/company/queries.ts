import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@repo/shared';
import type { Company } from './form';

export type MyLocation = Pick<
  Tables<'locations'>,
  'name' | 'street' | 'postal_code' | 'city' | 'phone' | 'website' | 'image_paths'
>;

/** Eigenes Unternehmen (RLS: nur das eigene bzw. als Admin alle). Menü und Seite teilen es sich. */
export const getMyCompany = cache(async (companyId: string): Promise<Company | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('companies')
    .select('id, name, description, logo_path')
    .eq('id', companyId)
    .maybeSingle();
  if (error) throw new Error(`Unternehmen konnte nicht geladen werden: ${error.message}`);
  return data;
});

/** Angaben und Bilder des eigenen Standorts für das Profil. */
export async function getMyLocation(locationId: string): Promise<MyLocation | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('locations')
    .select('name, street, postal_code, city, phone, website, image_paths')
    .eq('id', locationId)
    .maybeSingle();
  if (error) throw new Error(`Standort konnte nicht geladen werden: ${error.message}`);
  return data;
}

/** Gespeicherte Bilder des eigenen Partner-Standorts. */
export async function getMyLocationImages(locationId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('locations')
    .select('image_paths')
    .eq('id', locationId)
    .single();
  if (error) throw new Error(`Standortbilder konnten nicht geladen werden: ${error.message}`);
  return data.image_paths;
}
