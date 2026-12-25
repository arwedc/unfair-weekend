import type { PayoutAccountStatus } from '@repo/shared';
import type { Widen } from '../widen';

export const paymentsDe = {
  title: 'Auszahlungen',
  intro: 'Was Gäste in der App bezahlt haben und was davon bei dir ankommt.',
  loading: 'Auszahlungen werden geladen …',
  statusUpdated: 'Status bei Stripe geprüft. Hier steht der aktuelle Stand.',
  statusUpdateFailed: 'Stripe hat gerade nicht geantwortet. Bitte versuche es gleich noch einmal.',
  onboardingLinkFailed: 'Der Link zu Stripe konnte nicht erstellt werden.',
  notLive: {
    title: 'Bezahlen in der App ist noch nicht eingeschaltet',
    text: 'Bis dahin zahlen Gäste direkt bei dir. Dein Konto kannst du trotzdem schon einrichten.',
  },
  account: {
    heading: 'Dein Stripe-Konto',
    fehlt: {
      title: 'Richte deine Auszahlungen ein',
      text: 'Bezahlen Gäste in der App, überweist dir Stripe das Geld. Dafür brauchst du einmalig ein Konto.',
    },
    angelegt: {
      title: 'Fast geschafft',
      text: 'Bei Stripe fehlen noch ein paar Angaben. Mach dort weiter, wo du aufgehört hast.',
    },
    in_pruefung: {
      title: 'Stripe prüft deine Angaben',
      text: 'Du musst gerade nichts tun. Sobald alles passt, steht hier „Bereit für Auszahlungen“.',
    },
    eingeschraenkt: {
      title: 'Stripe braucht noch etwas von dir',
      text: 'Ohne diese Angaben kann Stripe kein Geld an dich überweisen.',
    },
    aktiv: {
      title: 'Bereit für Auszahlungen',
      text: 'Bankdaten und Überweisungen verwaltest du bei Stripe.',
    },
  } satisfies Record<PayoutAccountStatus, { title: string; text: string }> & { heading: string },
  steps: {
    details: {
      title: 'Angaben machen',
      text: 'Unternehmen, Ansprechperson und Bankkonto, direkt bei Stripe.',
    },
    review: { title: 'Stripe prüft', text: 'Das geschieht von selbst.' },
    payout: {
      title: 'Geld bekommen',
      text: (hours: number) =>
        `Automatisch, ${hours} Stunden nach Einlösen oder Ende des Angebots.`,
    },
    done: 'Erledigt',
  },
  setup: 'Bei Stripe einrichten',
  resume: 'Einrichtung fortsetzen',
  complete: 'Angaben ergänzen',
  refresh: 'Status aktualisieren',
  dashboard: 'Stripe öffnen',
  opening: 'Stripe wird geöffnet …',
  totals: {
    title: 'Auf einen Blick',
    paidOut: 'Ausgezahlt',
    open: 'Kommt noch',
    refunded: 'Erstattet',
    bookings: (n: number) => (n === 1 ? '1 Buchung' : `${n} Buchungen`),
  },
  bookings: 'Bezahlte Buchungen',
  offer: 'Nach Angebot filtern',
  allOffers: 'Alle Angebote',
  emptyTitle: 'Noch keine bezahlten Buchungen',
  emptyText: 'Sobald jemand in der App bezahlt, steht die Buchung hier.',
  emptyFilter: 'Zu diesem Angebot gibt es keine bezahlten Buchungen',
  colBooking: 'Buchung',
  colGross: 'Bezahlt',
  colCommission: 'Provision',
  colNet: 'Für dich',
  colStatus: 'Status',
  seats: (n: number) => `${n} ${n === 1 ? 'Platz' : 'Plätze'}`,
  payoutDue: (when: string) => `Auszahlung ab ${when}`,
  payoutNow: 'Auszahlung steht an',
  payoutBlocked: 'Wartet auf dein Stripe-Konto',
  noPayout: 'Keine Auszahlung',
};

export const paymentsEn: Widen<typeof paymentsDe> = {
  title: 'Payouts',
  intro: 'What guests paid in the app and how much of it reaches you.',
  loading: 'Loading payouts …',
  statusUpdated: 'Checked with Stripe. This is the current status.',
  statusUpdateFailed: 'Stripe did not respond just now. Please try again in a moment.',
  onboardingLinkFailed: 'The link to Stripe could not be created.',
  notLive: {
    title: 'Paying in the app is not switched on yet',
    text: 'Until then, guests pay you directly. You can already set up your account.',
  },
  account: {
    heading: 'Your Stripe account',
    fehlt: {
      title: 'Set up your payouts',
      text: 'When guests pay in the app, Stripe transfers the money to you. You need an account once.',
    },
    angelegt: {
      title: 'Almost done',
      text: 'Stripe still needs a few details. Continue where you left off.',
    },
    in_pruefung: {
      title: 'Stripe is checking your details',
      text: 'Nothing to do right now. Once everything is fine, this will say “Ready for payouts”.',
    },
    eingeschraenkt: {
      title: 'Stripe needs something from you',
      text: 'Without these details Stripe cannot transfer money to you.',
    },
    aktiv: {
      title: 'Ready for payouts',
      text: 'You manage bank details and transfers at Stripe.',
    },
  },
  steps: {
    details: {
      title: 'Enter your details',
      text: 'Company, contact person and bank account, directly at Stripe.',
    },
    review: { title: 'Stripe checks them', text: 'This happens by itself.' },
    payout: {
      title: 'Get your money',
      text: (hours) => `Automatically, ${hours} hours after redeeming or the end of the offer.`,
    },
    done: 'Done',
  },
  setup: 'Set up at Stripe',
  resume: 'Continue setup',
  complete: 'Add details',
  refresh: 'Refresh status',
  dashboard: 'Open Stripe',
  opening: 'Opening Stripe …',
  totals: {
    title: 'At a glance',
    paidOut: 'Paid out',
    open: 'Still to come',
    refunded: 'Refunded',
    bookings: (n) => (n === 1 ? '1 booking' : `${n} bookings`),
  },
  bookings: 'Paid bookings',
  offer: 'Filter by offer',
  allOffers: 'All offers',
  emptyTitle: 'No paid bookings yet',
  emptyText: 'As soon as someone pays in the app, the booking shows up here.',
  emptyFilter: 'There are no paid bookings for this offer',
  colBooking: 'Booking',
  colGross: 'Paid',
  colCommission: 'Commission',
  colNet: 'For you',
  colStatus: 'Status',
  seats: (n) => `${n} ${n === 1 ? 'spot' : 'spots'}`,
  payoutDue: (when) => `Payout from ${when}`,
  payoutNow: 'Payout is due',
  payoutBlocked: 'Waiting for your Stripe account',
  noPayout: 'No payout',
};
