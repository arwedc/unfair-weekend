import type { Widen } from '../widen';

/** Übersicht der Angebote: Tickets, „Als Nächstes“, Kennzahlen und Starthilfe. */
export const overviewDe = {
  weekdays: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  months: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  today: 'Heute',
  tomorrow: 'Morgen',
  from: 'ab',
  until: 'bis',
  running: 'Läuft gerade',
  soldOut: 'Ausgebucht',
  next: {
    title: 'Als Nächstes',
    seats: (total: number) => `von ${total} ${total === 1 ? 'Platz' : 'Plätzen'} vergeben`,
    guests: 'Gästeliste',
    details: 'Angebot öffnen',
    redeem: 'Code einlösen',
  },
  stats: {
    title: 'Auf einen Blick',
    offers: 'Aktuelle Angebote',
    offersShort: 'Angebote',
    soldOut: (n: number) => `${n} ausgebucht`,
    seats: 'Vergebene Plätze',
    seatsShort: 'Vergeben',
    seatsOf: (total: number) => `von ${total}`,
    rating: 'Bewertung',
    noRating: 'noch keine',
  },
  repeat: 'Nochmal anbieten',
  repeatAria: (title: string) => `„${title}“ nochmal anbieten`,
  listTitle: 'Deine Angebote',
  welcome: {
    title: (name: string) => `Willkommen, ${name}!`,
    text: 'Dein Standort ist freigeschaltet. Mit diesen drei Schritten finden dich die Leute in der App.',
  },
  setup: {
    title: 'Noch ein paar Handgriffe',
    intro: 'So sieht dein Profil in der App vollständig aus.',
    progress: (done: number, total: number) => `${done} von ${total} erledigt`,
    done: 'Erledigt',
    images: {
      title: 'Bilder hochladen',
      text: 'Sie stehen bei allen deinen Angeboten. Das erste Bild ist das Titelbild.',
    },
    profile: {
      title: 'Logo und Beschreibung ergänzen',
      text: 'Damit die Leute sehen, wer hinter dem Angebot steckt.',
    },
    offer: {
      title: 'Erstes Angebot anlegen',
      text: 'Titel, Zeit, Preis und Plätze. Es ist sofort in der App sichtbar.',
    },
  },
  repeatNotice: (title: string) =>
    `Übernommen aus „${title}“. Wähle nur noch den Beginn und prüfe die Angaben, dann ist das Angebot sofort in der App sichtbar.`,
};

export const overviewEn: Widen<typeof overviewDe> = {
  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  today: 'Today',
  tomorrow: 'Tomorrow',
  from: 'from',
  until: 'until',
  running: 'Happening now',
  soldOut: 'Sold out',
  next: {
    title: 'Up next',
    seats: (total) => `of ${total} ${total === 1 ? 'spot' : 'spots'} taken`,
    guests: 'Guest list',
    details: 'Open offer',
    redeem: 'Redeem code',
  },
  stats: {
    title: 'At a glance',
    offers: 'Current offers',
    offersShort: 'Offers',
    soldOut: (n) => `${n} sold out`,
    seats: 'Spots taken',
    seatsShort: 'Taken',
    seatsOf: (total) => `of ${total}`,
    rating: 'Rating',
    noRating: 'none yet',
  },
  repeat: 'Offer again',
  repeatAria: (title) => `Offer “${title}” again`,
  listTitle: 'Your offers',
  welcome: {
    title: (name) => `Welcome, ${name}!`,
    text: 'Your venue is approved. These three steps help people find you in the app.',
  },
  setup: {
    title: 'Almost there',
    intro: 'This completes your profile in the app.',
    progress: (done, total) => `${done} of ${total} done`,
    done: 'Done',
    images: {
      title: 'Upload photos',
      text: 'They appear on all your offers. The first photo is the main image.',
    },
    profile: {
      title: 'Add your logo and description',
      text: 'So people can see who is behind the offer.',
    },
    offer: {
      title: 'Create your first offer',
      text: 'Title, time, price and spots. It shows up in the app right away.',
    },
  },
  repeatNotice: (title) =>
    `Copied from “${title}”. Just pick the start and check the details, then the offer is live in the app right away.`,
};
