/**
 * Aussehen aller E-Mails: einmal als HTML, einmal als reiner Text.
 *
 * Ohne Deno- und npm-Importe, damit die Tests in Node laufen
 * (tooling/db/src/email.test.ts). Farben wie in packages/shared/src/tokens,
 * das Deno hier nicht importieren kann. Keine Bilder: Viele Programme laden sie
 * erst auf Nachfrage, und ohne Bild gibt es auch nichts zu verfolgen.
 */
export type Locale = 'de' | 'en';

export interface EmailContent {
  subject: string;
  title: string;
  /** Absätze. Zeilenumbrüche darin bleiben erhalten. */
  text: string[];
  /** Fremder Text (Begründung), abgesetzt dargestellt. */
  quote?: string;
  code?: string;
  link?: { label: string; url: string };
  /** Text nach Zitat, Code oder Knopf. */
  after?: string[];
  /** Warum die Person diese E-Mail bekommt, falls sie kein Konto hat. */
  why?: string;
  /** Weiterer Link in der Fußzeile. */
  footerLink?: { label: string; url: string };
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface Footer {
  /** Adresse der Website, ohne Schrägstrich am Ende. */
  siteUrl: string;
  /** Pflichtangaben des Betreibers in einer Zeile, z. B. „Firma, Straße, Ort, HRB“. */
  operator: string;
}

const COLOR = {
  text: '#0A0A0A',
  muted: '#525252',
  line: '#E0E0E0',
  soft: '#F5F5F5',
  gold: '#FCC753',
  goldText: '#885C11',
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Betreffzeilen dürfen keine Umbrüche enthalten, sonst ließen sich Kopfzeilen einschleusen. */
function oneLine(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .trim()
    .slice(0, 200);
}

export function renderEmail(content: EmailContent, locale: Locale, footer: Footer): RenderedEmail {
  const why =
    content.why ??
    (locale === 'en'
      ? 'You are receiving this email because you have an account with Hereinspaziert or are creating one.'
      : 'Du bekommst diese E-Mail, weil du ein Konto bei Hereinspaziert hast oder gerade anlegst.');
  const footerLinks = [
    ...(content.footerLink ? [content.footerLink] : []),
    {
      label: locale === 'en' ? 'Legal notice' : 'Impressum',
      url: `${footer.siteUrl}/impressum`,
    },
    { label: locale === 'en' ? 'Privacy' : 'Datenschutz', url: `${footer.siteUrl}/datenschutz` },
  ];

  const paragraph = (value: string) =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:24px">${escapeHtml(value).replaceAll('\n', '<br>')}</p>`;

  const body = [
    ...content.text.map(paragraph),
    content.quote
      ? `<p style="margin:0 0 16px;padding:2px 0 2px 16px;border-left:3px solid ${COLOR.gold};font-size:16px;line-height:24px">${escapeHtml(content.quote).replaceAll('\n', '<br>')}</p>`
      : '',
    content.code
      ? `<p style="margin:8px 0 24px;padding:16px;background:${COLOR.soft};border-radius:12px;font-size:32px;line-height:40px;font-weight:700;letter-spacing:6px;text-align:center">${escapeHtml(content.code)}</p>`
      : '',
    content.link
      ? `<p style="margin:8px 0 24px"><a href="${escapeHtml(content.link.url)}" style="display:inline-block;padding:12px 20px;background:${COLOR.gold};border-radius:999px;color:${COLOR.text};font-size:16px;line-height:24px;font-weight:600;text-decoration:none">${escapeHtml(content.link.label)}</a></p>`
      : '',
    ...(content.after ?? []).map(paragraph),
  ].join('');

  const links = footerLinks.map(
    ({ label, url }) =>
      `<a href="${escapeHtml(url)}" style="color:${COLOR.goldText}">${escapeHtml(label)}</a>`,
  );

  const html = `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(oneLine(content.subject))}</title></head>
<body style="margin:0;background:#FFFFFF;color:${COLOR.text};font-family:${FONT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td>
<p style="margin:0 0 32px;font-size:20px;line-height:28px;font-weight:800">Hereinspaziert</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;font-weight:700">${escapeHtml(content.title)}</h1>
${body}
<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid ${COLOR.line};color:${COLOR.muted};font-size:13px;line-height:20px">${escapeHtml(why)}<br>${footer.operator ? `${escapeHtml(footer.operator)}<br>` : ''}${links.join(' &nbsp; ')}</p>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    content.title,
    ...content.text,
    content.quote
      ? content.quote
          .split('\n')
          .map((line) => `> ${line}`)
          .join('\n')
      : '',
    content.code ?? '',
    content.link ? `${content.link.label}: ${content.link.url}` : '',
    ...(content.after ?? []),
    '--',
    [why, footer.operator, ...footerLinks.map(({ label, url }) => `${label}: ${url}`)]
      .filter(Boolean)
      .join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');

  return { subject: oneLine(content.subject), html, text };
}
