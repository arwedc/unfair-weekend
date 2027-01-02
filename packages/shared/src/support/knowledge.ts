/** Ein Abschnitt Wissen für den KI-Assistenten. */
export interface SupportArticle {
  id: string;
  title: string;
  text: string;
}

/**
 * Was der KI-Assistent über die häufigen Fragen hinaus wissen muss.
 *
 * - Nur Deutsch: Lesen tut es nur die KI, und sie antwortet in der Sprache des Gastes. Wie Knöpfe auf
 *   Englisch heißen, steht in SUPPORT_TERMS.
 * - Keine Zahlen, die sich im Admin-Bereich ändern lassen. Sie kommen bei jeder Frage frisch aus der
 *   Datenbank („die Regeln“ in den Daten).
 * - Nur, was wirklich so ist. Ändert sich ein Ablauf in App oder Datenbank, muss er auch hier stimmen.
 *
 * Nach jeder Änderung `pnpm support:knowledge` ausführen, siehe docs/SUPPORT.md.
 */
export const SUPPORT_ARTICLES: readonly SupportArticle[] = [
  {
    id: 'buchungen',
    title: 'Buchung und Code finden',
    text: 'Unten auf „Buchungen“ tippen, dann auf die Buchung. Dort stehen QR-Code, Kurzcode, Zeit und Ort, dazu „Route“, „Zum Angebot“ und „Stornieren“. Ohne Internet zeigt die App die aktiven Codes, die sie zuletzt geladen hat. Vorzeigen kann man sie trotzdem, geprüft wird erst beim Einlösen.',
  },
  {
    id: 'vor-ort',
    title: 'Vor Ort einlösen',
    text: `Der Gast zeigt QR-Code oder Kurzcode, der Anbieter scannt oder tippt ihn ein. Ein Code gilt für alle seine Plätze zusammen und nur einmal. Termine: ab einer Stunde vor Beginn bis zum Ende. Zeiträume: vom Beginn bis zum Ende des Zeitraums.
Nimmt der Anbieter einen Code nicht an, ist es meist zu früh oder schon vorbei, oder der Code ist storniert, schon eingelöst oder gehört zu einem anderen Standort. Lässt er sich nur nicht scannen, hilft der Kurzcode. Auf der Teilnehmerliste des Anbieters steht der Gast auch.
War jemand da, aber der Code wurde nicht eingelöst, kann der Anbieter das bis zum Ende nachholen. Danach läuft der Code ab, ohne Nachteil. Nur bewerten geht dann nicht.
Ob man zu spät noch mitmachen darf, entscheidet der Anbieter.`,
  },
  {
    id: 'stornieren',
    title: 'Stornieren',
    text: `Buchung öffnen, „Stornieren“, dann „Ja, stornieren“. Das kann nur der Gast selbst. Es kostet nichts, zählt nicht als Nichterscheinen und lässt sich nicht rückgängig machen. Termine: bis zur Frist vor Beginn. Zeiträume: bis zum Ende, solange der Code nicht eingelöst ist. Es geht nur der ganze Code, nicht einzelne Plätze.
Ist die Frist vorbei, geht es nicht mehr. Dann am besten beim Anbieter anrufen und Bescheid sagen. Ob er „nicht erschienen“ einträgt, entscheidet er.`,
  },
  {
    id: 'aendern',
    title: 'Plätze oder Termin ändern',
    text: 'Eine Buchung lässt sich nicht ändern. Mehr oder weniger Plätze gibt es nur so: stornieren und einen neuen Code holen, solange beides noch geht. Dazwischen kann jemand anderes den Platz nehmen. Der neue Code zählt wieder für die Höchstzahl in 24 Stunden.',
  },
  {
    id: 'kein-code',
    title: '„Code holen“ klappt nicht',
    text: 'Mögliche Gründe: Das Angebot ist ausgebucht, abgesagt oder vorbei, oder der Termin hat schon begonnen. Es gibt schon einen aktiven Code für dieses Angebot. Es sind mehr Plätze gewählt, als pro Person erlaubt sind. Die Höchstzahl aktiver Codes oder die Höchstzahl in 24 Stunden ist erreicht, stornierte Codes zählen bei der zweiten mit. Im Profil fehlt der Vor- oder Nachname. Das Konto ist gesperrt. Storniert jemand, ist der Platz sofort wieder zu haben, es lohnt sich also, später noch einmal nachzusehen.',
  },
  {
    id: 'sperre',
    title: 'Nicht erschienen und Sperre',
    text: `Das gibt es nur bei Terminen, nie bei Zeiträumen. Trägt ein Anbieter „nicht erschienen“ ein, zählt das. Ist die Zahl aus den Regeln erreicht, kann der Gast für die dort genannten Tage keine neuen Codes holen. Danach geht es von selbst wieder. Der Zähler beginnt mit der Sperre von vorn, deshalb steht er währenddessen auf null. Schon geholte Codes bleiben gültig, und stöbern geht weiter.
Stimmt „nicht erschienen“ nicht, hilft zuerst der Anbieter: Er kann es bis 48 Stunden nach dem Ende zurücknehmen. Hing die Sperre daran, fällt sie weg. Kommt man so nicht weiter, prüft es das Team.
Hat das Team gesperrt (steht in den Daten), ist der Grund hier nicht zu sehen. Fragen dazu beantwortet nur das Team.`,
  },
  {
    id: 'absage',
    title: 'Der Anbieter sagt ab',
    text: 'Der Code wird von selbst storniert, der Gast muss nichts tun. Es zählt nicht als Nichterscheinen. Sind Benachrichtigungen an, kommt eine Nachricht. Den Grund kennt der Assistent nicht.',
  },
  {
    id: 'bezahlen',
    title: 'Bezahlen',
    text: `Wie bezahlt wird, steht in den Regeln.
Vor Ort: direkt beim Anbieter, und zwar den Preis aus dem Angebot. Die App nimmt kein Geld an. Welche Zahlungsarten es gibt, weiß nur der Anbieter, auch eine Rechnung kommt von ihm. Verlangt er mehr als den angezeigten Preis, ist das ein Fall für das Team.
In der App: beim Buchen über Stripe. Wer rechtzeitig storniert, bekommt den vollen Betrag von selbst zurück, ebenso wenn der Anbieter absagt. Nach der Frist und bei Nichterscheinen gibt es nichts zurück. Fragen zu einer bestimmten Zahlung beantwortet das Team.`,
  },
  {
    id: 'anbieter',
    title: 'Fragen, die nur der Anbieter beantworten kann',
    text: 'Ablauf, Kleidung, Zutaten und Allergien, Barrierefreiheit, Parken, Kinder, Hunde, späteres Kommen: Das weiß nur der Anbieter. Seine Seite öffnet sich in der Buchung über „Zum Angebot“. Dort stehen „Anrufen“ und „Web“, falls er sie angegeben hat, und „Route“.',
  },
  {
    id: 'andere',
    title: 'Andere mitnehmen oder den Code weitergeben',
    text: 'Für Begleitung wählt man beim Holen gleich mehrere Plätze. Auf der Teilnehmerliste steht der Name des Kontos. Ob jemand anderes statt des Gastes kommen darf, entscheidet der Anbieter. Verkaufen darf man Codes nicht.',
  },
  {
    id: 'bewerten',
    title: 'Bewerten',
    text: 'Geht, sobald ein Code eingelöst ist: die vergangene Buchung öffnen, „Jetzt bewerten“. Jeder Ort einmal, 1 bis 5 Sterne, Text freiwillig. Zu sehen sind Vorname und erster Buchstabe des Nachnamens. Ändern oder löschen lässt sich eine Bewertung in der App nicht, dafür ist das Team da.',
  },
  {
    id: 'melden',
    title: 'Etwas melden',
    text: 'Eine Bewertung: die Flagge daneben antippen. Für einen selbst ist sie dann sofort weg, für alle erst, wenn ein Mensch sie geprüft hat. Ein Angebot: „Angebot melden“ unten auf seiner Seite. Beides geht auch hier über das Team.',
  },
  {
    id: 'konto',
    title: 'Konto und Profil',
    text: 'Name: im Profil „Profil bearbeiten“. Profilbild: im Profil antippen, nur man selbst sieht es. Interessen: im Profil „Das interessiert mich“. Sprache und „Abmelden“: Profil, „Einstellungen“. Passwort ändern: abmelden, dann bei der Anmeldung „Passwort vergessen?“. Wer sich mit Apple oder Google anmeldet, hat hier kein Passwort. Die E-Mail-Adresse lässt sich in der App nicht ändern, dafür ist das Team da. Jede Person hat ein Konto und ist mindestens 16.',
  },
  {
    id: 'benachrichtigungen',
    title: 'Benachrichtigungen',
    text: 'Einschalten und ausschalten: Profil, „Einstellungen“, „Benachrichtigungen“. Vor Terminen kommt eine Erinnerung. Kommt gar nichts an, sind Mitteilungen für die App meist in den Einstellungen des Handys ausgeschaltet.',
  },
  {
    id: 'favoriten',
    title: 'Favoriten und Mitgliedschaft',
    text: 'Mit dem Herz merkt man sich Anbieter, die Liste steht im Profil unter „Favoriten“. Die Mitgliedschaft ist kostenlos. Jedes eingelöste Angebot zählt als Erlebnis, nach und nach steigt man eine Stufe auf. Einen Rabatt gibt es dafür nicht.',
  },
  {
    id: 'gibt-es-nicht',
    title: 'Gibt es nicht',
    text: 'Geschenkkarten, Gutscheine über einen Betrag, Guthaben, Punkte, eine Warteliste für ausgebuchte Angebote und Plätze ohne Code.',
  },
  {
    id: 'technik',
    title: 'Etwas lädt nicht',
    text: 'Internet prüfen, App schließen und neu öffnen, im App Store oder bei Google Play nach einer neuen Version sehen. Bleibt es dabei, hilft das Team. Gut zu wissen ist dann: welches Handy, was genau passiert und seit wann.',
  },
  {
    id: 'assistent',
    title: 'Über den KI-Assistenten und Daten',
    text: 'Der Assistent sieht die Nachrichten dieses Gesprächs, die letzten zehn Buchungen (Titel, Anbieter, Adresse, Zeiten, Plätze, Status), das Nichterscheinen und eine Sperre. Er sieht nicht: Name, E-Mail-Adresse, QR-Code, Kurzcode. Dahinter steht Mistral Small 4, ein KI-Modell von Mistral AI aus Frankreich. Es läuft in Rechenzentren in Europa: in der EU und in EFTA-Ländern wie Norwegen und der Schweiz. Mistral bewahrt Fragen und Antworten 30 Tage auf, um Missbrauch zu erkennen, und trainiert damit keine Modelle. Die Zustimmung widerrufen und Gespräche löschen kann der Gast selbst, hier im Chat. Auskunft und alles Weitere zum Datenschutz beantwortet das Team. Die Datenschutzerklärung steht im Profil unter „Rechtliches“.',
  },
];

/**
 * So heißen Knöpfe und Seiten in der App, Deutsch und Englisch. Ein Test in tooling/db vergleicht sie
 * mit den Texten der App. Steht ein Name in Anführungszeichen im Wissen, gehört er hier hinein.
 */
export const SUPPORT_TERMS = [
  ['Entdecken', 'Discover'],
  ['Karte', 'Map'],
  ['Buchungen', 'Bookings'],
  ['Meine Buchungen', 'My Bookings'],
  ['Profil', 'Profile'],
  ['Code holen', 'Get code'],
  ['Stornieren', 'Cancel booking'],
  ['Ja, stornieren', 'Yes, cancel'],
  ['Route', 'Directions'],
  ['Zum Angebot', 'View offer'],
  ['Anrufen', 'Call'],
  ['Web', 'Website'],
  ['Jetzt bewerten', 'Rate now'],
  ['Angebot melden', 'Report offer'],
  ['Profil bearbeiten', 'Edit profile'],
  ['Das interessiert mich', "What I'm into"],
  ['Favoriten', 'Favourites'],
  ['Mitgliedschaft', 'Membership'],
  ['Einstellungen', 'Settings'],
  ['Benachrichtigungen', 'Notifications'],
  ['Sprache', 'Language'],
  ['Abmelden', 'Sign out'],
  ['Passwort vergessen?', 'Forgot password?'],
  ['Konto löschen', 'Delete account'],
  ['Rechtliches', 'Legal'],
  ['Nicht erschienen', 'No-show'],
] as const satisfies readonly (readonly [de: string, en: string])[];
