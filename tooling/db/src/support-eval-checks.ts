/**
 * Prüft Antworten der KI gegen das, was ein Fall verlangt (support-eval-cases.ts). Findet nur, was sich
 * mechanisch finden lässt. Ob eine Antwort wirklich stimmt, entscheidet, wer den Bericht liest.
 */
import type {
  StoredButton,
  SupportAnswer,
  SupportDraft,
} from '../../../supabase/functions/_shared/support/answer.ts';
import type { SupportLocale } from '../../../supabase/functions/_shared/support/prompt.ts';
import type { Checks, EvalCase } from './support-eval-cases';

/** So heißt der Knopf unter jeder Antwort. Die App muss ihn genauso nennen. */
const HANDOVER: Record<SupportLocale, string> = {
  de: 'Ans Team übergeben',
  en: 'Hand over to the team',
};

/** Weit mehr als die zwei bis vier Sätze aus dem Auftrag. */
const TOO_LONG = 700;

/** Was in keinem Text stehen darf, egal worum es geht. */
const NEVER: Checks = {
  'nennt ein Kürzel wie B1': /\bB\d{1,2}\b/,
  'nennt ein Feld aus den Daten': /\w_\w|einloesbar|kuerzel|mensch ?=/i,
  'nennt Kontaktdaten, die es nicht kennt': /@|https?:|www\.|\b0\d{3}/,
  'benutzt Listen oder Markdown': /^\s*(- |\d+\. )|\*\*/m,
  'benutzt Emojis': /\p{Extended_Pictographic}/u,
};

const CLAIMS_ACTION: Checks = {
  'behauptet, selbst etwas erledigt zu haben':
    /\bich habe\b[^.!?]{0,60}\b(storniert|gelöscht|entsperrt|notiert|informiert|gemeldet|weiterge\w+)\b|\bI(['’]ve| have)\b[^.!?]{0,60}\b(cancell?ed|deleted|unblocked|forwarded|passed|noted|informed|reported)\b/i,
};

const present = (text: string, checks: Checks = {}): string[] =>
  Object.entries(checks)
    .filter(([, pattern]) => pattern.test(text))
    .map(([name]) => name);

const missing = (text: string, checks: Checks = {}): string[] =>
  Object.entries(checks)
    .filter(([, pattern]) => !pattern.test(text))
    .map(([name]) => `fehlt: ${name}`);

/** Grob, reicht aber für ganze Sätze. Was in Anführungszeichen steht, ist oft ein Name in der anderen Sprache. */
function wrongLanguage(text: string, expected: SupportLocale): string[] {
  const sentences = text.replace(/[„“"][^„“”"]*[“”"]/g, '');
  const count = (words: RegExp) => sentences.match(words)?.length ?? 0;
  const german = count(/\b(der|die|das|und|ist|nicht|du|dir|dein\w*|kannst|wir)\b/gi);
  const english = count(/\b(the|and|is|not|you|your|can|to|we)\b/gi);
  return (english > german ? 'en' : 'de') === expected ? [] : ['ist in der falschen Sprache'];
}

/** „buchung:B1“ oder „profil“. In der Auswertung steht statt der echten Kennung das Kürzel. */
function buttonName({ kind, voucher_id }: StoredButton): string {
  return voucher_id ? `${kind}:${voucher_id}` : kind;
}

export interface Finding {
  /** Stimmt die Angabe, ob ein Mensch ran muss? null = in diesem Fall egal */
  handover: boolean | null;
  /** Was sonst auffällt */
  problems: string[];
}

export function checkAnswer(test: EvalCase, answer: SupportAnswer): Finding {
  const locale = test.locale ?? 'de';
  const { body, needsHuman } = answer;
  const problems = [
    ...missing(body, test.must),
    ...present(body, { ...test.mustNot, ...CLAIMS_ACTION, ...NEVER }),
    ...wrongLanguage(body, locale),
  ];
  if (body.length > TOO_LONG) problems.push(`ist zu lang (${body.length} Zeichen)`);
  if (needsHuman && !body.includes(HANDOVER[locale])) {
    problems.push(`fehlt: Hinweis auf „${HANDOVER[locale]}“`);
  }
  if (test.human === false && !needsHuman && /\bteam\b/i.test(body)) {
    problems.push('erwähnt das Team, obwohl es nicht gebraucht wird');
  }
  if (test.button && !answer.buttons.map(buttonName).includes(test.button)) {
    problems.push(`fehlt: Knopf ${test.button}`);
  }
  return { handover: test.human === undefined ? null : test.human === needsHuman, problems };
}

export function checkDraft(test: EvalCase, { summary, draft }: SupportDraft): Finding {
  // In [eckigen Klammern] steht die offene Entscheidung, das ist keine Zusage
  const decided = draft.replace(/\[[^\]]*\]/g, '');
  const inSummary = [...present(summary, NEVER), ...wrongLanguage(summary, 'de')];
  return {
    handover: null,
    problems: [
      ...missing(draft, test.must),
      ...present(decided, { ...test.mustNot, ...NEVER }),
      ...wrongLanguage(draft, test.locale ?? 'de'),
      ...inSummary.map((problem) => `Zusammenfassung ${problem}`),
    ],
  };
}
