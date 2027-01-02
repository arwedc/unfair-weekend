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
    // Ohne Namen und Inhalt: Eine Mail steht für alle, die gerade warten
    case 'support_anfrage':
      return {
        subject: 'Im Postfach wartet jemand auf dich',
        title: 'Ein Gast braucht Hilfe',
        text: ['Im Postfach liegt mindestens ein Gespräch, das auf eine Antwort wartet.'],
        link: { label: 'Postfach öffnen', url: `${siteUrl}/admin/support` },
      };
    case 'test':
      return {
        subject: 'Probe-Mail von Hereinspaziert',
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
            ? `${location} is now visible on Hereinspaziert. You can publish your first offer.`
            : `${location} ist jetzt bei Hereinspaziert zu sehen. Du kannst dein erstes Angebot veröffentlichen.`,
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
              ? `${location} is no longer visible on Hereinspaziert. Your current offers are cancelled and the guests have been told.`
              : `We checked your application for ${location} and declined it.`
            : blocked
              ? `${location} ist bei Hereinspaziert nicht mehr zu sehen. Deine laufenden Angebote sind abgesagt, die Gäste wissen Bescheid.`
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
            ? `“${offer}” is no longer visible on Hereinspaziert. Guests who already had a code have been told.`
            : `„${offer}“ ist bei Hereinspaziert nicht mehr zu sehen. Gäste, die schon einen Code hatten, wissen Bescheid.`,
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

    case 'support_antwort': {
      const answer = str(p.answer);
      if (!answer) return null;
      return {
        subject: en ? 'Reply to your question' : 'Antwort auf deine Frage',
        title: en ? 'We have replied to you' : 'Wir haben dir geantwortet',
        text: [...hello, en ? 'Our team writes:' : 'unser Team schreibt dir:'],
        quote: answer,
        after: [
          en
            ? 'Any more questions? Write to us in the app under “Help”. You will find the whole conversation there.'
            : 'Noch eine Frage? Schreib uns in der App unter „Hilfe“. Dort steht auch das ganze Gespräch.',
        ],
      };
    }

    // Warteliste. Die Probe an den Admin (`test`) hat keinen Platz, ihr Link führt zur Startseite.
    case 'warteliste_bestaetigung':
    case 'warteliste_start': {
      const test = p.test === true;
      const token = str(p.mail_token);
      if (typeof p.number !== 'number' || !(token || test)) return null;
      // Hinter dem #, damit der Schlüssel nicht in Server-Protokollen landet
      const place = token ? `${siteUrl}/#platz=${token}` : siteUrl;
      const content =
        row.kind === 'warteliste_bestaetigung'
          ? waitlistConfirmation(p.number, place, en)
          : waitlistLaunch(p.number, place, siteUrl, en);
      return test
        ? { ...content, subject: `${en ? 'Test' : 'Probe'}: ${content.subject}` }
        : content;
    }
    default:
      return null;
  }
}

/**
 * Bitte ohne Werbung: Diese Mail geht an Adressen, die noch niemand bestätigt hat. Die Frist steht
 * auch in `WAITLIST_CONFIRM_DAYS` (packages/shared).
 */
function waitlistConfirmation(number: number, place: string, en: boolean): EmailContent {
  return en
    ? {
        subject: `Number ${number}: please confirm your email address`,
        title: `Number ${number} is almost yours.`,
        text: [
          'Hi,',
          'You are in the queue for the launch of Hereinspaziert. Please confirm that this email address is yours. Then we will write to you as soon as we open.',
        ],
        link: { label: 'Confirm address', url: place },
        after: [
          'You did not join the queue? Then there is nothing you need to do. Without a confirmation we delete your address after 7 days.',
        ],
        why: 'You are receiving this email because your address was added to the Hereinspaziert waiting list.',
      }
    : {
        subject: `Nummer ${number}: Bitte bestätige deine E-Mail-Adresse`,
        title: `Nummer ${number} gehört fast dir.`,
        text: [
          'Hallo,',
          'du stehst in der Schlange für den Start von Hereinspaziert. Bestätige bitte noch, dass diese E-Mail-Adresse dir gehört. Dann schreiben wir dir, sobald es losgeht.',
        ],
        link: { label: 'Adresse bestätigen', url: place },
        after: [
          'Du hast dich nicht angestellt? Dann musst du nichts tun. Ohne Bestätigung löschen wir deine Adresse nach 7 Tagen.',
        ],
        why: 'Du bekommst diese E-Mail, weil deine Adresse auf der Warteliste von Hereinspaziert eingetragen wurde.',
      };
}

/** Geht genau einmal raus, nur an bestätigte Adressen. */
function waitlistLaunch(number: number, place: string, siteUrl: string, en: boolean): EmailContent {
  return en
    ? {
        subject: `Number ${number}, it’s your turn: Hereinspaziert is open`,
        title: 'Hereinspaziert is open.',
        text: [
          `Hi number ${number},`,
          'Thanks for waiting. You can now find free spots in Münster and Cologne on Hereinspaziert, at short notice and at a special price.',
          'Pick an offer, get your code and go.',
        ],
        link: { label: 'Go to Hereinspaziert', url: siteUrl },
        after: [
          'This was our only email about the launch. We delete your number and your address three months after we opened. If you want them gone right away, use “Delete my spot” below.',
        ],
        why: 'You are receiving this email because you joined the Hereinspaziert waiting list and confirmed your address.',
        footerLink: { label: 'Delete my spot', url: place },
      }
    : {
        subject: `Nummer ${number}, du bist dran: Hereinspaziert hat auf`,
        title: 'Hereinspaziert hat auf.',
        text: [
          `Hallo Nummer ${number},`,
          'danke fürs Warten. Ab jetzt findest du bei Hereinspaziert freie Plätze in Münster und Köln, kurzfristig und zum Sonderpreis.',
          'Such dir ein Angebot aus, hol dir den Code und geh hin.',
        ],
        link: { label: 'Zu Hereinspaziert', url: siteUrl },
        after: [
          'Das war unsere einzige Mail zum Start. Deine Nummer und deine Adresse löschen wir drei Monate nach der Eröffnung. Soll es sofort sein, geht das unten über „Platz löschen“.',
        ],
        why: 'Du bekommst diese E-Mail, weil du dich auf die Warteliste von Hereinspaziert gesetzt und deine Adresse bestätigt hast.',
        footerLink: { label: 'Platz löschen', url: place },
      };
}
