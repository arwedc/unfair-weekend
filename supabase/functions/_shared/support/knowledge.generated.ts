// Erzeugt mit `pnpm support:knowledge` aus packages/shared/src/support. Nicht von Hand ändern.

export const TOPICS = [
  'stornieren',
  'einloesen',
  'sperre',
  'buchen',
  'bezahlen',
  'anbieter',
  'konto',
  'benachrichtigungen',
  'bewertungen',
  'beschwerde',
  'datenschutz',
  'technik',
  'sonstiges',
] as const;

export const BUTTONS = [
  'buchung',
  'buchungen',
  'entdecken',
  'favoriten',
  'profil',
  'einstellungen',
  'rechtliches',
] as const;

export const KNOWLEDGE = `# Häufige Fragen (so stehen sie in der App)

## Wie funktioniert die App?
Lokale Anbieter stellen hier kurzfristig Plätze zum Sonderpreis ein, zum Beispiel Kochkurse, Yoga oder Kultur. Du sicherst dir einen Platz per Code und gehst einfach hin.

## Wie sichere ich mir ein Angebot?
Öffne das Angebot und tippe auf „Code holen“. Danach liegt der Code unter „Meine Buchungen“. Du brauchst dafür ein Konto mit Vor- und Nachnamen, damit der Anbieter dich auf seiner Teilnehmerliste findet.

## Wie löse ich meinen Code ein?
Zeig vor Ort den QR-Code oder den Kurzcode aus „Meine Buchungen“. Bei festen Terminen geht das ab einer Stunde vor Beginn, bei Angeboten mit Zeitraum während des Zeitraums.

## Kostet mich die App etwas?
Nein. Es gibt kein Abo und keine Gebühren. Du zahlst nur den vergünstigten Preis für das Angebot.

## Kann ich einen Code stornieren?
Ja, unter „Meine Buchungen“. Bei festen Terminen geht das bis zur Stornofrist kurz vor Beginn, sie steht bei deinem Code. Angebote mit Zeitraum kannst du jederzeit stornieren, solange der Code nicht eingelöst ist. Dein Platz wird dann wieder frei.

## Was passiert, wenn ich nicht hingehe?
Bei festen Terminen markiert der Anbieter dich dann als nicht erschienen. Passiert das öfter, kannst du für eine Weile keine Codes holen. Storniere deshalb lieber rechtzeitig, dann bekommt jemand anderes den Platz. Du warst doch da? Sag dem Anbieter Bescheid, er kann es bis 48 Stunden nach dem Ende zurücknehmen.

## Wie viele Plätze kann ich sichern?
Pro Angebot hast du einen Code. Darin kannst du mehrere Plätze sichern, so viele, wie der Anbieter pro Person erlaubt.

## In welchen Städten gibt es Angebote?
Wir starten in Münster und Köln. Die Stadt wechselst du oben in „Entdecken“. Neue Städte und Anbieter kommen nach und nach dazu.

## Wie erfahre ich von neuen Angeboten?
Wähl im Profil aus, was dich interessiert, und schalte unter Einstellungen „Neue Angebote“ ein.

## Wie lösche ich mein Konto?
Unter Profil → Einstellungen → Konto löschen. Aktive Codes werden dabei storniert, dein Name, dein Profilbild und deine Favoriten gelöscht.

## Ich habe ein Unternehmen. Wie mache ich mit?
Registriere deinen Standort auf unserer Website für Unternehmen. Nach der Freischaltung stellst du dort deine Angebote ein.

# Weiteres Wissen

## Buchung und Code finden
Unten auf „Buchungen“ tippen, dann auf die Buchung. Dort stehen QR-Code, Kurzcode, Zeit und Ort, dazu „Route“, „Zum Angebot“ und „Stornieren“. Ohne Internet zeigt die App die aktiven Codes, die sie zuletzt geladen hat. Vorzeigen kann man sie trotzdem, geprüft wird erst beim Einlösen.

## Vor Ort einlösen
Der Gast zeigt QR-Code oder Kurzcode, der Anbieter scannt oder tippt ihn ein. Ein Code gilt für alle seine Plätze zusammen und nur einmal. Termine: ab einer Stunde vor Beginn bis zum Ende. Zeiträume: vom Beginn bis zum Ende des Zeitraums.
Nimmt der Anbieter einen Code nicht an, ist es meist zu früh oder schon vorbei, oder der Code ist storniert, schon eingelöst oder gehört zu einem anderen Standort. Lässt er sich nur nicht scannen, hilft der Kurzcode. Auf der Teilnehmerliste des Anbieters steht der Gast auch.
War jemand da, aber der Code wurde nicht eingelöst, kann der Anbieter das bis zum Ende nachholen. Danach läuft der Code ab, ohne Nachteil. Nur bewerten geht dann nicht.
Ob man zu spät noch mitmachen darf, entscheidet der Anbieter.

## Stornieren
Buchung öffnen, „Stornieren“, dann „Ja, stornieren“. Das kann nur der Gast selbst. Es kostet nichts, zählt nicht als Nichterscheinen und lässt sich nicht rückgängig machen. Termine: bis zur Frist vor Beginn. Zeiträume: bis zum Ende, solange der Code nicht eingelöst ist. Es geht nur der ganze Code, nicht einzelne Plätze.
Ist die Frist vorbei, geht es nicht mehr. Dann am besten beim Anbieter anrufen und Bescheid sagen. Ob er „nicht erschienen“ einträgt, entscheidet er.

## Plätze oder Termin ändern
Eine Buchung lässt sich nicht ändern. Mehr oder weniger Plätze gibt es nur so: stornieren und einen neuen Code holen, solange beides noch geht. Dazwischen kann jemand anderes den Platz nehmen. Der neue Code zählt wieder für die Höchstzahl in 24 Stunden.

## „Code holen“ klappt nicht
Mögliche Gründe: Das Angebot ist ausgebucht, abgesagt oder vorbei, oder der Termin hat schon begonnen. Es gibt schon einen aktiven Code für dieses Angebot. Es sind mehr Plätze gewählt, als pro Person erlaubt sind. Die Höchstzahl aktiver Codes oder die Höchstzahl in 24 Stunden ist erreicht, stornierte Codes zählen bei der zweiten mit. Im Profil fehlt der Vor- oder Nachname. Das Konto ist gesperrt. Storniert jemand, ist der Platz sofort wieder zu haben, es lohnt sich also, später noch einmal nachzusehen.

## Nicht erschienen und Sperre
Das gibt es nur bei Terminen, nie bei Zeiträumen. Trägt ein Anbieter „nicht erschienen“ ein, zählt das. Ist die Zahl aus den Regeln erreicht, kann der Gast für die dort genannten Tage keine neuen Codes holen. Danach geht es von selbst wieder. Der Zähler beginnt mit der Sperre von vorn, deshalb steht er währenddessen auf null. Schon geholte Codes bleiben gültig, und stöbern geht weiter.
Stimmt „nicht erschienen“ nicht, hilft zuerst der Anbieter: Er kann es bis 48 Stunden nach dem Ende zurücknehmen. Hing die Sperre daran, fällt sie weg. Kommt man so nicht weiter, prüft es das Team.
Hat das Team gesperrt (steht in den Daten), ist der Grund hier nicht zu sehen. Fragen dazu beantwortet nur das Team.

## Der Anbieter sagt ab
Der Code wird von selbst storniert, der Gast muss nichts tun. Es zählt nicht als Nichterscheinen. Sind Benachrichtigungen an, kommt eine Nachricht. Den Grund kennt der Assistent nicht.

## Bezahlen
Wie bezahlt wird, steht in den Regeln.
Vor Ort: direkt beim Anbieter, und zwar den Preis aus dem Angebot. Die App nimmt kein Geld an. Welche Zahlungsarten es gibt, weiß nur der Anbieter, auch eine Rechnung kommt von ihm. Verlangt er mehr als den angezeigten Preis, ist das ein Fall für das Team.
In der App: beim Buchen über Stripe. Wer rechtzeitig storniert, bekommt den vollen Betrag von selbst zurück, ebenso wenn der Anbieter absagt. Nach der Frist und bei Nichterscheinen gibt es nichts zurück. Fragen zu einer bestimmten Zahlung beantwortet das Team.

## Fragen, die nur der Anbieter beantworten kann
Ablauf, Kleidung, Zutaten und Allergien, Barrierefreiheit, Parken, Kinder, Hunde, späteres Kommen: Das weiß nur der Anbieter. Seine Seite öffnet sich in der Buchung über „Zum Angebot“. Dort stehen „Anrufen“ und „Web“, falls er sie angegeben hat, und „Route“.

## Andere mitnehmen oder den Code weitergeben
Für Begleitung wählt man beim Holen gleich mehrere Plätze. Auf der Teilnehmerliste steht der Name des Kontos. Ob jemand anderes statt des Gastes kommen darf, entscheidet der Anbieter. Verkaufen darf man Codes nicht.

## Bewerten
Geht, sobald ein Code eingelöst ist: die vergangene Buchung öffnen, „Jetzt bewerten“. Jeder Ort einmal, 1 bis 5 Sterne, Text freiwillig. Zu sehen sind Vorname und erster Buchstabe des Nachnamens. Ändern oder löschen lässt sich eine Bewertung in der App nicht, dafür ist das Team da.

## Etwas melden
Eine Bewertung: die Flagge daneben antippen. Für einen selbst ist sie dann sofort weg, für alle erst, wenn ein Mensch sie geprüft hat. Ein Angebot: „Angebot melden“ unten auf seiner Seite. Beides geht auch hier über das Team.

## Konto und Profil
Name: im Profil „Profil bearbeiten“. Profilbild: im Profil antippen, nur man selbst sieht es. Interessen: im Profil „Das interessiert mich“. Sprache und „Abmelden“: Profil, „Einstellungen“. Passwort ändern: abmelden, dann bei der Anmeldung „Passwort vergessen?“. Wer sich mit Apple oder Google anmeldet, hat hier kein Passwort. Die E-Mail-Adresse lässt sich in der App nicht ändern, dafür ist das Team da. Jede Person hat ein Konto und ist mindestens 16.

## Benachrichtigungen
Einschalten und ausschalten: Profil, „Einstellungen“, „Benachrichtigungen“. Vor Terminen kommt eine Erinnerung. Kommt gar nichts an, sind Mitteilungen für die App meist in den Einstellungen des Handys ausgeschaltet.

## Favoriten und Mitgliedschaft
Mit dem Herz merkt man sich Anbieter, die Liste steht im Profil unter „Favoriten“. Die Mitgliedschaft ist kostenlos. Jedes eingelöste Angebot zählt als Erlebnis, nach und nach steigt man eine Stufe auf. Einen Rabatt gibt es dafür nicht.

## Gibt es nicht
Geschenkkarten, Gutscheine über einen Betrag, Guthaben, Punkte, eine Warteliste für ausgebuchte Angebote und Plätze ohne Code.

## Etwas lädt nicht
Internet prüfen, App schließen und neu öffnen, im App Store oder bei Google Play nach einer neuen Version sehen. Bleibt es dabei, hilft das Team. Gut zu wissen ist dann: welches Handy, was genau passiert und seit wann.

## Über den KI-Assistenten und Daten
Der Assistent sieht die Nachrichten dieses Gesprächs, die letzten zehn Buchungen (Titel, Anbieter, Adresse, Zeiten, Plätze, Status), das Nichterscheinen und eine Sperre. Er sieht nicht: Name, E-Mail-Adresse, QR-Code, Kurzcode. Dahinter steht Mistral Small 4, ein KI-Modell von Mistral AI aus Frankreich. Es läuft in Rechenzentren in Europa: in der EU und in EFTA-Ländern wie Norwegen und der Schweiz. Mistral bewahrt Fragen und Antworten 30 Tage auf, um Missbrauch zu erkennen, und trainiert damit keine Modelle. Die Zustimmung widerrufen und Gespräche löschen kann der Gast selbst, hier im Chat. Auskunft und alles Weitere zum Datenschutz beantwortet das Team. Die Datenschutzerklärung steht im Profil unter „Rechtliches“.

# So heißt es in der App: Deutsch = Englisch

Entdecken = Discover
Karte = Map
Buchungen = Bookings
Meine Buchungen = My Bookings
Profil = Profile
Code holen = Get code
Stornieren = Cancel booking
Ja, stornieren = Yes, cancel
Route = Directions
Zum Angebot = View offer
Anrufen = Call
Web = Website
Jetzt bewerten = Rate now
Angebot melden = Report offer
Profil bearbeiten = Edit profile
Das interessiert mich = What I'm into
Favoriten = Favourites
Mitgliedschaft = Membership
Einstellungen = Settings
Benachrichtigungen = Notifications
Sprache = Language
Abmelden = Sign out
Passwort vergessen? = Forgot password?
Konto löschen = Delete account
Rechtliches = Legal
Nicht erschienen = No-show`;
