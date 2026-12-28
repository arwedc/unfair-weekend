/**
 * Edge Function „support-draft“: Zusammenfassung und Entwurf für das Postfach im Admin-Bereich.
 *
 * Aufruf (Website, Admin mit zweitem Faktor), nur auf Klick:
 *   const { data, error } = await supabase.functions.invoke('support-draft', {
 *     body: { conversation_id },
 *     region: FunctionRegion.EuCentral1,   // damit auch die Function in der EU läuft
 *   });
 *   // data = { summary, draft }. Gespeichert wird beides nicht, abgeschickt wird mit reply_support.
 *   // Was ein Mensch noch klären muss, steht im Entwurf in [eckigen Klammern].
 *
 * Ob jemand Admin ist und ob der Gast der KI zugestimmt hat, prüft begin_support_draft.
 *
 * Fehler: { error: { code, message } }. 400 UNGUELTIGE_EINGABE, 409 mit den Codes aus begin_support_draft
 *   (docs/BACKEND.md), 502 KI_KEINE_ANTWORT, 503 KI_NICHT_VERFUEGBAR (kein Zugang zu AWS).
 * Deploy (nur nach Bestätigung): pnpm supabase functions deploy support-draft --use-api
 */
import { withSupabase } from 'npm:@supabase/server@1.9.2';
import { parseDraft } from '../_shared/support/answer.ts';
import { connectClaude } from '../_shared/support/bedrock.ts';
import { fail, isUuid, rpcFail } from '../_shared/support/http.ts';
import {
  draftRequest,
  type SupportContext,
  type SupportLocale,
  type SupportMessage,
} from '../_shared/support/prompt.ts';

/** Rückgabe von begin_support_draft */
interface DraftCall {
  call_id: number;
  locale: SupportLocale;
  history: SupportMessage[];
  context: SupportContext;
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return fail(405, 'UNGUELTIGE_EINGABE', 'Bitte per POST aufrufen.');
    }
    const { conversation_id } = (await req.json().catch(() => ({}))) as {
      conversation_id?: unknown;
    };
    if (!isUuid(conversation_id)) {
      return fail(400, 'UNGUELTIGE_EINGABE', 'Bitte ein Gespräch angeben.');
    }
    const ask = connectClaude();
    if (!ask) {
      return fail(503, 'KI_NICHT_VERFUEGBAR', 'Der KI-Assistent ist gerade nicht verfügbar.');
    }

    const { data: call, error } = await ctx.supabase
      .rpc('begin_support_draft', { p_conversation_id: conversation_id })
      .single<DraftCall>();
    if (error || !call) return rpcFail(error);

    const result = await ask(draftRequest(call));
    const draft = result.ok ? parseDraft(result.text) : null;
    const problem = result.ok ? { outcome: 'fehler', error: 'form' } : result;

    // Der Entwurf geht nur an den Admin zurück, gespeichert wird der Verbrauch
    const { error: finishError } = await ctx.supabaseAdmin.rpc('finish_support_call', {
      p_call_id: call.call_id,
      p_usage: result.usage,
      ...(draft
        ? { p_outcome: 'beantwortet' }
        : { p_outcome: problem.outcome, p_error: problem.error }),
    });
    if (finishError) console.error('support-draft: Verbrauch nicht gespeichert', finishError.code);
    if (draft) return Response.json(draft);
    console.error('support-draft: kein Entwurf,', problem.error);
    return fail(502, 'KI_KEINE_ANTWORT', 'Der KI-Assistent konnte gerade nicht antworten.');
  }),
};
