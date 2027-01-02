/**
 * Edge Function „support-chat“: Der KI-Assistent beantwortet eine Frage eines Gastes.
 *
 * Aufruf (App, angemeldeter Gast, nach der Zustimmung mit accept_support_ai):
 *   const { data, error } = await supabase.functions.invoke('support-chat', {
 *     body: { message_id, text, locale },   // message_id = randomUUID() vom Gerät
 *     region: FunctionRegion.EuCentral1,    // damit auch die Function in der EU läuft
 *   });
 *   // data = { answer_id }. Danach das Gespräch neu laden, die Antwort steht in support_messages.
 *   // answer_id = null: Inzwischen übernimmt das Team, oder das Gespräch ist gelöscht.
 *
 * Bricht der Aufruf ab, einfach mit derselben message_id wiederholen: Eine beantwortete Frage kommt sofort
 * zurück, eine unbeantwortete wird noch einmal gestellt, und die Nachricht steht nie doppelt da.
 *
 * Ablauf: begin_support_turn (als Gast: Zustimmung, Grenzen, speichert die Frage) → Mistral →
 * Antwort prüfen → finish_support_call (speichert Antwort und Verbrauch).
 *
 * Fehler: { error: { code, message } }. 400 UNGUELTIGE_EINGABE, 409 mit den Codes aus begin_support_turn
 *   (docs/BACKEND.md), 502 KI_KEINE_ANTWORT, 503 KI_NICHT_VERFUEGBAR (kein Zugang zu Mistral).
 * Deploy (nur nach Bestätigung): pnpm supabase functions deploy support-chat --use-api
 */
import { withSupabase } from 'npm:@supabase/server@1.9.2';
import { parseAnswer } from '../_shared/support/answer.ts';
import { fail, isUuid, rpcFail } from '../_shared/support/http.ts';
import { askModel, modelConfig } from '../_shared/support/model.ts';
import {
  chatRequest,
  type SupportContext,
  type SupportMessage,
} from '../_shared/support/prompt.ts';

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

interface Body {
  message_id?: unknown;
  text?: unknown;
  locale?: unknown;
}

/** Rückgabe von begin_support_turn. Ist answer_id gesetzt, gibt es die Antwort schon. */
interface Turn {
  answer_id: string | null;
  call_id: number;
  conversation_id: string;
  history: SupportMessage[];
  context: SupportContext;
  booking_ids: Record<string, string>;
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return fail(405, 'UNGUELTIGE_EINGABE', 'Bitte per POST aufrufen.');
    }
    const body = (await req.json().catch(() => ({}))) as Body;
    if (!isUuid(body.message_id) || typeof body.text !== 'string') {
      return fail(400, 'UNGUELTIGE_EINGABE', 'Bitte Nachricht und Kennung angeben.');
    }
    const locale = body.locale === 'en' ? 'en' : 'de';

    // Vor dem Speichern: Ohne Zugang soll die Frage nicht bei der KI liegen, sondern gleich ans Team können
    const config = modelConfig((name) => Deno.env.get(name));
    if (!config) {
      return fail(503, 'KI_NICHT_VERFUEGBAR', 'Der KI-Assistent ist gerade nicht verfügbar.');
    }

    // 1. Als Gast: Die Funktion prüft Zustimmung, Grenzen und Länge und speichert die Frage
    const { data: turn, error } = await ctx.supabase
      .rpc('begin_support_turn', {
        p_message_id: body.message_id,
        p_body: body.text,
        p_locale: locale,
      })
      .single<Turn>();
    if (error || !turn) return rpcFail(error);
    if (turn.answer_id) return Response.json({ answer_id: turn.answer_id });

    const answerQuestion = async (): Promise<Response> => {
      // 2. Einmal fragen, 3. prüfen
      const result = await askModel(config, chatRequest({ ...turn, locale }));
      const answer = result.ok ? parseAnswer(result.text, turn.booking_ids) : null;
      const problem = result.ok ? 'form' : result.error;

      // 4. Antwort und Verbrauch speichern, auch wenn es keine Antwort gab
      const { data: answerId, error: finishError } = await ctx.supabaseAdmin.rpc(
        'finish_support_call',
        {
          p_call_id: turn.call_id,
          p_usage: result.usage,
          ...(answer
            ? {
                p_outcome: 'beantwortet',
                p_body: answer.body,
                p_buttons: answer.buttons,
                p_needs_human: answer.needsHuman,
                p_topic: answer.topic,
              }
            : { p_outcome: 'fehler', p_error: problem }),
        },
      );
      if (finishError) return rpcFail(finishError);
      if (answer) return Response.json({ answer_id: answerId ?? null });
      console.error('support-chat: keine Antwort,', problem);
      return fail(502, 'KI_KEINE_ANTWORT', 'Der KI-Assistent konnte gerade nicht antworten.');
    };

    // Wer den Chat währenddessen schließt, findet die Antwort trotzdem beim nächsten Öffnen
    const answering = answerQuestion();
    EdgeRuntime.waitUntil(answering);
    return await answering;
  }),
};
