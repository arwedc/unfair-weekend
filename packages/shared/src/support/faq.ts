import type { Locale } from '../i18n/locale';

/** Häufige Frage mit Antwort. `id` ist in beiden Sprachen gleich. */
export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

const de: readonly FaqItem[] = [
  {
    id: 'app',
    q: 'Wie funktioniert die App?',
    a: 'Lokale Anbieter stellen hier kurzfristig Plätze zum Sonderpreis ein, zum Beispiel Kochkurse, Yoga oder Kultur. Du sicherst dir einen Platz per Code und gehst einfach hin.',
  },
  {
    id: 'angebot-sichern',
    q: 'Wie sichere ich mir ein Angebot?',
    a: 'Öffne das Angebot und tippe auf „Code holen“. Danach liegt der Code unter „Meine Buchungen“. Du brauchst dafür ein Konto mit Vor- und Nachnamen, damit der Anbieter dich auf seiner Teilnehmerliste findet.',
  },
  {
    id: 'einloesen',
    q: 'Wie löse ich meinen Code ein?',
    a: 'Zeig vor Ort den QR-Code oder den Kurzcode aus „Meine Buchungen“. Bei festen Terminen geht das ab einer Stunde vor Beginn, bei Angeboten mit Zeitraum während des Zeitraums.',
  },
  {
    id: 'kosten',
    q: 'Kostet mich die App etwas?',
    a: 'Nein. Es gibt kein Abo und keine Gebühren. Du zahlst nur den vergünstigten Preis für das Angebot.',
  },
  {
    id: 'stornieren',
    q: 'Kann ich einen Code stornieren?',
    a: 'Ja, unter „Meine Buchungen“. Bei festen Terminen geht das bis zur Stornofrist kurz vor Beginn, sie steht bei deinem Code. Angebote mit Zeitraum kannst du jederzeit stornieren, solange der Code nicht eingelöst ist. Dein Platz wird dann wieder frei.',
  },
  {
    id: 'nicht-erschienen',
    q: 'Was passiert, wenn ich nicht hingehe?',
    a: 'Bei festen Terminen markiert der Anbieter dich dann als nicht erschienen. Passiert das öfter, kannst du für eine Weile keine Codes holen. Storniere deshalb lieber rechtzeitig, dann bekommt jemand anderes den Platz. Du warst doch da? Sag dem Anbieter Bescheid, er kann es bis 48 Stunden nach dem Ende zurücknehmen.',
  },
  {
    id: 'plaetze',
    q: 'Wie viele Plätze kann ich sichern?',
    a: 'Pro Angebot hast du einen Code. Darin kannst du mehrere Plätze sichern, so viele, wie der Anbieter pro Person erlaubt.',
  },
  {
    id: 'staedte',
    q: 'In welchen Städten gibt es Angebote?',
    a: 'Wir starten in Münster und Köln. Die Stadt wechselst du oben in „Entdecken“. Neue Städte und Anbieter kommen nach und nach dazu.',
  },
  {
    id: 'neue-angebote',
    q: 'Wie erfahre ich von neuen Angeboten?',
    a: 'Wähl im Profil aus, was dich interessiert, und schalte unter Einstellungen „Neue Angebote“ ein.',
  },
  {
    id: 'konto-loeschen',
    q: 'Wie lösche ich mein Konto?',
    a: 'Unter Profil → Einstellungen → Konto löschen. Aktive Codes werden dabei storniert, dein Name, dein Profilbild und deine Favoriten gelöscht.',
  },
  {
    id: 'unternehmen',
    q: 'Ich habe ein Unternehmen. Wie mache ich mit?',
    a: 'Registriere deinen Standort auf unserer Website für Unternehmen. Nach der Freischaltung stellst du dort deine Angebote ein.',
  },
];

const en: readonly FaqItem[] = [
  {
    id: 'app',
    q: 'How does the app work?',
    a: 'Local businesses offer last-minute spots at a special price, for example cooking classes, yoga or culture. You grab a spot with a code and just go.',
  },
  {
    id: 'angebot-sichern',
    q: 'How do I get an offer?',
    a: 'Open the offer and tap “Get code”. The code then appears under “My Bookings”. You need an account with your first and last name so the business can find you on its guest list.',
  },
  {
    id: 'einloesen',
    q: 'How do I redeem my code?',
    a: 'Show the QR code or the short code from “My Bookings” on site. For fixed dates this works from one hour before the start, for offers with a time span during that span.',
  },
  {
    id: 'kosten',
    q: 'Does the app cost anything?',
    a: 'No. There is no subscription and no fee. You only pay the discounted price of the offer.',
  },
  {
    id: 'stornieren',
    q: 'Can I cancel a code?',
    a: 'Yes, under “My Bookings”. For fixed dates you can cancel until the deadline shortly before the start, shown with your code. Offers with a time span can be cancelled any time as long as the code has not been redeemed. Your spot becomes free again.',
  },
  {
    id: 'nicht-erschienen',
    q: "What happens if I don't show up?",
    a: "For fixed dates the business marks you as a no-show. If that happens more often, you can't get codes for a while. So better cancel in time and someone else gets the spot. You were there after all? Tell the business, they can take it back up to 48 hours after the end.",
  },
  {
    id: 'plaetze',
    q: 'How many spots can I get?',
    a: 'You have one code per offer. It can hold several spots, as many as the business allows per person.',
  },
  {
    id: 'staedte',
    q: 'Which cities have offers?',
    a: 'We are starting in Münster and Cologne. You can switch the city at the top of “Discover”. New cities and businesses are added over time.',
  },
  {
    id: 'neue-angebote',
    q: 'How do I hear about new offers?',
    a: 'Pick what you are into in your profile and switch on “New offers” under settings.',
  },
  {
    id: 'konto-loeschen',
    q: 'How do I delete my account?',
    a: 'Go to Profile → Settings → Delete account. Active codes are cancelled and your name, profile picture and favourites are deleted.',
  },
  {
    id: 'unternehmen',
    q: 'I own a business. How can I join?',
    a: 'Register your location on our website for businesses. Once approved, you can post your offers there.',
  },
];

/**
 * Häufige Fragen für die App. Dieselben Texte liest der KI-Assistent, deshalb danach
 * `pnpm support:knowledge` ausführen. Ohne Namen der App, damit eine Umbenennung hier nichts ändert.
 */
export const SUPPORT_FAQ: Record<Locale, readonly FaqItem[]> = { de, en };
