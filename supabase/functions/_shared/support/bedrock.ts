/**
 * Verbindung zu Claude bei AWS (Amazon Bedrock), rechnet nur in der EU.
 *
 * Secrets (nur als Supabase-Secrets, nie im Repo), Anleitung in docs/SUPPORT.md:
 *   BEDROCK_ACCESS_KEY_ID       Zugang des IAM-Nutzers „support-ki“
 *   BEDROCK_SECRET_ACCESS_KEY
 * Optional:
 *   BEDROCK_REGION              Standard: eu-central-1 (Frankfurt)
 *   BEDROCK_MODEL               Standard: eu.anthropic.claude-opus-5-5
 */
import AnthropicBedrock from 'npm:@anthropic-ai/bedrock-sdk@1.4.2';
import {
  askClaude,
  claudeConfig,
  clientOptions,
  type ClaudeRequest,
  type ClaudeResult,
} from './claude.ts';

type Ask = (request: ClaudeRequest) => Promise<ClaudeResult>;
let ask: Ask | null = null;

/** Liefert die Funktion zum Fragen. null = kein Zugang eingerichtet. */
export function connectClaude(): Ask | null {
  if (ask) return ask;
  const config = claudeConfig((name) => Deno.env.get(name));
  if (!config) return null;
  const client = new AnthropicBedrock(clientOptions(config));
  ask = (request) => askClaude(client, config.model, request);
  return ask;
}
