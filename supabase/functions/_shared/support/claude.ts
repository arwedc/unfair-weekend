/**
 * Eine Anfrage an Claude: Einstellungen, Zeitlimit und was aus der Antwort oder dem Fehler wird.
 *
 * Reine Funktionen ohne Deno. Den Client geben bedrock.ts (Edge Functions) und tooling/db/src/support-eval.ts
 * (Auswertung) hinein. So prüft die Auswertung genau das, was später läuft.
 */

/** Bei AWS „Claude Opus 5.5“ über das EU-Profil. Einrichtung: docs/SUPPORT.md. */
const DEFAULT_MODEL = 'eu.anthropic.claude-opus-5-5';
const DEFAULT_REGION = 'eu-central-1';
/** Regionen von AWS, die in der EU liegen. London und Zürich heißen auch „eu-“, gehören aber nicht dazu. */
const EU_REGIONS = [
  'eu-central-1',
  'eu-north-1',
  'eu-south-1',
  'eu-south-2',
  'eu-west-1',
  'eu-west-3',
];

/** Zeit für alles zusammen, auch für neue Versuche. Länger soll niemand auf eine Antwort warten. */
const TIMEOUT_MS = 40_000;

export interface ClaudeConfig {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  model: string;
}

/**
 * Zugang aus den Secrets. null = nicht eingerichtet, dann gilt die KI als nicht verfügbar.
 * Gäste haben der Verarbeitung in der EU zugestimmt. Steht dort aus Versehen etwas anderes, antwortet die KI
 * lieber gar nicht, als dass Daten woanders landen.
 */
export function claudeConfig(env: (name: string) => string | undefined): ClaudeConfig | null {
  const accessKeyId = env('BEDROCK_ACCESS_KEY_ID')?.trim();
  const secretAccessKey = env('BEDROCK_SECRET_ACCESS_KEY')?.trim();
  const region = env('BEDROCK_REGION')?.trim() || DEFAULT_REGION;
  const model = env('BEDROCK_MODEL')?.trim() || DEFAULT_MODEL;
  if (!accessKeyId || !secretAccessKey) {
    console.error('KI-Assistent: BEDROCK_ACCESS_KEY_ID oder BEDROCK_SECRET_ACCESS_KEY fehlt.');
    return null;
  }
  if (!EU_REGIONS.includes(region) || !model.startsWith('eu.')) {
    console.error(`KI-Assistent: ${region} mit ${model} rechnet nicht sicher in der EU.`);
    return null;
  }
  return { accessKeyId, secretAccessKey, region, model };
}

/** Einstellungen für den Client des SDK, in den Edge Functions und in der Auswertung dieselben. */
export function clientOptions({ region, accessKeyId, secretAccessKey }: ClaudeConfig) {
  return {
    awsRegion: region,
    awsAccessKey: accessKeyId,
    awsSecretKey: secretAccessKey,
    // Nur mit diesen Schlüsseln, nie mit einem Token aus der Umgebung
    apiKey: null,
    // Im Protokoll der Function sollen keine Inhalte landen
    logLevel: 'off' as const,
  };
}

export interface ClaudeRequest {
  /** Fester Teil, vorne das Wissen. Jeder Abschnitt wird bei AWS fünf Minuten zwischengespeichert. */
  system: string[];
  /** Was sich mit jeder Frage ändert */
  prompt: string;
  /** Einschließlich Nachdenken */
  maxTokens: number;
}

/** Was wir vom SDK brauchen. */
export interface ClaudeClient {
  messages: {
    create(
      body: {
        model: string;
        max_tokens: number;
        output_config: { effort: 'low' };
        system: { type: 'text'; text: string; cache_control: { type: 'ephemeral' } }[];
        messages: { role: 'user'; content: string }[];
      },
      options: { signal: AbortSignal; maxRetries: number },
    ): Promise<{
      content: { type: string; text?: string }[];
      stop_reason: string | null;
      usage: {
        input_tokens: number;
        output_tokens: number;
        cache_read_input_tokens: number | null;
        cache_creation_input_tokens: number | null;
      };
    }>;
  };
}

/** Verbrauch in der Form, die finish_support_call erwartet. */
export interface ClaudeUsage {
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

export type ClaudeResult =
  | { ok: true; text: string; usage: ClaudeUsage }
  /** `error` ist ein kurzer Code ohne Inhalte, er steht später im Admin-Bereich (docs/SUPPORT.md). */
  | { ok: false; outcome: 'abgelehnt' | 'fehler'; error: string; usage: ClaudeUsage };

/** Macht aus einem Fehler des SDK einen Code. Seine Texte können Inhalte enthalten und bleiben draußen. */
function errorCode(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status !== 'number') return 'netz';
  if (status === 401 || status === 403) return 'zugang';
  if (status === 429 || status === 503 || status === 529) return 'ueberlastet';
  return `http_${status}`;
}

/** Fragt einmal. Kurze Aussetzer wiederholt das SDK selbst, solange die Zeit reicht. */
export async function askClaude(
  client: ClaudeClient,
  model: string,
  request: ClaudeRequest,
  timeoutMs = TIMEOUT_MS,
): Promise<ClaudeResult> {
  const usage: ClaudeUsage = {
    model,
    input_tokens: 0,
    output_tokens: 0,
    cache_read_tokens: 0,
    cache_write_tokens: 0,
  };
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Eigener Wecker: Das SDK bricht zwar ab, wartet aber vorher Pausen zwischen zwei Versuchen zu Ende.
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(null);
    }, timeoutMs);
  });

  try {
    const call = client.messages.create(
      {
        model,
        max_tokens: request.maxTokens,
        output_config: { effort: 'low' },
        system: request.system.map((text) => ({
          type: 'text',
          text,
          cache_control: { type: 'ephemeral' },
        })),
        messages: [{ role: 'user', content: request.prompt }],
      },
      { signal: controller.signal, maxRetries: 2 },
    );
    const message = await Promise.race([call, timeout]);
    if (!message) {
      call.catch(() => undefined);
      return { ok: false, outcome: 'fehler', error: 'zeitlimit', usage };
    }

    usage.input_tokens = message.usage.input_tokens;
    usage.output_tokens = message.usage.output_tokens;
    usage.cache_read_tokens = message.usage.cache_read_input_tokens ?? 0;
    usage.cache_write_tokens = message.usage.cache_creation_input_tokens ?? 0;

    switch (message.stop_reason) {
      case 'end_turn':
      case 'stop_sequence':
        break;
      case 'refusal':
        return { ok: false, outcome: 'abgelehnt', error: 'abgelehnt', usage };
      case 'max_tokens':
        return { ok: false, outcome: 'fehler', error: 'abgeschnitten', usage };
      default:
        return { ok: false, outcome: 'fehler', error: `stopp_${message.stop_reason}`, usage };
    }
    const text = message.content
      .map((part) => (part.type === 'text' ? (part.text ?? '') : ''))
      .join('');
    return { ok: true, text, usage };
  } catch (error) {
    return { ok: false, outcome: 'fehler', error: errorCode(error), usage };
  } finally {
    clearTimeout(timer);
  }
}
