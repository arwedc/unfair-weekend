import 'server-only';
import { cacheLife } from 'next/cache';
import type { Database } from '@repo/shared';
import { anonymousClient } from '@/lib/supabase/anonymous';
import { isUuid } from '@/lib/uuid';

type Row = Database['public']['Functions']['get_offer']['Returns'][number];

/** Angebot, wie es alle sehen dürfen. Die erzeugten Typen kennen bei Funktionen kein `null`. */
export type PublicOffer = Omit<Row, 'cover_image_path'> & { cover_image_path: string | null };

const TIMEOUT_MS = 4000;

/**
 * Ein Angebot ohne Anmeldung, höchstens eine Minute alt. `offer: null`, wenn es das nicht (mehr)
 * gibt oder es abgesagt ist. Ganz `null` bei einer Störung.
 */
export async function getPublicOffer(id: string): Promise<{ offer: PublicOffer | null } | null> {
  return isUuid(id) ? loadOffer(id.toLowerCase()) : { offer: null };
}

async function loadOffer(id: string): Promise<{ offer: PublicOffer | null } | null> {
  'use cache';
  try {
    const { data, error } = await anonymousClient()
      .rpc('get_offer', { p_offer_id: id })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle();
    if (error) throw error;
    cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
    return { offer: data };
  } catch (error) {
    console.error('Angebot nicht erreichbar.', error);
    // Kurz merken, damit nicht jeder Aufruf der Seite wieder wartet.
    cacheLife({ stale: 30, revalidate: 5, expire: 300 });
    return null;
  }
}
