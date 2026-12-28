/**
 * Schreibt das Wissen des KI-Assistenten aus @repo/shared/support in eine Datei für die Edge Functions.
 * Deno kann @repo/shared nicht laden, deshalb liegt dort eine Kopie als Text.
 *
 * Aufruf: pnpm support:knowledge. Ein Test meldet, wenn die Datei veraltet ist (support.test.ts).
 */
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { SUPPORT_BUTTON_LABELS, SUPPORT_TOPIC_LABELS } from '@repo/shared';
import { SUPPORT_ARTICLES, SUPPORT_FAQ, SUPPORT_TERMS } from '@repo/shared/support';
import { repoRoot } from './env';

export const KNOWLEDGE_FILE = resolve(
  repoRoot,
  'supabase/functions/_shared/support/knowledge.generated.ts',
);

function knowledge(): string {
  return [
    '# Häufige Fragen (so stehen sie in der App)',
    ...SUPPORT_FAQ.de.map(({ q, a }) => `## ${q}\n${a}`),
    '# Weiteres Wissen',
    ...SUPPORT_ARTICLES.map(({ title, text }) => `## ${title}\n${text}`),
    '# So heißt es in der App: Deutsch = Englisch',
    SUPPORT_TERMS.map(([de, en]) => `${de} = ${en}`).join('\n'),
  ].join('\n\n');
}

function literal(text: string): string {
  return `\`${text.replace(/[\\`]|\$\{/g, '\\$&')}\``;
}

/** Inhalt der Datei. Reine Funktion, damit der Test sie mit dem vergleichen kann, was im Repo liegt. */
export function renderKnowledgeFile(): string {
  const list = (names: string[]) =>
    `[\n${names.map((name) => `  '${name}',\n`).join('')}] as const`;
  return `// Erzeugt mit \`pnpm support:knowledge\` aus packages/shared/src/support. Nicht von Hand ändern.

export const TOPICS = ${list(Object.keys(SUPPORT_TOPIC_LABELS))};

export const BUTTONS = ${list(Object.keys(SUPPORT_BUTTON_LABELS))};

export const KNOWLEDGE = ${literal(knowledge())};
`;
}

if (process.argv[1] === import.meta.filename) {
  await writeFile(KNOWLEDGE_FILE, renderKnowledgeFile());
  console.log(`Geschrieben: ${KNOWLEDGE_FILE.slice(repoRoot.length + 1)}`);
  console.log('Damit der Assistent es kennt, support-chat und support-draft neu deployen.');
}
