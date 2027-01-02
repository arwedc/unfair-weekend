import { LEGAL_RULES, type LegalFacts } from './facts';
import type { LegalPage, LegalText } from './types';

/**
 * Rechtstexte auf Deutsch. Diese Fassung gilt, `texts.en.ts` ist die Übersetzung mit demselben
 * Aufbau (ein Test prüft das). Jeder Satz über Daten muss zu dem passen, was App, Website und
 * Datenbank wirklich tun: Wer dort etwas ändert, ändert es auch hier.
 */
const rules = LEGAL_RULES;

const imprint = (f: LegalFacts): LegalText => ({
  title: 'Impressum',
  sections: [
    {
      id: 'anbieter',
      title: 'Anbieter',
      blocks: [
        {
          facts: [
            { label: 'Firma', value: f.name },
            { label: 'Anschrift', value: f.address },
            { label: 'Vertreten durch', value: f.representatives },
            { label: 'E-Mail', value: f.email },
            ...(f.phone ? [{ label: 'Telefon', value: f.phone }] : []),
            { label: 'Registereintrag', value: f.register },
            ...(f.vatId ? [{ label: 'Umsatzsteuer-ID', value: f.vatId }] : []),
          ],
        },
        'Das Impressum gilt für die Hereinspaziert-App und für diese Website.',
      ],
    },
    {
      id: 'kontakt',
      title: 'Kontakt für Nutzer und Behörden',
      blocks: [
        `Schreib uns an ${f.email}. Das ist auch die zentrale Kontaktstelle nach Artikel 11 und 12 des Gesetzes über digitale Dienste (DSA), für alle, die Hereinspaziert nutzen, genauso wie für Behörden. Deine Nachricht liest ein Mensch. Wir antworten auf Deutsch und Englisch.`,
      ],
    },
    {
      id: 'melden',
      title: 'Rechtswidrige Inhalte melden',
      blocks: [
        'Angebote und Bilder stammen von den Partnern, Bewertungen von Gästen. Findest du etwas, das gegen Gesetze verstößt, sag uns bitte Bescheid. Eine Bewertung meldest du in der App über die Flagge daneben.',
        `Alles andere meldest du per E-Mail an ${f.email}. Schreib dazu:`,
        [
          'worum es geht und wo es steht, zum Beispiel den Namen des Angebots',
          'warum du es für rechtswidrig hältst',
          'deinen Namen und deine E-Mail-Adresse',
          'dass deine Angaben nach bestem Wissen richtig und vollständig sind',
        ],
        'Du bekommst eine Bestätigung. Danach prüft ein Mensch den Fall. Wir schreiben dir, wie wir entschieden haben und was du dagegen tun kannst.',
      ],
    },
    {
      id: 'streitbeilegung',
      title: 'Streitbeilegung',
      blocks: [
        'Wir nehmen nicht an Verfahren vor einer Verbraucherschlichtungsstelle teil und sind dazu auch nicht verpflichtet.',
      ],
    },
    {
      id: 'quellen',
      title: 'Karten',
      blocks: [
        'Karte in der App: OpenFreeMap, © OpenMapTiles, Daten von OpenStreetMap. Die Lage der Orte ermitteln wir mit Daten von OpenStreetMap, © OpenStreetMap-Mitwirkende.',
      ],
    },
  ],
});

const privacy = (f: LegalFacts): LegalText => ({
  title: 'Datenschutzerklärung',
  intro:
    'Hier steht, welche Daten wir verarbeiten, wenn du die Hereinspaziert-App oder unsere Website nutzt, wofür wir sie brauchen und was du bestimmen kannst.',
  sections: [
    {
      id: 'kurz',
      title: 'Das Wichtigste in Kürze',
      blocks: [
        [
          'Angebote ansehen kannst du ohne Konto.',
          'Wir zeigen keine Werbung, verkaufen keine Daten und verfolgen dich nicht über andere Apps oder Websites.',
          'Partner sehen von dir nur den Vornamen, den ersten Buchstaben des Nachnamens, die Plätze und den Code. Deine E-Mail-Adresse sehen sie nicht.',
          'Dein Standort bleibt auf deinem Handy.',
          'Dein Konto kannst du jederzeit selbst löschen: [So geht es](konto-loeschen).',
        ],
      ],
    },
    {
      id: 'verantwortlich',
      title: 'Wer verantwortlich ist',
      blocks: [
        `Verantwortlich ist ${f.name}, ${f.address.replace('\n', ', ')}. Mit allen Fragen zum Datenschutz erreichst du uns unter ${f.email}. Mehr über uns steht im [Impressum](impressum).`,
      ],
    },
    {
      id: 'aufruf',
      title: 'Wenn du App oder Website öffnest',
      blocks: [
        'Damit Inhalte bei dir ankommen, überträgt dein Gerät technische Angaben: IP-Adresse, Zeitpunkt, aufgerufene Adresse und Angaben zu Gerät und Browser. Unsere Dienstleister halten sie in Protokollen fest, damit sich Störungen und Angriffe erkennen lassen. Nach spätestens 30 Tagen werden die Protokolle gelöscht.',
        'Grundlage ist unser berechtigtes Interesse an einem sicheren Betrieb (Art. 6 Abs. 1 Buchst. f DSGVO).',
      ],
    },
    {
      id: 'konto',
      title: 'Dein Konto',
      blocks: [
        'Um Codes zu holen, brauchst du ein Konto. Dafür speichern wir:',
        [
          'Vorname, Nachname und E-Mail-Adresse',
          'dein Passwort, aber nur als Prüfsumme, aus der es sich nicht zurückrechnen lässt',
          'freiwillig: was dich interessiert und ein Profilbild',
        ],
        'Meldest du dich mit Google oder Apple an, bekommen wir von dort deinen Namen, deine E-Mail-Adresse und eine Kennung, von Google auch einen Link zu deinem Profilbild. Dein Passwort erfahren wir nicht. Bei Apple kannst du deine E-Mail-Adresse verbergen.',
        'Wir brauchen die Angaben, um dir das Konto bereitzustellen (Art. 6 Abs. 1 Buchst. b DSGVO). Freiwillige Angaben kannst du in der App jederzeit ändern oder entfernen.',
      ],
    },
    {
      id: 'codes',
      title: 'Codes, Einlösen und Nichterscheinen',
      blocks: [
        'Holst du einen Code, speichern wir das Angebot, die Plätze, den Zeitpunkt und was daraus wird: eingelöst, storniert, abgelaufen oder nicht erschienen. Der Partner sieht in seiner Gästeliste deinen Vornamen, den ersten Buchstaben deines Nachnamens, die Plätze, den Code und seinen Stand.',
        `Erscheinst du ${rules.no_show_limit}-mal nicht, ohne vorher zu stornieren, kannst du ${rules.block_days} Tage lang keine neuen Codes holen. Diese Sperre setzt das System automatisch, damit keine Plätze leer bleiben. War es ein Irrtum, kann der Partner den Eintrag zurücknehmen, oder du schreibst uns. Dann prüft ein Mensch deinen Fall.`,
        'Grundlage ist unser Vertrag mit dir (Art. 6 Abs. 1 Buchst. b DSGVO), für die Sperre auch unser berechtigtes Interesse, Missbrauch zu verhindern (Buchst. f).',
      ],
    },
    {
      id: 'push',
      title: 'Favoriten und Push-Nachrichten',
      blocks: [
        'Speicherst du Angebote, Orte oder Kategorien als Favoriten, merken wir uns das zu deinem Konto.',
        'Erlaubst du Push-Nachrichten, speichern wir eine Kennung deines Geräts, die Sprache der App und die Stadt, die du in der App gewählt hast. Die Nachrichten laufen über den Dienst Expo zu Apple oder Google.',
        'Es gibt zwei Arten, die du getrennt ein- und ausschaltest:',
        {
          facts: [
            {
              label: 'Meine Buchungen',
              value:
                'Wir erinnern dich an Termine und ablaufende Codes und sagen dir Bescheid, wenn ein Termin ausfällt.',
            },
            {
              label: 'Neue Angebote',
              value:
                'Wir schreiben dir, wenn es bei deinen Lieblingsorten oder zu deinen Interessen etwas Neues gibt. Das ist Werbung und kommt nur, wenn du es eigens erlaubst. Den Zeitpunkt speichern wir als Nachweis.',
            },
          ],
        },
        'Grundlage ist deine Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO). Du kannst sie in der App unter Profil → Einstellungen jederzeit zurücknehmen. Sind beide Arten aus, löschen wir die Kennung.',
      ],
    },
    {
      id: 'bewertungen',
      title: 'Bewertungen und Meldungen',
      blocks: [
        'Nach dem Einlösen kannst du den Ort bewerten. Für alle sichtbar sind dann dein Vorname, der erste Buchstabe deines Nachnamens, das Angebot, die Sterne, dein Text und das Datum (Art. 6 Abs. 1 Buchst. b DSGVO).',
        'Meldest du eine Bewertung, speichern wir den Grund und deinen Text. Unser Team sieht dabei deine E-Mail-Adresse, um dir antworten zu können. Dazu sind wir gesetzlich verpflichtet (Art. 6 Abs. 1 Buchst. c DSGVO).',
      ],
    },
    {
      id: 'standort',
      title: 'Standort',
      blocks: [
        'Nur wenn du es erlaubst, fragt die App deinen Standort ab. Sie wählt damit deine Stadt, zeigt dich auf der Karte und berechnet Entfernungen. Das geschieht auf deinem Handy: Wir bekommen deinen Standort nicht und speichern ihn nicht. Die Erlaubnis nimmst du in den Einstellungen deines Handys zurück (Art. 6 Abs. 1 Buchst. a DSGVO).',
      ],
    },
    {
      id: 'karte',
      title: 'Karte',
      blocks: [
        'Die Karte lädt ihre Bilder von OpenFreeMap (Hyperknot Software Kft., Ungarn). Der Dienst bekommt dabei deine IP-Adresse und den Ausschnitt, den du ansiehst, aber nicht deinen Namen oder dein Konto. Er speichert IP-Adressen nach eigenen Angaben nur bei Fehlern und Angriffen, höchstens 30 Tage lang. Für die schnelle Auslieferung nutzt er Cloudflare (USA).',
        'Grundlage ist unser berechtigtes Interesse, dir zu zeigen, wo ein Angebot stattfindet (Art. 6 Abs. 1 Buchst. f DSGVO). Öffnest du von dort aus deine Karten-App, gelten deren Regeln.',
      ],
    },
    {
      id: 'statistik',
      title: 'Statistik',
      blocks: [
        'Wir zählen, wie oft Angebote angesehen und Codes geholt, storniert und eingelöst werden. Partner sehen davon nur Summen. Bist du angemeldet, merken wir uns bei einem Aufruf dein Konto, damit er nicht doppelt zählt. Nach 90 Tagen löschen wir diese Verbindung, dann bleibt nur die Zahl.',
        'Grundlage ist unser berechtigtes Interesse, Hereinspaziert zu verbessern und Partnern zu zeigen, was ihre Angebote bringen (Art. 6 Abs. 1 Buchst. f DSGVO).',
      ],
    },
    {
      id: 'partner',
      title: 'Wenn du einen Betrieb anmeldest',
      blocks: [
        'Für Partner speichern wir Name und E-Mail-Adresse der Person, die den Zugang anlegt. Beides sieht nur unser Team. Dazu kommen Angaben zum Betrieb: Name, Adresse, Beschreibung, Logo, Bilder und auf Wunsch Telefon und Website. Sie sind nach der Freischaltung für alle sichtbar.',
        'Um die Adresse auf der Karte zu finden, fragen wir Dienste, die mit OpenStreetMap arbeiten: Photon (komoot GmbH, Deutschland) und Nominatim (OpenStreetMap Foundation, Großbritannien). Sie bekommen nur die Adresse.',
        'Grundlage ist der Vertrag mit dir (Art. 6 Abs. 1 Buchst. b DSGVO).',
      ],
    },
    {
      id: 'warteliste',
      title: 'Warteliste',
      blocks: [
        'Vor dem Start kannst du dich auf unserer Website in die Schlange stellen. Deine E-Mail-Adresse nutzen wir nur für zwei Dinge: Wir bitten dich, sie zu bestätigen, und wir schreiben dir einmal zum Start. Außerdem speichern wir deine Stadt, die gewählte Figur, was dich interessiert, deine Sprache, wer dich eingeladen hat, wann du deine Adresse bestätigt hast und wann wir dir zum Start geschrieben haben. Für alle sichtbar sind nur deine Nummer, deine Figur, dein erstes Interesse und wie viele Leute du mitgebracht hast.',
        'Gegen Missbrauch merken wir uns einen Tag lang eine Prüfsumme deines Internetanschlusses und deiner E-Mail-Adresse. Die IP-Adresse selbst speichern wir dafür nicht. Den Schlüssel zu deinem Platz speichert dein Browser.',
        'Grundlage ist deine Einwilligung (Art. 6 Abs. 1 Buchst. a DSGVO). Du kannst die Schlange jederzeit verlassen, dann löschen wir deinen Eintrag sofort. Bestätigst du deine Adresse nicht, löschen wir ihn sieben Tage nach unserer letzten E-Mail dazu. Spätestens drei Monate nach dem Start löschen wir die ganze Liste.',
      ],
    },
    {
      id: 'emails',
      title: 'E-Mails',
      blocks: [
        `Wir schicken dir nur E-Mails, die zum Betrieb gehören: Codes für deine Anmeldung oder ein neues Passwort, Absagen von Terminen und Entscheidungen, die dich betreffen. Werbung ist nicht dabei. Verschickt werden sie über ${f.emailService}.`,
        'Grundlage ist der Vertrag mit dir (Art. 6 Abs. 1 Buchst. b DSGVO).',
      ],
    },
    {
      id: 'bots',
      title: 'Schutz vor Bots',
      blocks: [
        'Beim Anmelden, beim Registrieren und auf der Warteliste prüft der Dienst Turnstile (Cloudflare, Inc., USA), ob ein Mensch das Formular ausfüllt. Er wertet dafür technische Angaben aus, zum Beispiel IP-Adresse, Browser und Gerät.',
        'Grundlage ist unser berechtigtes Interesse, Konten vor automatischen Angriffen zu schützen (Art. 6 Abs. 1 Buchst. f DSGVO).',
      ],
    },
    {
      id: 'fehler',
      title: 'Fehlerberichte',
      blocks: [
        'Stürzt die App oder die Website ab, schickt sie einen Bericht an Sentry (Functional Software, Inc., USA): was passiert ist, welches Gerät, welches System und welche Version. Name, E-Mail-Adresse und Codes stehen nicht darin. Die Berichte liegen in Frankfurt am Main und werden nach spätestens 90 Tagen gelöscht.',
        'Grundlage ist unser berechtigtes Interesse, Fehler zu finden und zu beheben (Art. 6 Abs. 1 Buchst. f DSGVO).',
      ],
    },
    {
      id: 'speicher',
      title: 'Cookies und Speicher auf deinem Gerät',
      blocks: [
        'Wir legen nur ab, was für den Betrieb nötig ist (§ 25 Abs. 2 Nr. 2 TDDDG). Deshalb fragt dich auch kein Banner nach Cookies.',
        [
          'Website: Cookies für die Anmeldung („sb-…“, bis du dich abmeldest) und für deine Sprache („uw_locale“, ein Jahr)',
          'App: deine Anmeldung und deine aktiven Codes, beides verschlüsselt, dazu Sprache, Stadt und Einstellungen. Meldest du dich ab, löschen wir Anmeldung und Codes vom Gerät.',
        ],
      ],
    },
    {
      id: 'empfaenger',
      title: 'Wer Daten für uns verarbeitet',
      blocks: [
        'Diese Dienstleister arbeiten in unserem Auftrag und nach unseren Weisungen:',
        {
          facts: [
            {
              label: 'Supabase Pte. Ltd. (Singapur)',
              value: 'Datenbank, Anmeldung und Bilder, gespeichert in Frankfurt am Main',
            },
            { label: f.webHost, value: 'Auslieferung der Website' },
            { label: f.emailService, value: 'Versand von E-Mails' },
            { label: '650 Industries, Inc. (Expo, USA)', value: 'Versand von Push-Nachrichten' },
            { label: 'Cloudflare, Inc. (USA)', value: 'Schutz vor Bots' },
            { label: 'Functional Software, Inc. (Sentry, USA)', value: 'Fehlerberichte' },
          ],
        },
        'In eigener Verantwortung verarbeiten Daten: Apple und Google (Anmeldung, Push-Nachrichten, App-Stores), OpenFreeMap (Karte) und der Partner, bei dem du einen Code einlöst.',
      ],
    },
    {
      id: 'sicherheit',
      title: 'Wie wir Daten schützen',
      blocks: [
        'App und Website übertragen alle Daten verschlüsselt. In der Datenbank ist für jede Tabelle festgelegt, wer was sehen darf: Gäste nur das Eigene, Partner nur ihren Standort. Auf alles zugreifen kann nur unser Team.',
      ],
    },
    {
      id: 'ausland',
      title: 'Daten außerhalb der EU',
      blocks: [
        'Einige Dienstleister sitzen außerhalb der EU oder können von dort auf Daten zugreifen. Für Unternehmen in den USA, die nach dem EU-US Data Privacy Framework zertifiziert sind, gibt es einen Angemessenheitsbeschluss der EU-Kommission. In allen anderen Fällen sichern wir die Übermittlung mit den Standardvertragsklauseln der EU ab. Eine Kopie bekommst du auf Anfrage.',
      ],
    },
    {
      id: 'dauer',
      title: 'Wie lange wir Daten behalten',
      blocks: [
        [
          'Konto, Favoriten, Bewertungen und Profilbild: bis du dein Konto löschst',
          'Codes: Löschst du dein Konto, bleiben sie ohne Verbindung zu dir für die Statistik erhalten',
          'Verschickte Nachrichten: 30 Tage',
          'Welche Angebote du dir angesehen hast: 90 Tage',
          'Sicherungskopien: höchstens 30 Tage',
          'Deine E-Mails an uns: bis alles geklärt ist, höchstens drei Jahre',
        ],
        'Schreibt ein Gesetz vor, dass wir etwas länger aufheben müssen, gilt diese Frist.',
      ],
    },
    {
      id: 'rechte',
      title: 'Deine Rechte',
      blocks: [
        `Du kannst von uns verlangen, dass wir dir Auskunft über deine Daten geben, sie berichtigen, löschen, ihre Verarbeitung einschränken oder sie dir in einem gängigen Format geben (Art. 15 bis 20 DSGVO). Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen. Schreib uns dafür an ${f.email}.`,
        'Außerdem kannst du dich bei einer Datenschutzbehörde beschweren, zum Beispiel bei der [Landesbeauftragten für Datenschutz und Informationsfreiheit Nordrhein-Westfalen](https://www.ldi.nrw.de/beschwerde).',
      ],
    },
    {
      id: 'widerspruch',
      title: 'Dein Recht auf Widerspruch',
      blocks: [
        `Verarbeiten wir Daten wegen eines berechtigten Interesses, kannst du dem jederzeit widersprechen, wenn deine besondere Situation dafür spricht (Art. 21 DSGVO). Schreib uns an ${f.email}. Wir hören dann damit auf, außer es gibt zwingende Gründe dagegen.`,
      ],
    },
    {
      id: 'pflicht',
      title: 'Musst du Daten angeben?',
      blocks: [
        'Nein. Ohne Namen und E-Mail-Adresse können wir aber kein Konto anlegen, und ohne Konto gibt es keine Codes. Ansehen kannst du die Angebote auch so.',
      ],
    },
    {
      id: 'alter',
      title: 'Mindestalter',
      blocks: [
        'Ein Konto kannst du ab 16 Jahren anlegen. Erfahren wir, dass jemand jünger ist, löschen wir das Konto.',
      ],
    },
    {
      id: 'aenderungen',
      title: 'Änderungen',
      blocks: [
        'Ändert sich etwas an Hereinspaziert, passen wir diesen Text an. Wichtige Änderungen kündigen wir dir vorher in der App oder per E-Mail an.',
      ],
    },
  ],
});

/** Reihenfolge der Angebote. Steht in beiden Bedingungen, wie in `feed-logic.ts` der App. */
const ranking = [
  'Zu sehen sind die Angebote der gewählten Stadt. Vorn steht, was als Nächstes beginnt oder endet. Filter und Suche grenzen die Liste ein, ändern aber nichts an dieser Reihenfolge.',
  'Auf der Startseite der App stehen darüber hinaus Reihen mit eigener Regel:',
  [
    '„Last Minute“: heute noch möglich, das Nächste zuerst',
    '„Gerade angesagt“: die meisten vergebenen Plätze zuerst',
    '„Community-Lieblinge“: Orte mit mindestens 4,5 Sternen, die besten zuerst',
    '„Mega-Rabatte“ und „Deal des Tages“: der höchste Rabatt in Prozent zuerst',
    '„Frisch reingekommen“: das Neueste zuerst',
    '„Bring deine Crew“: mindestens zwei Plätze frei',
    '„Schnäppchen“: der niedrigste Preis zuerst',
  ],
] as const;

const terms = (f: LegalFacts): LegalText => ({
  title: 'Nutzungsbedingungen',
  intro:
    'Diese Regeln gelten, wenn du die Hereinspaziert-App nutzt. Für Betriebe gelten die [Partnerbedingungen](partnerbedingungen).',
  sections: [
    {
      id: 'worum',
      title: 'Worum es geht',
      blocks: [
        'Hereinspaziert zeigt kurzfristige, vergünstigte Angebote von Betrieben in deiner Stadt, unseren Partnern. Du holst dir in der App einen Code, gehst hin und bezahlst vor Ort den vergünstigten Preis. Für die App und die Codes bezahlst du nichts.',
        `Betreiber ist ${f.name}. Alle Angaben stehen im [Impressum](impressum).`,
      ],
    },
    {
      id: 'konto',
      title: 'Dein Konto',
      blocks: [
        [
          'Du bist mindestens 16 Jahre alt. Bist du noch keine 18, brauchst du für das Angebot selbst vielleicht die Zustimmung deiner Eltern.',
          'Deine Angaben stimmen, und du hast nur ein Konto.',
          'Dein Passwort behältst du für dich.',
        ],
        'Du kannst dein Konto jederzeit löschen: [So geht es](konto-loeschen).',
      ],
    },
    {
      id: 'codes',
      title: 'Codes holen und einlösen',
      blocks: [
        [
          'Ein Code hält dir die gewählten Plätze zum angezeigten Preis frei.',
          'Bei einem Termin löst du ihn ab einer Stunde vor Beginn bis zum Ende ein, bei einem Zeitraum irgendwann in diesem Zeitraum.',
          'Du bezahlst direkt beim Partner. Wir nehmen kein Geld an.',
          'Ein Code ist kein Guthaben. Du darfst ihn nicht verkaufen.',
          `Pro Angebot bekommst du einen Code. Du kannst höchstens ${rules.max_active_vouchers} aktive Codes haben und höchstens ${rules.max_claims_per_day} in 24 Stunden holen.`,
        ],
      ],
    },
    {
      id: 'storno',
      title: 'Stornieren und Nichterscheinen',
      blocks: [
        `Kannst du nicht kommen, storniere den Code in der App, damit jemand anderes den Platz bekommt. Bei Terminen geht das bis ${rules.cancel_deadline_hours} Stunden vor Beginn, bei Zeiträumen jederzeit.`,
        `Erscheinst du ${rules.no_show_limit}-mal nicht, ohne zu stornieren, kannst du ${rules.block_days} Tage lang keine neuen Codes holen. War es ein Irrtum, sprich mit dem Partner oder schreib uns. Wir prüfen das und heben die Sperre auf, wenn du recht hast.`,
        'Sagt der Partner ab, stornieren wir deinen Code und geben dir Bescheid.',
      ],
    },
    {
      id: 'rolle',
      title: 'Was wir tun und was der Partner tut',
      blocks: [
        'Wir vermitteln. Den Vertrag über den Kurs, das Essen oder die Behandlung schließt du mit dem Partner, nicht mit uns. Er ist verantwortlich für sein Angebot: für die Angaben, den Preis, die Durchführung und die Sicherheit.',
        'Alle Partner haben uns erklärt, dass sie als Unternehmer handeln. Für deinen Vertrag mit ihnen gilt also das Verbraucherrecht. Ansprüche daraus hast du gegen den Partner, nicht gegen uns.',
      ],
    },
    {
      id: 'reihenfolge',
      title: 'Welche Angebote oben stehen',
      blocks: [...ranking, 'Niemand kann sich einen besseren Platz kaufen.'],
    },
    {
      id: 'bewertungen',
      title: 'Bewertungen',
      blocks: [
        'Bewerten kann nur, wer beim Partner einen Code eingelöst hat, und zwar jeden Ort einmal. So stellen wir sicher, dass Bewertungen von echten Gästen kommen. Wir zeigen gute und schlechte. Partner können Bewertungen melden, aber nicht selbst entfernen.',
      ],
    },
    {
      id: 'verboten',
      title: 'Was nicht erlaubt ist',
      blocks: [
        [
          'Beleidigungen, Hass, Drohungen, bewusst Falsches und Werbung in Bewertungen',
          'Daten anderer Menschen veröffentlichen',
          'Codes verkaufen oder mit Programmen massenhaft holen',
          'die Technik von Hereinspaziert stören oder umgehen',
        ],
      ],
    },
    {
      id: 'pruefung',
      title: 'Wie wir Inhalte prüfen',
      blocks: [
        'Betriebe schalten wir einzeln frei. Angebote und Bewertungen prüfen wir nicht vorab, sondern wenn uns etwas auffällt oder gemeldet wird. Meldest du eine Bewertung, siehst du sie sofort nicht mehr. Ob sie für alle verschwindet, entscheidet ein Mensch aus unserem Team, kein Programm.',
        'Entfernen wir etwas von dir oder sperren dein Konto, schreiben wir dir, warum. Siehst du das anders, antworte auf die E-Mail. Dann prüfen wir den Fall noch einmal. Du kannst dich auch jederzeit an ein Gericht wenden.',
      ],
    },
    {
      id: 'ende',
      title: 'Aufhören und Sperren',
      blocks: [
        'Du kannst jederzeit aufhören und dein Konto löschen. Wir können den Vertrag mit einer Frist von 14 Tagen kündigen. Verstößt du schwer gegen diese Regeln, können wir dein Konto sofort sperren.',
      ],
    },
    {
      id: 'verfuegbarkeit',
      title: 'Wenn etwas nicht läuft',
      blocks: [
        'Wir geben uns Mühe, können aber nicht versprechen, dass Hereinspaziert immer erreichbar ist. Wir können Funktionen ändern oder einstellen. Codes, die du schon hast, bleiben gültig.',
      ],
    },
    {
      id: 'haftung',
      title: 'Haftung',
      blocks: [
        'Wir haften ohne Grenze bei Vorsatz und grober Fahrlässigkeit, bei Schäden an Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz.',
        'Bei leichter Fahrlässigkeit haften wir nur, wenn wir eine Pflicht verletzen, auf die du dich bei Hereinspaziert verlassen können musst, und nur für Schäden, mit denen man dabei typischerweise rechnet.',
      ],
    },
    {
      id: 'aenderungen',
      title: 'Änderungen dieser Regeln',
      blocks: [
        'Wollen wir diese Regeln ändern, sagen wir es dir mindestens vier Wochen vorher in der App oder per E-Mail. Für dich gelten die neuen erst, wenn du zustimmst. Stimmst du nicht zu, können wir den Vertrag mit einer Frist von 14 Tagen kündigen.',
      ],
    },
    {
      id: 'recht',
      title: 'Recht und Streit',
      blocks: [
        'Es gilt deutsches Recht. Wohnst du in einem anderen EU-Land, schützen dich zusätzlich die Regeln dort, von denen niemand abweichen darf. Wir nehmen nicht an Verfahren vor einer Verbraucherschlichtungsstelle teil.',
        'Für die App selbst gelten außerdem die Regeln des App-Stores, aus dem du sie geladen hast.',
      ],
    },
  ],
});

const partnerTerms = (f: LegalFacts): LegalText => ({
  title: 'Partnerbedingungen',
  intro: `Diese Bedingungen gelten zwischen ${f.name} („wir“) und Betrieben, die auf Hereinspaziert Angebote einstellen („Partner“ oder „du“). Für Gäste gelten die [Nutzungsbedingungen](nutzungsbedingungen).`,
  sections: [
    {
      id: 'geltung',
      title: 'Für wen sie gelten',
      blocks: [
        'Partner wird nur, wer für einen Betrieb handelt (Unternehmer nach § 14 BGB). Mit der Anmeldung bestätigst du das. Der Vertrag beginnt, wenn wir deinen Standort freischalten. Einen Anspruch darauf gibt es nicht. Eigene Geschäftsbedingungen von dir gelten nicht.',
      ],
    },
    {
      id: 'kosten',
      title: 'Was es kostet',
      blocks: [
        'Nichts. Es gibt keine Gebühr, keine Provision und keine Mindestlaufzeit. Soll sich das ändern, sagen wir es dir mindestens 30 Tage vorher. Kosten entstehen dir nur, wenn du ausdrücklich zustimmst.',
      ],
    },
    {
      id: 'zugang',
      title: 'Dein Zugang',
      blocks: [
        'Jeder Standort hat einen eigenen Zugang. Gib das Passwort nur an Mitarbeitende, die es brauchen. Halte Name, Adresse und Kontaktdaten aktuell.',
      ],
    },
    {
      id: 'angebote',
      title: 'Deine Angebote',
      blocks: [
        [
          `Der Originalpreis ist der Preis, den du sonst wirklich verlangst. Der Rabatt beträgt mindestens ${rules.min_discount_percent} %.`,
          'Alle Preise sind Endpreise pro Platz, mit Steuern und Nebenkosten.',
          'Text und Bilder zeigen, was Gäste bekommen. Wichtige Einschränkungen stehen im Text, zum Beispiel ein Mindestalter.',
          'Du hast alle nötigen Genehmigungen und hältst dich an die Gesetze, etwa bei Hygiene, Jugendschutz und Sicherheit.',
          'Ein Angebot ist nach dem Speichern sofort online. Wir prüfen es nicht vorher.',
        ],
      ],
    },
    {
      id: 'codes',
      title: 'Codes und Absagen',
      blocks: [
        [
          'Ein gültiger Code ist eine feste Zusage. Du hältst die Plätze frei und verlangst nicht mehr als den angezeigten Preis.',
          'Als „nicht erschienen“ markierst du nur, wer wirklich nicht da war. Davon hängt ab, ob ein Gast gesperrt wird. Einen Irrtum nimmst du bis 48 Stunden nach dem Ende zurück.',
          'Absagen kannst du jederzeit. Wir stornieren dann die Codes und sagen den Gästen Bescheid. Deinen Grund sehen sie.',
        ],
      ],
    },
    {
      id: 'vertrag',
      title: 'Dein Vertrag mit den Gästen',
      blocks: [
        'Den Vertrag über die Leistung schließt du direkt mit dem Gast. Du kassierst selbst, stellst Belege aus, führst Steuern ab, kümmerst dich um Reklamationen und gibst die Informationen, die das Gesetz verlangt.',
        'Verlangt jemand etwas von uns, weil dein Angebot oder deine Bilder gegen Gesetze oder Rechte anderer verstoßen, übernimmst du die Kosten, sofern du den Verstoß zu vertreten hast.',
      ],
    },
    {
      id: 'inhalte',
      title: 'Texte, Bilder und Logo',
      blocks: [
        'Was du hochlädst, gehört weiter dir. Du erlaubst uns, es in der App, auf der Website und in unserer Werbung für Hereinspaziert zu zeigen und dafür zu verkleinern oder zuzuschneiden. Dafür zahlen wir nichts, und die Erlaubnis endet mit dem Vertrag.',
        'Lade nur hoch, was du verwenden darfst. Sind Menschen zu erkennen, brauchst du ihr Einverständnis.',
      ],
    },
    {
      id: 'reihenfolge',
      title: 'Welche Angebote oben stehen',
      blocks: [
        ...ranking,
        'Mit Geld lässt sich das nicht beeinflussen. Eigene Angebote, die wir bevorzugen könnten, haben wir nicht.',
      ],
    },
    {
      id: 'bewertungen',
      title: 'Bewertungen',
      blocks: [
        'Gäste können deinen Standort bewerten, wenn sie einen Code eingelöst haben. Kauf keine Bewertungen und biete nichts dafür an. Verstößt eine gegen die Regeln, melde sie im Portal, dann prüfen wir sie. Nur weil sie schlecht ausfällt, entfernen wir sie nicht.',
      ],
    },
    {
      id: 'daten',
      title: 'Wer welche Daten sieht',
      blocks: [
        'Du siehst im Portal deine Angebote, die Gästelisten (Vorname, erster Buchstabe des Nachnamens, Plätze, Code und Stand), deine Bewertungen und Summen wie Aufrufe und eingelöste Codes. E-Mail-Adressen von Gästen bekommst du nicht.',
        'Gästelisten nutzt du nur für den jeweiligen Termin. Ausdrucke und Kopien vernichtest du danach. Für das, was du selbst mit Daten machst, bist du verantwortlich.',
        'Wir sehen dieselben Daten und nutzen sie, um Hereinspaziert zu betreiben und zu verbessern. Weiter geben wir sie nur an Dienstleister, die für uns arbeiten. Nach dem Ende des Vertrags kommst du nicht mehr an die Daten. Sag vorher Bescheid, wenn du etwas brauchst.',
      ],
    },
    {
      id: 'massnahmen',
      title: 'Wann wir Angebote entfernen oder Standorte sperren',
      blocks: [
        'Wir können ein Angebot entfernen oder deinen Standort sperren, wenn',
        [
          'ein Angebot gegen Gesetze oder diese Bedingungen verstößt',
          'Angaben zu Betrieb, Preis oder Leistung falsch sind',
          'du gültige Codes ablehnst oder mehr verlangst als angezeigt',
          'du oft kurzfristig absagst oder Gäste zu Unrecht als „nicht erschienen“ markierst',
          'Gäste in Gefahr sind',
          'eine Behörde oder ein Gericht es verlangt',
        ],
        'Spätestens in dem Moment bekommst du eine E-Mail mit der Begründung. Siehst du das anders, antworte darauf. Wir prüfen es noch einmal und machen die Maßnahme rückgängig, wenn du recht hast.',
      ],
    },
    {
      id: 'ende',
      title: 'Kündigen',
      blocks: [
        `Du kannst jederzeit ohne Frist kündigen, eine E-Mail an ${f.email} genügt. Codes, die Gäste schon haben, erfüllst du noch.`,
        'Wir können mit einer Frist von 30 Tagen kündigen und nennen dir die Gründe. Ohne Frist geht das nur, wenn ein Gesetz es verlangt oder du wiederholt gegen diese Bedingungen verstoßen hast.',
      ],
    },
    {
      id: 'beschwerden',
      title: 'Beschwerden',
      blocks: [
        `Passt dir etwas nicht, schreib uns an ${f.email}. Ein Mensch aus unserem Team kümmert sich darum und antwortet dir.`,
      ],
    },
    {
      id: 'kanaele',
      title: 'Wo wir dein Angebot zeigen',
      blocks: [
        'In der App, auf unserer Website und auf unseren Seiten in sozialen Netzwerken. Über andere Firmen vertreiben wir dein Angebot nicht, und wir verkaufen auch nichts dazu.',
      ],
    },
    {
      id: 'haftung',
      title: 'Haftung',
      blocks: [
        'Wir haften ohne Grenze bei Vorsatz und grober Fahrlässigkeit, bei Schäden an Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz.',
        'Bei leichter Fahrlässigkeit haften wir nur, wenn wir eine wesentliche Vertragspflicht verletzen, und nur für den Schaden, der dabei vorhersehbar und typisch ist. Eine bestimmte Zahl von Gästen versprechen wir nicht.',
      ],
    },
    {
      id: 'aenderungen',
      title: 'Änderungen dieser Bedingungen',
      blocks: [
        'Änderungen schicken wir dir mindestens 15 Tage vorher per E-Mail, bei größeren Umstellungen früher. Bist du nicht einverstanden, kannst du bis dahin kündigen. Nutzt du Hereinspaziert danach weiter, gelten die neuen Bedingungen.',
      ],
    },
    {
      id: 'schluss',
      title: 'Zum Schluss',
      blocks: [
        'Es gilt deutsches Recht ohne das UN-Kaufrecht. Bist du Kaufmann, ist der Gerichtsstand unser Sitz. Ist eine Regel unwirksam, gelten die anderen weiter.',
      ],
    },
  ],
});

export const LEGAL_TEXTS_DE: Record<LegalPage, (facts: LegalFacts) => LegalText> = {
  impressum: imprint,
  datenschutz: privacy,
  nutzungsbedingungen: terms,
  partnerbedingungen: partnerTerms,
};
