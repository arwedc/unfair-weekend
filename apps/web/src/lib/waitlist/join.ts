import type { FunctionsHttpError, SupabaseClient } from '@supabase/supabase-js';
import type { Database, PostgrestLikeError, WaitlistCity } from '@repo/shared';
import type { Locale } from '@repo/shared/i18n';
import { TURNSTILE_SITE_KEY } from '@/lib/captcha';

export interface PlaceRequest {
  email: string;
  city: WaitlistCity;
  figure: string;
  locale: Locale;
  invitedBy: number | null;
  /** Ergebnis der Sicherheitsprüfung (`<Captcha>`), leer ohne Bot-Schutz. */
  captcha: string;
}

type Joined = Database['public']['Functions']['join_waitlist']['Returns'][number];

type JoinAnswer = { data: Joined; error: null } | { data: null; error: PostgrestLikeError };

/** Fehler der Function in der Form, die `parseRpcError` kennt. */
async function readFunctionError(error: Error): Promise<PostgrestLikeError> {
  const response = (error as FunctionsHttpError).context as Response | undefined;
  try {
    const body = (await response?.json()) as { error?: { code?: string; message?: string } };
    if (body?.error?.code) return { message: body.error.code, details: body.error.message };
  } catch {
    // Keine Antwort von unserer Function, z. B. kein Netz oder sie fehlt.
  }
  return { message: error.message };
}

function answer(data: Joined | null, error: PostgrestLikeError | null): JoinAnswer {
  if (data && !error) return { data, error: null };
  return { data: null, error: error ?? { message: 'Leere Antwort' } };
}

/**
 * Stellt jemanden an. Mit Bot-Schutz (`docs/BOT-SCHUTZ.md`) geht das über die Function
 * `join-waitlist`, die das Ergebnis der Prüfung bei Cloudflare nachschlägt. Sonst direkt.
 */
export async function requestPlace(
  supabase: SupabaseClient<Database>,
  { email, city, figure, locale, invitedBy, captcha }: PlaceRequest,
): Promise<JoinAnswer> {
  if (TURNSTILE_SITE_KEY) {
    const { data, error } = await supabase.functions.invoke<Joined>('join-waitlist', {
      body: { captcha, email, city, figure, locale, invited_by: invitedBy },
    });
    return answer(data, error ? await readFunctionError(error as Error) : null);
  }
  const { data, error } = await supabase
    .rpc('join_waitlist', {
      p_email: email,
      p_city: city,
      p_figure: figure,
      p_locale: locale,
      ...(invitedBy === null ? {} : { p_invited_by: invitedBy }),
    })
    .single();
  return answer(data, error);
}
