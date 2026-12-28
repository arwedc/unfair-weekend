import type { Widen } from '../widen';

/** Öffentliche Seite eines Angebots, auf der geteilte Links landen (`/angebot/<id>`). */
export const offerPageDe = {
  /** Vorschau in WhatsApp und Co. Bleibt dort lange stehen, deshalb nur feste Angaben. */
  metaDescription: (deal: string, original: string, when: string, venue: string, city: string) =>
    `${deal} statt ${original}. ${when}, ${venue}, ${city}.`,
  when: 'Wann',
  until: (range: string) => `${range}, frei wählbar`,
  where: 'Wo',
  seats: 'Frei',
  original: 'statt',
  about: 'Das erwartet dich',
  open: 'In der App öffnen',
  /** Erscheint, wenn sich nach dem Tippen nichts getan hat. */
  stuck: 'Nichts passiert? Dann fehlt dir noch die App.',
  noApp: 'Noch keine App? Hol sie dir, dann ist dein Platz mit einem Tipp sicher.',
  scanTitle: 'Am Handy geht’s weiter',
  scanText: 'Scann den Code mit der Kamera. Dann holst du dir den Platz in der App.',
  scanCode: 'QR-Code zu diesem Angebot',
  soonTitle: 'Die App kommt bald',
  soonText: 'Bis dahin kannst du dich anstellen. Wir sagen dir Bescheid, sobald es losgeht.',
  soonLink: 'Nummer ziehen',
  problems: {
    started: { title: 'Der Termin hat schon begonnen', text: 'Vielleicht passt ein anderer.' },
    expired: { title: 'Dieses Angebot ist vorbei', text: 'Es gibt bestimmt schon neue.' },
    soldOut: {
      title: 'Leider ausgebucht',
      text: 'Manchmal gibt jemand einen Platz zurück. Schau später noch mal rein.',
    },
  },
  others: 'Andere Angebote ansehen',
  gone: {
    title: 'Dieses Angebot gibt es nicht mehr',
    text: 'Es ist vorbei oder wurde abgesagt. Hast du schon einen Code, steht alles dazu in der App unter „Meine Buchungen“.',
    home: 'Zur Startseite',
  },
};

export const offerPageEn: Widen<typeof offerPageDe> = {
  metaDescription: (deal, original, when, venue, city) =>
    `${deal} instead of ${original}. ${when}, ${venue}, ${city}.`,
  when: 'When',
  until: (range) => `${range}, any time you like`,
  where: 'Where',
  seats: 'Free',
  original: 'instead of',
  about: 'What to expect',
  open: 'Open in the app',
  stuck: 'Nothing happened? Then you still need the app.',
  noApp: 'No app yet? Get it, and your spot is only a tap away.',
  scanTitle: 'Continue on your phone',
  scanText: 'Scan the code with your camera. Then you get your spot in the app.',
  scanCode: 'QR code for this offer',
  soonTitle: 'The app is coming soon',
  soonText: 'Until then you can join the queue. We will let you know as soon as it starts.',
  soonLink: 'Take a number',
  problems: {
    started: { title: 'This event has already started', text: 'Maybe another one suits you.' },
    expired: { title: 'This offer is over', text: 'There are surely new ones already.' },
    soldOut: {
      title: 'Sold out, sorry',
      text: 'Sometimes someone gives a spot back. Check again later.',
    },
  },
  others: 'See other offers',
  gone: {
    title: 'This offer no longer exists',
    text: 'It is over or was cancelled. If you already have a code, you will find everything in the app under “My bookings”.',
    home: 'To the home page',
  },
};
