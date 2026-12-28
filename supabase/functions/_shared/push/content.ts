/**
 * Texte der Push-Nachrichten aus der notification_outbox, je Gerät auf Deutsch oder Englisch.
 * Welche es gibt und wann sie rausgehen: docs/BACKEND.md, Abschnitt „Push-Benachrichtigungen“.
 *
 * Reine Funktionen ohne Deno, damit die Tests sie laden können (tooling/db/src/push.test.ts).
 * @repo/shared lässt sich hier nicht importieren, deshalb die kleinen Formatierer.
 */
export type PushLocale = 'de' | 'en';

export interface PushRow {
  notification_type: string;
  offer_id: string | null;
  voucher_id: string | null;
  payload: Record<string, unknown> | null;
}

export interface PushContent {
  title: string;
  body: string;
  /** Pfad in der App (Expo Router). Welche sie öffnet: apps/mobile/src/features/push/push-logic.ts */
  url: string;
  /** Android-Kanal, legt die App an. „angebote“ kommt leise. */
  channel: 'default' | 'angebote';
  /** Danach stimmt der Text nicht mehr, die Nachricht soll dann nicht mehr ankommen. */
  validUntil: Date | null;
}

interface OfferLine {
  title: string;
  discount: string;
  location: string;
}

const HOUR = 60 * 60 * 1000;
/** Nachrichten über neue Angebote sind nach einem halben Tag nicht mehr neu. */
const NEWS_LIFETIME = 12 * HOUR;
/** Eine Antwort vom Team bleibt auch dann wichtig, wenn das Handy länger aus war. */
const REPLY_LIFETIME = 7 * 24 * HOUR;

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toDate(value: unknown): Date | null {
  const date = new Date(str(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

const berlin = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  dateStyle: 'short',
  timeStyle: 'medium',
});

/** Tag und Uhrzeit in Berlin, z. B. ['2027-01-15', '19:00:00']. */
function inBerlin(date: Date): [string, string] {
  const [day = '', time = ''] = berlin.format(date).split(' ');
  return [day, time];
}

function clock(date: Date, locale: PushLocale): string {
  const time = inBerlin(date)[1].slice(0, 5);
  return locale === 'en' ? time : `${time} Uhr`;
}

/** Mitternacht in Berlin, mit der der Tag von `date` beginnt. */
function startOfDay(date: Date): Date {
  const [hours = 0, minutes = 0, seconds = 0] = inBerlin(date)[1].split(':').map(Number);
  const sinceMidnight = ((hours * 60 + minutes) * 60 + seconds) * 1000 + date.getUTCMilliseconds();
  return new Date(date.getTime() - sinceMidnight);
}

function isToday(date: Date, now: Date): boolean {
  return inBerlin(date)[0] === inBerlin(now)[0];
}

/** Wie formatDiscount aus @repo/shared: „−40 %“ mit echtem Minus und geschütztem Leerzeichen. */
function discount(value: unknown, locale: PushLocale): string {
  const percent = Number(value);
  if (!Number.isFinite(percent) || percent <= 0) return '';
  return `−${Math.round(percent)}${locale === 'en' ? '' : '\u00a0'}%`;
}

function offerLines(value: unknown, locale: PushLocale): OfferLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: Record<string, unknown> | null) => {
    const title = str(entry?.title);
    if (!title) return [];
    return [
      {
        title,
        discount: discount(entry?.discount_percent, locale),
        location: str(entry?.location_name),
      },
    ];
  });
}

/** „Töpferkurs −40 %, Pasta −30 %, Yoga −25 % und 2 weitere“ */
function listOffers(lines: OfferLine[], count: number, locale: PushLocale): string {
  const named = lines.map((line) => [line.title, line.discount].filter(Boolean).join(' '));
  const more = count - lines.length;
  if (more <= 0) return named.join(', ');
  return `${named.join(', ')} ${locale === 'en' ? `and ${more} more` : `und ${more} weitere`}`;
}

/** Titel, Text und Ziel in der App. `null`, wenn die Art unbekannt ist oder Pflichtangaben fehlen. */
export function pushContent(
  row: PushRow,
  locale: PushLocale,
  now: Date = new Date(),
): PushContent | null {
  const p = row.payload ?? {};
  const en = locale === 'en';

  // Neue Angebote
  if (row.notification_type === 'neues_angebot' || row.notification_type === 'neue_angebote') {
    const byLocation = row.notification_type === 'neues_angebot';
    const lines = offerLines(p.offers, locale);
    const first = lines[0];
    const count = Math.max(Number(p.count) || 0, lines.length);
    const location = str(p.location_name);
    const place = byLocation ? location : str(p.city_name);
    if (!first || (byLocation && !location)) return null;
    const base = {
      channel: 'angebote',
      validUntil: new Date(now.getTime() + NEWS_LIFETIME),
    } as const;

    if (row.offer_id) {
      const at = !byLocation && first.location ? `${en ? ' at' : ' bei'} ${first.location}` : '';
      return {
        ...base,
        title: byLocation
          ? `${en ? 'New at' : 'Neu bei'} ${location} ✨`
          : en
            ? 'New for you ✨'
            : 'Neu für dich ✨',
        body: [`${first.title}${at}`, first.discount].filter(Boolean).join(' · '),
        url: `/angebot/${row.offer_id}`,
      };
    }

    const where = place
      ? `${byLocation ? (en ? 'at' : 'bei') : 'in'} ${place}`
      : en
        ? 'for you'
        : 'für dich';
    const locationId = str(p.location_id);
    if (byLocation && !locationId) return null;
    return {
      ...base,
      title: `${count} ${en ? 'new offers' : 'neue Angebote'} ${where} ✨`,
      body: listOffers(lines, count, locale),
      url: byLocation ? `/standort/${locationId}` : '/abschnitt/neu',
    };
  }

  // Ohne den Text der Antwort: Er stünde sonst auf dem Sperrbildschirm
  if (row.notification_type === 'support_antwort') {
    return {
      title: en ? 'Reply to your question' : 'Antwort auf deine Frage',
      body: en
        ? 'Our team has written to you. Tap to read it.'
        : 'Unser Team hat dir geschrieben. Tippe hier, um es zu lesen.',
      url: '/hilfe/chat',
      channel: 'default',
      validUntil: new Date(now.getTime() + REPLY_LIFETIME),
    };
  }

  // Alles Weitere gehört zu einem Code
  const title = str(p.offer_title);
  const location = str(p.location_name);
  if (!title || !row.voucher_id) return null;
  const at = location ? `${en ? ' at' : ' bei'} ${location}` : '';
  const starts = toDate(p.starts_at);
  const ends = toDate(p.ends_at);
  const base = { channel: 'default', url: `/code/${row.voucher_id}` } as const;

  switch (row.notification_type) {
    case 'erinnerung': {
      const code = str(p.short_code);
      const begins = starts
        ? `${en ? 'starts at' : 'startet um'} ${clock(starts, locale)}`
        : en
          ? 'starts soon'
          : 'startet bald';
      return {
        ...base,
        title: en ? 'Starting soon ⏰' : 'Gleich geht’s los ⏰',
        body: `${title} ${begins}${at}.${code ? ` ${en ? 'Your code' : 'Dein Code'}: ${code}` : ''}`,
        validUntil: starts,
      };
    }

    case 'erinnerung_vortag': {
      if (!starts) return null;
      const deadline = toDate(p.cancel_until);
      let cancel = '';
      if (deadline && deadline > now) {
        const today = isToday(deadline, now);
        const until = `${en ? (today ? 'today' : 'tomorrow') : today ? 'heute' : 'morgen'}, ${clock(deadline, locale)}`;
        cancel = en
          ? ` Can’t make it? You can cancel until ${until}.`
          : ` Keine Zeit? Bis ${until}, kannst du stornieren.`;
      }
      return {
        ...base,
        title: en
          ? `Tomorrow at ${clock(starts, locale)}: ${title}`
          : `Morgen um ${clock(starts, locale)}: ${title}`,
        body: `${location ? `${en ? 'At' : 'Bei'} ${location}.` : en ? 'See you there.' : 'Bis dann.'}${cancel}`,
        validUntil: startOfDay(starts),
      };
    }

    case 'code_laeuft_ab': {
      if (!ends) return null;
      // Ein Ende um Mitternacht gehört zum Tag davor
      const lastMoment = new Date(ends.getTime() - 1);
      const midnight = inBerlin(ends)[1] === '00:00:00';
      const lastDay = startOfDay(lastMoment);
      const today = isToday(lastMoment, now);
      const day = en ? (today ? 'today' : 'tomorrow') : today ? 'heute' : 'morgen';
      const onlyThatDay = starts !== null && starts >= lastDay;
      const from = onlyThatDay && starts > lastDay ? clock(starts, locale) : '';
      const to = midnight ? '' : clock(ends, locale);

      let when: string;
      if (en) {
        if (onlyThatDay) {
          when = `valid only ${day}${from ? ` from ${from}` : ''}${to ? ` until ${to}` : ''}`;
        } else {
          when = to ? `valid until ${day}, ${to}` : `valid all day ${day}`;
        }
      } else if (onlyThatDay) {
        const range =
          from && to
            ? ` von ${from.replace(' Uhr', '')} bis ${to}`
            : from
              ? ` ab ${from}`
              : to && ` bis ${to}`;
        when = `gilt nur ${day}${range}`;
      } else {
        when = to ? `gilt noch bis ${day}, ${to}` : `gilt noch den ganzen Tag ${day}`;
      }
      return {
        ...base,
        title: en ? `Your code expires ${day}` : `Dein Code läuft ${day} ab`,
        body: `${title}${at}: ${when}.`,
        validUntil: today ? ends : lastDay,
      };
    }

    case 'angebot_abgesagt': {
      // Begründung des Anbieters (optional), gekürzt, damit der Push lesbar bleibt
      const reason = str(p.message)
        .slice(0, 120)
        .replace(/[\s.]+$/, '');
      return {
        ...base,
        title: `${en ? 'Cancelled' : 'Abgesagt'}: ${title}`,
        body: en
          ? `${location || 'The venue'} has cancelled${reason ? `: “${reason}”` : ''}. Your code is void, there’s nothing you need to do.`
          : `${location || 'Der Anbieter'} hat abgesagt${reason ? `: „${reason}“` : ''}. Dein Code ist storniert, du musst nichts tun.`,
        validUntil: ends,
      };
    }

    default:
      return null;
  }
}
