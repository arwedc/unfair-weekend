/**
 * Liest, was die KI geschrieben hat, und lässt nur durch, was wir anzeigen wollen. Die Form gibt prompt.ts vor.
 *
 * Kein „Structured Output“: Bei Bedrock wird jedes Schema erst übersetzt, das kann über eine Minute dauern
 * und passiert nach 24 Stunden wieder. So lange wartet niemand in einem Chat.
 *
 * Reine Funktionen ohne Deno, damit die Tests sie laden können (tooling/db/src/support.test.ts).
 */
import { BUTTONS, TOPICS } from './knowledge.generated.ts';

/** So steht ein Knopf in support_messages.buttons, siehe SupportButton in @repo/shared. */
export interface StoredButton {
  kind: string;
  voucher_id?: string;
}

export interface SupportAnswer {
  body: string;
  buttons: StoredButton[];
  needsHuman: boolean;
  topic: string;
}

export interface SupportDraft {
  summary: string;
  draft: string;
}

const MAX_BUTTONS = 2;
/** Weit über dem, was der Assistent schreiben soll. Die Datenbank nimmt höchstens 4000 Zeichen. */
const MAX_LENGTH = 2500;

/** Vom ersten öffnenden bis zum letzten schließenden Zeichen, denn der Text selbst könnte so etwas enthalten. */
function block(text: string, tag: string): string | null {
  const start = text.indexOf(`<${tag}>`);
  const end = text.lastIndexOf(`</${tag}>`);
  return start < 0 || end < start ? null : text.slice(start + tag.length + 2, end).trim();
}

/** Kürzt am Ende eines Satzes, notfalls mitten im Text. */
function shorten(text: string): string {
  if (text.length <= MAX_LENGTH) return text;
  const cut = text.slice(0, MAX_LENGTH);
  const sentence = Math.max(...['. ', '! ', '? ', '\n'].map((mark) => cut.lastIndexOf(mark)));
  return cut.slice(0, sentence > 0 ? sentence + 1 : MAX_LENGTH).trim();
}

/** Reiner Text: keine Tags, kein Markdown, keine Links und keine E-Mail-Adressen, denn die wären erfunden. */
export function plainText(text: string): string {
  return shorten(
    text
      .replace(/<\/?[a-z][^<>\n]*>/gi, '')
      .replace(/\[([^\]\n]+)\]\([^)\n]*\)/g, '$1')
      .replace(/\b(?:https?:\/\/|www\.)[^\s<>()„“"]+/gi, '')
      .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '')
      .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
      .replace(/^[ \t]*[*•][ \t]+/gm, '- ')
      .replace(/(\*\*|__|`)/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+([.,;:!?])/g, '$1')
      .replace(/[ \t]+$/gm, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  );
}

function parseButtons(text: string, bookingIds: Record<string, string>): StoredButton[] {
  const buttons = new Map<string, StoredButton>();
  for (const entry of text.split(/[,\n]/)) {
    const [kind = '', ref = ''] = entry.trim().split(/\s*:\s*/);
    if (!(BUTTONS as readonly string[]).includes(kind)) continue;
    if (kind !== 'buchung') {
      buttons.set(kind, { kind });
    } else if (Object.prototype.hasOwnProperty.call(bookingIds, ref)) {
      buttons.set(entry.trim(), { kind, voucher_id: bookingIds[ref] });
    }
  }
  return [...buttons.values()].slice(0, MAX_BUTTONS);
}

/**
 * Antwort für den Gast. null = nicht zu gebrauchen, dann lieber noch einmal fragen als etwas Falsches zeigen.
 * Fehlt nur die Angabe, ob ein Mensch nötig ist, gilt ja: Ein Angebot zu viel schadet nicht.
 */
export function parseAnswer(
  text: string,
  bookingIds: Record<string, string>,
): SupportAnswer | null {
  const body = plainText(block(text, 'antwort') ?? '');
  if (!body) return null;
  const topic = block(text, 'thema') ?? '';
  return {
    body,
    buttons: parseButtons(block(text, 'knoepfe') ?? '', bookingIds),
    needsHuman: block(text, 'mensch')?.toLowerCase() !== 'nein',
    topic: (TOPICS as readonly string[]).includes(topic) ? topic : 'sonstiges',
  };
}

/** Zusammenfassung und Entwurf für das Team. null = nicht zu gebrauchen. */
export function parseDraft(text: string): SupportDraft | null {
  const summary = plainText(block(text, 'zusammenfassung') ?? '');
  const draft = plainText(block(text, 'entwurf') ?? '');
  return summary && draft ? { summary, draft } : null;
}
