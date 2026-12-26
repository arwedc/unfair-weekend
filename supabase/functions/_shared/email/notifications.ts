/** Texte der E-Mails aus der email_outbox. Welche es gibt: docs/BACKEND.md, Abschnitt 10. */
import type { EmailContent, Locale } from './layout.ts';

export interface OutboxEmail {
  kind: string;
  locale: Locale;
  first_name: string | null;
  payload: Record<string, unknown>;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function date(value: unknown, locale: Locale, withTime: boolean): string {
  const parsed = new Date(str(value));
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'de-DE', {
    timeZone: 'Europe/Berlin',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
  }).format(parsed);
}

const REPORT_REASONS: Record<string, string> = {
  beleidigung: 'Beleidigung',
  falsch: 'Falsche Angaben',
  spam: 'Spam',
  persoenliche_daten: 'Persönliche Daten',
  sonstiges: 'Sonstiges',
};

/** `null`, wenn die Art unbekannt ist oder Pflichtangaben fehlen. */
export function notificationContent(row: OutboxEmail, siteUrl: string): EmailContent | null {
  const { payload: p, locale } = row;
  const en = locale === 'en';
  const hello = [
    str(row.first_name) ? `${en ? 'Hi' : 'Hallo'} ${str(row.first_name)},` : en ? 'Hi,' : 'Hallo,',
  ];
  const location = str(p.location_name);
  const offer = str(p.offer_title);
  const reason = str(p.reason) || undefined;
  /** Widerspruch: steht so in den Nutzungs- und Partnerbedingungen. */
  const objection = en
    ? 'You see it differently? Just reply to this email and we will look at it again.'
    : 'Du siehst das anders? Antworte einfach auf diese E-Mail, dann prüfen wir es noch einmal.';
  const noReason = en
    ? 'No further reason was given. Reply to this email if you have questions.'
    : 'Eine weitere Begründung wurde nicht angegeben. Antworte auf diese E-Mail, wenn du Fragen hast.';

  switch (row.kind) {
    // Nur für das Team, deshalb nur auf Deutsch
    case 'antrag_neu':
      if (!location) return null;
      return {
        subject: `Neuer Antrag: ${location}`,
        title: 'Ein Betrieb möchte mitmachen',
        text: [
          `${location}${str(p.city) ? ` aus ${str(p.city)}` : ''} wartet auf die Freischaltung.`,
        ],
        link: { label: 'Antrag ansehen', url: `${siteUrl}/admin` },
      };
    case 'bewertung_gemeldet':
      if (!location) return null;
      return {
        subject: `Bewertung gemeldet: ${location}`,
        title: 'Jemand hat eine Bewertung gemeldet',
        text: [
          `Es geht um eine Bewertung von ${location}.\nGrund: ${REPORT_REASONS[str(p.report_reason)] ?? 'Sonstiges'}`,
        ],
        link: { label: 'Meldung ansehen', url: `${siteUrl}/admin/bewertungen` },
      };
    case 'test':
      return {
        subject: 'Probe-Mail von Kiepn',
        title: 'Der Versand klappt',
        text: [
          'Diese E-Mail hast du im Admin-Bereich angefordert. Schau auch, ob sie im Spam-Ordner gelandet ist.',
        ],
      };

    case 'standort_freigeschaltet':
      if (!location) return null;
      return {
        subject: en ? `${location} is live` : `${location} ist freigeschaltet`,
        title: en ? 'You are in' : 'Du bist dabei',
        text: [
          ...hello,
          en
            ? `${location} is now visible on Kiepn. You can publish your first offer.`
            : `${location} ist jetzt bei Kiepn zu sehen. Du kannst dein erstes Angebot veröffentlichen.`,
        ],
        link: { label: en ? 'Create an offer' : 'Angebot anlegen', url: `${siteUrl}/angebote/neu` },
      };
    case 'standort_abgelehnt': {
      if (!location) return null;
      const blocked = p.was_approved === true;
      return {
        subject: en
          ? `${location}: ${blocked ? 'access suspended' : 'application declined'}`
          : `${location}: ${blocked ? 'Zugang gesperrt' : 'Antrag abgelehnt'}`,
        title: en
          ? blocked
            ? 'We have suspended your venue'
            : 'We cannot accept your application'
          : blocked
            ? 'Wir haben deinen Standort gesperrt'
            : 'Wir können deinen Antrag nicht annehmen',
        text: [
          ...hello,
          en
            ? blocked
              ? `${location} is no longer visible on Kiepn. Your current offers are cancelled and the guests have been told.`
              : `We checked your application for ${location} and declined it.`
            : blocked
              ? `${location} ist bei Kiepn nicht mehr zu sehen. Deine laufenden Angebote sind abgesagt, die Gäste wissen Bescheid.`
              : `Wir haben deinen Antrag für ${location} geprüft und abgelehnt.`,
          reason ? (en ? 'The reason:' : 'Der Grund:') : noReason,
        ],
        quote: reason,
        after: [objection],
      };
    }
    case 'angebot_entfernt':
      if (!offer) return null;
      return {
        subject: en ? `Offer removed: ${offer}` : `Angebot entfernt: ${offer}`,
        title: en ? 'We have removed one of your offers' : 'Wir haben ein Angebot von dir entfernt',
        text: [
          ...hello,
          en
            ? `“${offer}” is no longer visible on Kiepn. Guests who already had a code have been told.`
            : `„${offer}“ ist bei Kiepn nicht mehr zu sehen. Gäste, die schon einen Code hatten, wissen Bescheid.`,
          reason ? (en ? 'The reason:' : 'Der Grund:') : noReason,
        ],
        quote: reason,
        after: [objection],
      };
    case 'angebot_abgesagt': {
      if (!offer) return null;
      const single = str(p.offer_type) === 'einzeltermin';
      const when = date(single ? p.starts_at : p.ends_at, locale, single);
      const at = location ? (en ? ` at ${location}` : ` bei ${location}`) : '';
      const time = when
        ? single
          ? en
            ? ` on ${when}`
            : ` am ${when} Uhr`
          : en
            ? ` (valid until ${when})`
            : ` (gültig bis ${when})`
        : '';
      return {
        subject: en ? `Cancelled: ${offer}` : `Abgesagt: ${offer}`,
        title: en ? 'Your offer has been cancelled' : 'Dein Angebot fällt leider aus',
        text: [
          ...hello,
          en
            ? `“${offer}”${at}${time} has been cancelled. Your code is no longer valid.`
            : `„${offer}“${at}${time} ist abgesagt. Dein Code gilt nicht mehr.`,
          ...(p.paid === true
            ? [
                en
                  ? 'You will get your payment back in full.'
                  : 'Deine Zahlung bekommst du vollständig zurück.',
              ]
            : []),
          ...(reason
            ? [
                en
                  ? `A message from ${location || 'the venue'}:`
                  : `${location || 'Der Anbieter'} schreibt dazu:`,
              ]
            : []),
        ],
        quote: reason,
      };
    }
    case 'bewertung_ausgeblendet':
      if (!location) return null;
      return {
        subject: en ? `Your review of ${location}` : `Deine Bewertung zu ${location}`,
        title: en ? 'We have hidden your review' : 'Wir haben deine Bewertung ausgeblendet',
        text: [
          ...hello,
          en
            ? `Your review of ${location} is no longer visible to others.${p.reported === true ? ' Someone had reported it to us, and a person on our team checked it.' : ' A person on our team checked it.'}`
            : `Deine Bewertung zu ${location} ist für andere nicht mehr zu sehen.${p.reported === true ? ' Jemand hatte sie uns gemeldet, und ein Mensch aus unserem Team hat sie geprüft.' : ' Ein Mensch aus unserem Team hat sie geprüft.'}`,
          reason ? (en ? 'The reason:' : 'Der Grund:') : noReason,
        ],
        quote: reason,
        after: [objection],
      };
    case 'meldung_bearbeitet':
      if (!location) return null;
      return {
        subject: en ? 'Your report has been checked' : 'Deine Meldung ist geprüft',
        title: en ? 'Thanks for your report' : 'Danke für deine Meldung',
        text: [
          ...hello,
          en
            ? `You reported a review of ${location}. A person on our team checked it. ${p.hidden === true ? 'We have hidden the review.' : 'It does not break our rules, so it stays visible to others.'}`
            : `Du hast eine Bewertung zu ${location} gemeldet. Ein Mensch aus unserem Team hat sie geprüft. ${p.hidden === true ? 'Wir haben die Bewertung ausgeblendet.' : 'Sie verstößt nicht gegen unsere Regeln und bleibt deshalb für andere sichtbar.'}`,
          objection,
        ],
      };
    case 'konto_gesperrt': {
      const until = date(p.until, locale, false);
      if (!until) return null;
      const byAdmin = str(p.cause) === 'admin';
      return {
        subject: en ? 'Your account is blocked' : 'Dein Konto ist gesperrt',
        title: en ? `Blocked until ${until}` : `Gesperrt bis ${until}`,
        text: [
          ...hello,
          byAdmin
            ? en
              ? 'Until then you cannot claim new codes or write reviews. The reason:'
              : 'Bis dahin kannst du keine neuen Codes holen und keine Bewertungen schreiben. Der Grund:'
            : en
              ? 'Until then you cannot claim new codes. You did not turn up for offers you had a code for, and the venue marked you as absent. This block was set automatically.'
              : 'Bis dahin kannst du keine neuen Codes holen. Du bist zu Terminen nicht erschienen, für die du einen Code hattest, und der Anbieter hat das eingetragen. Diese Sperre kommt automatisch.',
        ],
        quote: byAdmin ? reason : undefined,
        after: [
          en
            ? 'Codes you already have are still valid.'
            : 'Codes, die du schon hast, gelten weiter.',
          objection,
        ],
      };
    }
    default:
      return null;
  }
}
