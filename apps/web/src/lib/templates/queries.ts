import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { OfferTemplate } from '@/lib/templates/form';
import { isUuid } from '@/lib/uuid';

/** Vorlagen des eigenen Standorts (RLS liefert nur diese), nach Name sortiert. */
export async function listMyTemplates(): Promise<OfferTemplate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('offer_templates').select('*').order('name');
  if (error) throw new Error(`Vorlagen konnten nicht geladen werden: ${error.message}`);
  return data;
}

/** Eigene Vorlage. `null` heißt: gibt es nicht (mehr) oder gehört einem anderen Standort. */
export async function getMyTemplate(id: string): Promise<OfferTemplate | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('offer_templates')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(`Vorlage konnte nicht geladen werden: ${error.message}`);
  return data;
}
