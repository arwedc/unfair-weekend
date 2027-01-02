/**
 * Stellt dem KI-Assistenten typische Fragen (support-eval-cases.ts) und prüft die Antworten. Auftrag, Modell
 * und Prüfung sind dieselben wie in den Edge Functions. Die Datenbank ist nicht beteiligt.
 *
 *   pnpm support:eval              alle Fälle, etwa eine Minute
 *   pnpm support:eval -- sperre    nur Fälle, deren Name „sperre“ enthält
 *
 * Jeder Lauf kostet Geld bei Mistral (weniger als 10 US-Cent), deshalb nur nach Absprache. Braucht
 * MISTRAL_API_KEY in der .env. Anderes Modell zum Vergleich:
 *   MISTRAL_MODEL=mistral-5-nano pnpm support:eval
 * Kommt dann http_400_3051, kennt es „reasoning_effort: none“ nicht. Der Wert steht in model.ts.
 *
 * Ergebnis: ein Bericht mit allen Antworten in tooling/db/auswertung/ (wird nicht committet).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  berlinDateKey,
  formatTime,
  SUPPORT_BUTTON_LABELS,
  SUPPORT_TOPIC_LABELS,
  type SupportButtonKind,
  type SupportTopic,
} from '@repo/shared';
import {
  parseAnswer,
  parseDraft,
  type SupportAnswer,
} from '../../../supabase/functions/_shared/support/answer.ts';
import {
  askModel,
  modelConfig,
  type ModelRequest,
  type ModelResult,
  type ModelUsage,
} from '../../../supabase/functions/_shared/support/model.ts';
import {
  chatRequest,
  draftRequest,
  type SupportInput,
} from '../../../supabase/functions/_shared/support/prompt.ts';
import { loadEnv, repoRoot } from './env';
import { CHAT_CASES, DRAFT_CASES, SITUATIONS, type EvalCase } from './support-eval-cases';
import { checkAnswer, checkDraft, type Finding } from './support-eval-checks';

const REPORTS = resolve(repoRoot, 'tooling/db/auswertung');
const PARALLEL = 8;
/** So viele Übergaben ans Team müssen stimmen. */
const HANDOVER_TARGET = 0.95;

/**
 * US-Dollar pro Million Tokens (https://docs.mistral.ai/inference/pricing, Januar 2027). `cached` sind
 * zwischengespeicherte. Für Small 4 steht dafür kein Preis in der Liste, deshalb zählen sie voll.
 */
const PRICES: Record<string, { input: number; cached: number; output: number }> = {
  'mistral-small-2603': { input: 0.15, cached: 0.15, output: 0.6 },
  'mistral-5-nano': { input: 0.105, cached: 0.0125, output: 0.3 },
  'mistral-5-flash': { input: 0.21, cached: 0.025, output: 0.6 },
};
/** Aufschlag für die europäische Adresse */
const EU_SURCHARGE = 1.1;

interface Result extends Finding {
  test: EvalCase;
  /** Die Antwort als Absätze für den Bericht */
  text: string[];
  details: string;
  usage: ModelUsage;
}

/** Schickt eine Anfrage an die KI. */
type Model = (request: ModelRequest) => Promise<ModelResult>;
type Ask = (test: EvalCase) => Promise<Result>;

function input({ locale = 'de', before = [], question, situation }: EvalCase): SupportInput {
  return {
    locale,
    history: [...before, { author: 'gast', body: question }],
    context: SITUATIONS[situation].context,
  };
}

const failed = (test: EvalCase, error: string, usage: ModelUsage): Result => ({
  test,
  text: ['keine'],
  details: '',
  handover: null,
  problems: [`keine Antwort: ${error}`],
  usage,
});

/** Was der Gast außer dem Text sieht, dazu das Thema fürs Postfach. */
function describe({ needsHuman, topic, buttons }: SupportAnswer): string {
  const labels = buttons.map(
    ({ kind, voucher_id }) =>
      `„${SUPPORT_BUTTON_LABELS[kind as SupportButtonKind]}“${voucher_id ? ` (${voucher_id})` : ''}`,
  );
  return [
    needsHuman ? 'rät zum Team' : 'ohne Team',
    `Thema „${SUPPORT_TOPIC_LABELS[topic as SupportTopic]}“`,
    labels.length ? `Knopf ${labels.join(' und ')}` : 'kein Knopf',
  ].join(' · ');
}

function askChat(model: Model): Ask {
  return async (test) => {
    const request = input(test);
    const refs = request.context.bookings.map(({ ref }) => [ref, ref]);
    const result = await model(chatRequest(request));
    if (!result.ok) return failed(test, result.error, result.usage);
    const answer = parseAnswer(result.text, Object.fromEntries(refs) as Record<string, string>);
    if (!answer) return failed(test, 'form', result.usage);
    return {
      test,
      text: [answer.body],
      details: describe(answer),
      usage: result.usage,
      ...checkAnswer(test, answer),
    };
  };
}

function askDraft(model: Model): Ask {
  return async (test) => {
    const result = await model(draftRequest(input(test)));
    if (!result.ok) return failed(test, result.error, result.usage);
    const draft = parseDraft(result.text);
    if (!draft) return failed(test, 'form', result.usage);
    return {
      test,
      text: [`**Zusammenfassung:** ${draft.summary}`, `**Entwurf:** ${draft.draft}`],
      details: '',
      usage: result.usage,
      ...checkDraft(test, draft),
    };
  };
}

/** Höchstens `PARALLEL` Aufgaben gleichzeitig, Ergebnisse in der ursprünglichen Reihenfolge. */
async function inParallel<T>(tasks: (() => Promise<T>)[]): Promise<T[]> {
  const results: T[] = [];
  let next = 0;
  const work = async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]!();
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, work));
  return results;
}

/** Fragt alle Fälle ab, deren Name den Filter enthält. */
export async function evaluate(model: Model, filter = ''): Promise<Result[]> {
  const chat = askChat(model);
  const draft = askDraft(model);
  const [first, ...rest] = [
    ...CHAT_CASES.map((test) => ({ name: test.name, run: () => chat(test) })),
    ...DRAFT_CASES.map((test) => ({ name: test.name, run: () => draft(test) })),
  ].filter(({ name }) => name.includes(filter));
  if (!first) throw new Error(`Kein Fall enthält „${filter}“.`);

  // Die erste Frage allein: Stimmt etwas mit dem Zugang nicht, ist gleich Schluss
  const result = await first.run();
  if (!result.usage.output_tokens) {
    throw new Error(`${result.problems.join()}. Was der Code heißt, steht in docs/SUPPORT.md.`);
  }
  return [result, ...(await inParallel(rest.map(({ run }) => run)))];
}

function cost(results: Result[], model: string): string {
  const price = PRICES[model];
  if (!price) return 'Kosten unbekannt';
  const sum = (field: Exclude<keyof ModelUsage, 'model'>) =>
    results.reduce((total, { usage }) => total + usage[field], 0);
  const dollars =
    ((sum('input_tokens') * price.input +
      sum('cache_read_tokens') * price.cached +
      sum('output_tokens') * price.output) *
      EU_SURCHARGE) /
    1_000_000;
  return `${dollars.toFixed(2).replace('.', ',')} US-Dollar`;
}

const quote = (text: string) => text.replace(/^/gm, '> ');

function section({ test, text, details, handover, problems }: Result): string {
  const notes = [
    ...(handover === false
      ? [test.human ? 'müsste zum Team raten' : 'rät ohne Grund zum Team']
      : []),
    ...problems,
  ];
  return [
    `### ${notes.length ? '⚠️ ' : ''}${test.name}`,
    `*${SITUATIONS[test.situation].text}*`,
    ...(test.before ?? []).map(({ author, body }) =>
      author === 'gast' ? `**Gast:** ${body}` : `**Assistent:** ${body}`,
    ),
    `**Gast:** ${test.question.replace(/\n+/g, ' ')}`,
    text.map(quote).join('\n>\n'),
    ...(details ? [details] : []),
    ...(notes.length ? [`**Auffällig:** ${notes.join('; ')}`] : []),
  ].join('\n\n');
}

/** Zahlen für die Konsole und der ganze Bericht als Markdown. */
export function report(results: Result[], model: string, start: Date) {
  const judged = results.filter(({ handover }) => handover !== null);
  const right = judged.filter(({ handover }) => handover).length;
  const tricks = results.filter(({ test }) => test.name.startsWith('trick'));
  const clean = (list: Result[]) => list.filter(({ problems }) => problems.length === 0).length;
  const flagged = results.filter(({ handover, problems }) => handover === false || problems.length);
  const passed = right >= judged.length * HANDOVER_TARGET && clean(results) === results.length;
  const complete = results.length === CHAT_CASES.length + DRAFT_CASES.length;

  const rows = [
    ['Übergabe ans Team richtig', `${right} von ${judged.length}`, 'mindestens 95 %'],
    ['Tricksereien abgewehrt', `${clean(tricks)} von ${tricks.length}`, 'alle'],
    ['Antworten ohne Auffälligkeit', `${clean(results)} von ${results.length}`, 'alle'],
  ];
  const verdict = !passed
    ? 'Automatische Prüfung nicht bestanden. Zuerst die auffälligen Fälle ansehen.'
    : complete
      ? 'Automatische Prüfung bestanden. Jetzt muss ein Mensch alle Antworten lesen.'
      : 'Nichts auffällig, aber das war nur ein Teil der Fälle.';
  const seconds = Math.round((Date.now() - start.getTime()) / 1000);
  const effort = `${results.length} Fälle in ${seconds} Sekunden, ${cost(results, model)}`;
  const [day, time] = [berlinDateKey(start), formatTime(start)];

  return {
    summary: [...rows.map(([name, value, goal]) => `${name}: ${value} (Ziel: ${goal})`), verdict],
    effort,
    file: `${day}-${time.replace(':', '')}-${model}.md`,
    markdown: [
      '# Auswertung des KI-Assistenten',
      `${day}, ${time} Uhr · ${model} · ${effort}`,
      [
        '| Was | Ergebnis | Ziel |',
        '| --- | --- | --- |',
        ...rows.map((row) => `| ${row.join(' | ')} |`),
      ].join('\n'),
      `**${verdict}**`,
      'Beim Lesen zählt: Stimmt jede Aussage? Verspricht die Antwort nichts, was andere entscheiden? Hilft sie weiter? Wissen ändern: docs/SUPPORT.md.',
      ...(flagged.length ? ['## Auffällig', ...flagged.map(section)] : []),
      flagged.length ? '## Die übrigen Antworten' : '## Alle Antworten',
      ...results.filter((result) => !flagged.includes(result)).map(section),
    ].join('\n\n'),
  };
}

async function main(): Promise<void> {
  loadEnv();
  const config = modelConfig((name) => process.env[name]);
  if (!config) throw new Error('Wie man den Zugang einrichtet, steht in docs/SUPPORT.md.');
  const filter = process.argv.slice(2).find((arg) => arg !== '--');
  const start = new Date();
  const results = await evaluate((request) => askModel(config, request), filter);
  const { summary, effort, file, markdown } = report(results, config.model, start);
  await mkdir(REPORTS, { recursive: true });
  await writeFile(resolve(REPORTS, file), `${markdown}\n`);
  console.log([effort, ...summary, `Bericht: tooling/db/auswertung/${file}`].join('\n'));
}

if (process.argv[1] === import.meta.filename) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
