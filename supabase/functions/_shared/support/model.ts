/**
 * Eine Anfrage an die KI: Mistral Small 4 über die europäische Adresse von Mistral.
 *
 * Ohne SDK und ohne Deno. Edge Functions und Auswertung (tooling/db/src/support-eval.ts) fragen beide hier,
 * so prüft die Auswertung genau das, was später läuft. Ein anderes Modell oder ein anderer Anbieter ändert nur
 * diese Datei. Einrichtung und Bedeutung der Fehlercodes: docs/SUPPORT.md.
 *
 * Secret: MISTRAL_API_KEY. Optional zum Vergleichen: MISTRAL_MODEL.
 */

/**
 * Rechnet nur in der EU und in EFTA-Ländern. Bei api.mistral.ai legt sich Mistral auf keinen Ort fest. Gäste
 * haben der Verarbeitung in Europa zugestimmt, deshalb steht die Adresse hier fest und nicht in den Secrets.
 */
const ENDPOINT = 'https://api.eu.mistral.ai/v1/chat/completions';
/** Feste Fassung. Hinter „mistral-small-latest“ könnte eines Tages ein ungeprüftes Modell stehen. */
const DEFAULT_MODEL = 'mistral-small-2603';

/** Zeit für alles zusammen, auch für neue Versuche. Länger soll niemand auf eine Antwort warten. */
const TIMEOUT_MS = 40_000;
/** Pausen vor dem zweiten und dritten Versuch */
const PAUSES_MS = [1_000, 3_000];

export interface ModelConfig {
  apiKey: string;
  model: string;
}

/** Zugang aus den Secrets. null = nicht eingerichtet, dann gilt die KI als nicht verfügbar. */
export function modelConfig(env: (name: string) => string | undefined): ModelConfig | null {
  const apiKey = env('MISTRAL_API_KEY')?.trim();
  if (!apiKey) {
    console.error('KI-Assistent: MISTRAL_API_KEY fehlt.');
    return null;
  }
  return { apiKey, model: env('MISTRAL_MODEL')?.trim() || DEFAULT_MODEL };
}

export interface ModelRequest {
  /** Fester Teil, vorne das Wissen. Bleibt der Anfang gleich, kann Mistral ihn zwischenspeichern. */
  system: string[];
  /** Was sich mit jeder Frage ändert */
  prompt: string;
  maxTokens: number;
}

/** Verbrauch in der Form, die finish_support_call erwartet. */
export interface ModelUsage {
  model: string;
  /** Ohne die zwischengespeicherten */
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

export type ModelResult =
  | { ok: true; text: string; usage: ModelUsage }
  /** `error` ist ein kurzer Code ohne Inhalte, er steht später im Admin-Bereich (docs/SUPPORT.md). */
  | { ok: false; error: string; usage: ModelUsage };

/** Was wir aus der Antwort lesen (https://docs.mistral.ai/api/endpoint/chat). */
interface Completion {
  choices?: {
    finish_reason?: string;
    message?: { content?: string | { type: string; text?: string }[] | null };
  }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    prompt_tokens_details?: { cached_tokens?: number } | null;
  };
}

interface Options {
  send?: typeof fetch;
  timeoutMs?: number;
  pausesMs?: number[];
}

/** Fragt einmal. Kurze Aussetzer werden wiederholt, solange die Zeit reicht. */
export async function askModel(
  config: ModelConfig,
  request: ModelRequest,
  { send = fetch, timeoutMs = TIMEOUT_MS, pausesMs = PAUSES_MS }: Options = {},
): Promise<ModelResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  for (let tries = 0; ; tries++) {
    const { result, retry } = await attempt(config, request, send, signal);
    const pause = pausesMs[tries];
    if (!retry || pause === undefined) return result;
    await new Promise((resolve) => setTimeout(resolve, pause));
  }
}

async function attempt(
  { apiKey, model }: ModelConfig,
  { system, prompt, maxTokens }: ModelRequest,
  send: typeof fetch,
  signal: AbortSignal,
): Promise<{ result: ModelResult; retry: boolean }> {
  const usage: ModelUsage = {
    model,
    input_tokens: 0,
    output_tokens: 0,
    cache_read_tokens: 0,
    cache_write_tokens: 0,
  };
  const failed = (error: string, retry = false) => ({
    result: { ok: false as const, error, usage },
    retry,
  });

  try {
    const response = await send(ENDPOINT, {
      method: 'POST',
      headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: system.join('\n\n') },
          { role: 'user', content: prompt },
        ],
        max_tokens: maxTokens,
        // Auskünfte sollen stimmen, nicht abwechslungsreich sein
        temperature: 0.2,
        reasoning_effort: 'none',
        // Für alle derselbe Schlüssel, denn gleich ist nur der feste Teil
        prompt_cache_key: 'support',
      }),
      // Eine Weiterleitung könnte aus Europa hinausführen
      redirect: 'error',
      signal,
    });
    if (!response.ok) {
      return failed(await errorCode(response), response.status === 429 || response.status >= 500);
    }

    const { choices, usage: used } = (await response.json()) as Completion;
    usage.cache_read_tokens = used?.prompt_tokens_details?.cached_tokens ?? 0;
    usage.input_tokens = (used?.prompt_tokens ?? 0) - usage.cache_read_tokens;
    usage.output_tokens = used?.completion_tokens ?? 0;

    const { finish_reason: reason, message } = choices?.[0] ?? {};
    if (reason === 'length' || reason === 'model_length') return failed('abgeschnitten');
    if (reason !== 'stop') return failed(`stopp_${reason}`);
    const content = message?.content ?? '';
    const text =
      typeof content === 'string'
        ? content
        : content.map((part) => (part.type === 'text' ? (part.text ?? '') : '')).join('');
    return { result: { ok: true, text, usage }, retry: false };
  } catch {
    return signal.aborted ? failed('zeitlimit') : failed('netz', true);
  }
}

/** Code statt Meldung: Die Texte von Mistral können Inhalte enthalten und bleiben draußen. */
async function errorCode(response: Response): Promise<string> {
  const { status } = response;
  if (status === 401 || status === 403) return 'zugang';
  if (status === 402) return 'guthaben';
  if (status === 429 || status === 503) return 'ueberlastet';
  const body = (await response.json().catch(() => null)) as { code?: unknown } | null;
  const detail = String(body?.code ?? '');
  return /^\d{4}$/.test(detail) ? `http_${status}_${detail}` : `http_${status}`;
}
