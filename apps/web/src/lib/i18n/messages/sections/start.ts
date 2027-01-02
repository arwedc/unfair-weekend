import { WAITLIST_CONFIRM_DAYS } from '@repo/shared';
import type { Widen } from '../widen';

/** Fragen, die vor und nach dem Start gelten. */
const lastingFaqDe = {
  what: {
    question: 'Was ist Hereinspaziert?',
    answer:
      'Eine App für freie Plätze in deiner Stadt. Lokale Unternehmen stellen sie kurzfristig und zum Sonderpreis ein, zum Beispiel Kochkurse, Yoga oder Kultur. Du sicherst dir einen Platz per Code und gehst einfach hin.',
  },
  cost: {
    question: 'Was kostet mich das?',
    answer:
      'Nichts. Es gibt kein Abo und keine Gebühren. Du zahlst nur den vergünstigten Preis für das Angebot.',
  },
  cancel: {
    question: 'Kann ich einen Platz wieder absagen?',
    answer:
      'Ja, bei festen Terminen bis zur Stornofrist kurz vor Beginn. Dein Platz wird dann für jemand anderen frei. Wer öfter ohne Absage nicht kommt, kann eine Weile keine Codes holen.',
  },
};

/**
 * Öffentliche Startseite für Nutzer. Was nur ab dem Start gilt, steht unter `open`. Nur echte Zahlen
 * und nur Aussagen, die in docs/SPEC.md stehen. Eine Nummer in der Schlange bringt keinen Vorteil,
 * also nie einen versprechen.
 */
export const startDe = {
  metaTitle: 'Freie Plätze in Münster und Köln, kurzfristig und günstiger',
  metaDescription:
    'Kochkurs, Yoga, Töpfern: Mit Hereinspaziert holst du dir freie Plätze in deiner Stadt zum Sonderpreis. Bald geht es los in Münster und Köln. Zieh dir jetzt eine Nummer.',
  nav: {
    label: 'Auf dieser Seite',
    how: 'So geht’s',
    faq: 'Fragen',
    business: 'Für Unternehmen',
  },
  privacy: 'Datenschutz',
  join: 'Nummer ziehen',
  hero: {
    /** `marked` bekommt einen Markerstrich. */
    title: { before: 'Stell dich', marked: 'ruhig', after: 'an.' },
    text: 'Hereinspaziert bringt freie Plätze aus deiner Stadt aufs Handy: Kochkurs, Yoga, Töpfern, kurzfristig und zum Sonderpreis. In Münster und Köln geht es bald los.',
    how: 'So geht’s',
    /** Steht hinter der großen Zahl der Leute. */
    people: (count: number): string =>
      count === 1 ? 'Person steht schon an.' : 'Leute stehen schon an.',
    nobody: 'Noch steht niemand an.',
    next: (number: number) => `Du bekommst Nummer ${number}.`,
    left: 'Dein Platz ist gelöscht.',
    /** Der Link aus einer Mail führt zu keinem Platz mehr, oder die Datenbank antwortet nicht. */
    linkGone: 'Diesen Platz gibt es nicht mehr. Zieh dir einfach eine neue Nummer.',
    linkFailed: 'Das hat nicht geklappt. Lade die Seite neu.',
  },
  units: { days: 'Tage', hours: 'Std.', minutes: 'Min.', seconds: 'Sek.' },
  shop: {
    opensIn: 'Wir öffnen in',
    opensSoon: 'Wir öffnen',
    /** Steht ohne Datum auf der Fallblatt-Tafel. */
    soon: 'BALD',
    opensNow: 'Gleich geht’s los',
    noDate: 'Das Datum folgt hier.',
    date: (day: string, time: string) => `${day} um ${time} Uhr`,
    /** Aufkleber am Laden, die Zahl steht groß darüber. */
    partners: (count: number): string =>
      count === 1 ? 'Unternehmen macht mit' : 'Unternehmen machen mit',
  },
  /** Die Ladentür: Man klingelt, und die eigene Figur steht mitten in so einem Abend. */
  visit: {
    /** Das fragt die Figur vor dem Klingelschild. */
    ask: 'Wo klingeln wir?',
    /** Vorgelesen an jeder Klingel. */
    ring: (name: string) => `Bei ${name} klingeln`,
    enter: 'Hereinspaziert!',
    /** `bell` steht auf dem Klingelschild, `call` ruft jemand drinnen, `course` ist das Beispiel. */
    rooms: {
      pottery: {
        bell: 'Töpfern',
        call: 'Ups.',
        title: 'Schief, aber von dir.',
        course: 'Töpfern an der Scheibe',
      },
      bouldering: {
        bell: 'Bouldern',
        call: 'Hab dich!',
        title: 'Nur noch ein Griff!',
        course: 'Bouldern für Neue',
      },
      tapas: {
        bell: 'Tapas',
        call: 'Prost!',
        title: 'Allein gekommen, zu fünft geblieben.',
        course: 'Tapas-Abend',
      },
      concert: {
        bell: 'Konzert',
        call: 'Zugabe!',
        title: 'Letzter Platz, erste Reihe.',
        course: 'Konzert im Club',
      },
      paddling: {
        bell: 'Paddeln',
        call: 'Platsch!',
        title: 'Kurz weg, mitten in der Stadt.',
        course: 'Kanutour',
      },
    },
    when: (time: string) => `heute ${time}`,
    /** Nur für Screenreader vor dem durchgestrichenen Preis. */
    before: 'Originalpreis',
    /** Kurse und Preise sind ausgedacht, das muss danebenstehen. */
    example: 'Beispiel · noch 1 Platz',
    join: 'Da will ich hin',
    back: 'Woanders klingeln',
    /** Ruft jemand in der Schlange, wenn man sich vordrängelt. */
    protest: ['Hinten anstellen!', 'Nicht drängeln!', 'Hinten ist noch Platz!'],
  },
  street: {
    label: 'Die Schlange',
    more: (count: number) => `noch ${count.toLocaleString('de-DE')} Leute`,
    you: 'Du',
    yourSpot: 'Dein Platz',
    /** Knopf auf dem Gehweg: so viele stehen links außerhalb des Bilds. */
    beyond: (count: number) =>
      count === 1 ? 'noch 1 Person' : `noch ${count.toLocaleString('de-DE')} Leute`,
    toEnd: 'Zum Ende der Schlange',
    toFront: 'Zum Laden',
    otherFigure: 'Andere Figur',
  },
  ticket: {
    title: 'Zieh deine Nummer.',
    /** Überschrift, wenn man über einen Einladungslink kommt. */
    invited: (number: number) => `Nr. ${number} hält dir einen Platz frei.`,
    city: 'Wo bist du unterwegs?',
    email: 'E-Mail-Adresse',
    emailPlaceholder: 'name@beispiel.de',
    number: 'Nr.',
    tear: 'Hier abreißen',
    /** Steht auf dem Zettel, solange noch etwas fehlt. */
    missing: { city: 'Stadt fehlt', email: 'E-Mail fehlt' },
    printing: 'Moment …',
    note: 'Wir schicken dir eine Mail zum Bestätigen und eine zum Start von Hereinspaziert, mehr nicht. Austragen kannst du dich jederzeit. Andere sehen nur deine Nummer und deine Figur.',
    already:
      'Diese Adresse steht schon in der Schlange. Deinen Platz findest du in dem Browser, in dem du ihn gezogen hast, oder über den Link in einer Mail von uns.',
    alreadySent:
      'Diese Adresse steht schon in der Schlange. Wir haben dir die Mail zum Bestätigen noch mal geschickt. Über den Link darin kommst du zu deinem Platz.',
    back: 'Zurück',
  },
  /** Der eigene Platz. Kurz halten: Hier soll sofort klar sein, dass man fertig ist. */
  place: {
    /** Überschrift direkt nach dem Ziehen und nach dem Stempeln, sonst `title`. */
    done: 'Das war’s schon!',
    title: (number: number) => `Nummer ${number} gehört dir.`,
    /** Wie viele vor und hinter einem stehen. */
    between: (ahead: number, behind: number): string =>
      ahead === 0
        ? 'Du stehst ganz vorn.'
        : `${ahead.toLocaleString('de-DE')} vor dir, ${behind.toLocaleString('de-DE')} hinter dir.`,
    mail: 'Zum Start bekommst du eine Mail.',
    /** Der Versand ist noch aus, die Mail zum Bestätigen kommt später. */
    mailLater: 'Später kommt noch eine Mail zum Bestätigen.',
    /** Die Mail zum Bestätigen ist unterwegs. Die Adresse steht fett zwischen den beiden Teilen. */
    waiting: 'Fast fertig!',
    waitingText: { before: 'Klick nur noch auf den Link in der Mail an ', after: '.' },
    resend: 'Noch mal schicken',
    resent: 'Ist unterwegs.',
    /** Erst, wenn sie noch einmal verschickt ist. */
    spam: 'Schau auch im Spam-Ordner nach.',
    resendLater: 'Gerade verschicken wir keine Mails. Versuch es später noch einmal.',
    finish: 'Alles klar',
    share: 'Wen mitbringen',
    copied: 'Link kopiert',
    copy: 'Link kopieren',
    shareText: 'Ich stehe bei Hereinspaziert schon in der Schlange. Stell dich zu mir:',
    basketCount: (count: number) =>
      count === 1 ? 'Schon 1 Person mitgebracht.' : `Schon ${count} Leute mitgebracht.`,
    wishes: 'Worauf hast du Lust?',
    leave: 'Platz aufgeben',
    leaveSure: 'Deine Nummer und deine E-Mail-Adresse werden gelöscht.',
    leaveYes: 'Ja, löschen',
    leaveNo: 'Doch nicht',
    leaveFailed: 'Das hat nicht geklappt. Versuch es gleich noch einmal.',
    open: (number: number) => `Zu deinem Platz, Nr. ${number}`,
  },
  /** Hinter dem Link aus der Mail zum Bestätigen. */
  stamp: {
    title: 'Fehlt nur noch der Stempel.',
    /** Die Adresse steht fett zwischen den beiden Teilen. */
    text: {
      before: 'Damit bestätigst du ',
      /** Falls die Adresse fehlt. */
      address: 'deine E-Mail-Adresse',
      after: '.',
    },
    drag: 'Zieh mich auf den Zettel!',
    press: 'Adresse bestätigen',
    done: 'Sitzt!',
    failed: 'Das hat nicht geklappt. Versuch es gleich noch einmal.',
    notMe: 'Das war ich nicht',
    /** Steht im Kreis auf dem Abdruck. */
    mark: 'BESTÄTIGT',
  },
  /** Ein Abend zum Anfassen: Man zieht die eigene Figur von der Couch zum freien Platz. */
  how: {
    title: 'Zieh dich von der Couch.',
    text: 'Bald geht das so: Um 17:42 Uhr hast du noch nichts vor, um 19 Uhr stehst du im Kochkurs. Dazwischen liegen ein Tipp in der App und ein Code an der Tür.',
    /** Die Uhrzeiten dazu stehen in `lib/evening/moments.ts`. */
    moments: [
      {
        title: 'Nichts vor',
        text: 'Hereinspaziert zeigt dir, was heute noch frei ist. Zum Beispiel ein Platz im Pasta-Kurs, 39 statt 65 Euro.',
      },
      {
        title: 'Platz geholt',
        text: 'Ein Tipp, und du hast deinen Code. Der kostet nichts, du zahlst nur den Sonderpreis.',
      },
      { title: 'Code gezeigt', text: 'Handy hinhalten, scannen lassen, reingehen.' },
      { title: 'Mittendrin', text: 'Und die Couch? Hat jetzt die Katze.' },
    ],
    offer: {
      title: 'Pasta-Abend',
      when: 'Heute, 19:00 · noch 1 Platz',
      get: 'Code holen',
      code: 'Dein Code',
    },
    venue: 'Beispiel-Kochschule',
    /** Sprechblasen in der Szene. */
    says: {
      couch: 'Zieh mich hier raus!',
      pulling: 'Nur noch eine Folge …',
      slipped: 'Fast! Zieh weiter.',
      free: 'Noch 1 Platz!',
      scan: 'Piep!',
      cooking: 'Mmh, lecker!',
    },
    end: {
      title: 'Das war’s schon.',
      text: 'Eben noch Couch, jetzt Pasta.',
      again: 'Noch mal',
    },
    example: 'Kurs und Preis sind nur ein Beispiel.',
  },
  race: {
    title: 'Münster oder Köln: Wer ist zuerst oben?',
    text: 'Jede Person in der Schlange ist eine Stufe. Münster steigt zur Türmerstube von St. Lamberti, Köln auf den Dom.',
    towers: {
      muenster: { name: 'St. Lamberti, Münster', top: 'Türmerstube' },
      koeln: { name: 'Dom, Köln', top: 'Plattform' },
    },
    step: (step: number, all: number) =>
      `Stufe ${step.toLocaleString('de-DE')} von ${all.toLocaleString('de-DE')}`,
    left: (count: number) =>
      count === 1
        ? 'Noch 1 Person bis oben.'
        : `Noch ${count.toLocaleString('de-DE')} Leute bis oben.`,
    top: 'Oben angekommen!',
    join: 'Eine Stufe weiter',
  },
  categories: {
    title: 'Was alles in die Kiepe passt',
    text: 'Etwas Neues ausprobieren oder einfach mal wieder raus: Das hier findest du bei Hereinspaziert.',
  },
  basket: {
    title: 'Was ist eigentlich eine Kiepe?',
    text: 'So heißt der Korb, in dem Kiepenkerle früher ihre Waren auf dem Rücken in die Stadt trugen. Bei uns stecken freie Plätze darin.',
  },
  business: {
    title: 'Dein Laden fehlt noch im Regal?',
    text: 'Kochschule, Studio, Werkstatt oder Museum: Biete deine freien Plätze in Münster oder Köln an.',
    link: 'Partner werden',
  },
  faq: {
    title: 'Häufige Fragen',
    items: [
      lastingFaqDe.what,
      lastingFaqDe.cost,
      {
        question: 'Was bringt mir die Nummer?',
        answer:
          'Du bestätigst einmal deine Adresse, bekommst zum Start eine Mail und verpasst nichts. Die Nummer zeigt, wann du dich angestellt hast. Einen Vorteil beim Buchen hat sie nicht.',
      },
      {
        question: 'Wann geht es los?',
        answer:
          'Sobald das Datum feststeht, läuft oben am Laden der Countdown. Wer in der Schlange steht und seine Adresse bestätigt hat, bekommt zum Start eine Mail.',
      },
      {
        question: 'In welchen Städten gibt es Angebote?',
        answer:
          'Wir starten in Münster und Köln. Du wohnst woanders? Stell dich trotzdem an, dann wissen wir, wo es weitergehen soll.',
      },
      lastingFaqDe.cancel,
      {
        question: 'Was passiert mit meiner E-Mail-Adresse?',
        answer: `Wir nutzen sie für zwei Mails: eine zum Bestätigen und eine zum Start. Bestätigst du sie nicht, löschen wir alles nach ${WAITLIST_CONFIRM_DAYS} Tagen, sonst spätestens drei Monate nach dem Start. Andere sehen deine Nummer, deine Figur, was sie in der Hand hält und wie viele Leute du mitgebracht hast. Mit „Platz aufgeben“ löschst du alles sofort.`,
      },
    ],
  },
  closing: {
    title: 'Hinter dir ist auch noch Platz.',
    text: 'Zu zweit wartet es sich besser. Bring gleich wen mit.',
  },
  /** Ab dem Start: Der Laden hat auf, niemand zieht mehr eine Nummer. */
  open: {
    metaDescription:
      'Kochkurs, Yoga, Töpfern: Hereinspaziert bringt freie Plätze aus Münster und Köln aufs Handy, kurzfristig und zum Sonderpreis. Hol dir die App und such dir was aus.',
    /** Beschreibt das Bild `app/opengraph-offen.jpg`. */
    previewAlt:
      'Hereinspaziert: Bunte Figuren gehen in einem gelben Laden ein und aus, auf der Tafel steht „Offen“.',
    getApp: 'App holen',
    hero: {
      title: { before: 'Komm', marked: 'ruhig', after: 'rein.' },
      text: 'Hereinspaziert hat auf: freie Plätze aus Münster und Köln, kurzfristig und zum Sonderpreis.',
      /** Steht hinter `text` und `thanks`. Gibt es die App erst in einem Store: `stores.only`. */
      get: 'Hol dir die App und such dir was aus.',
      /** Wer noch eine Nummer aus der Warteliste hat. Die Nummer steht in der ersten Zeile. */
      turn: { before: (number: number) => `Nummer ${number},`, middle: 'du bist', marked: 'dran' },
      thanks: 'Danke fürs Warten!',
      keep: 'Deine Daten löschen wir spätestens drei Monate nach dem Start.',
      erase: 'Jetzt löschen',
      linkGone: 'Diesen Platz gibt es nicht mehr.',
    },
    stores: {
      ios: { name: 'App Store', open: 'Hereinspaziert im App Store' },
      android: { name: 'Google Play', open: 'Hereinspaziert bei Google Play' },
      /** Solange es die App erst in einem der beiden gibt. */
      only: {
        ios: 'Noch gibt es die App nur fürs iPhone.',
        android: 'Noch gibt es die App nur für Android.',
      },
    },
    /** Schild mit dem QR-Code, nur am Computer. */
    sign: {
      title: 'Hier geht’s zur App',
      text: 'Mit der Handykamera scannen',
      code: 'QR-Code zur App',
    },
    shop: {
      title: 'Wir haben auf',
      text: 'Rund um die Uhr, auf deinem Handy.',
      /** Steht auf der Fallblatt-Tafel. */
      board: 'OFFEN',
    },
    /** Schaufenster: Man wirft der eigenen Figur Waren aus dem Regal in die Kiepe. */
    basket: {
      label: 'Fülle deine Kiepe',
      hint: 'Wirf mir was rein!',
      /** Ruft die Figur, wenn die Ware einer Kategorie in der Kiepe landet. */
      lines: {
        kochen_essen: 'Mmh, lecker!',
        sport_bewegung: 'Los, bewegen!',
        kreativ_workshops: 'Das mach ich selbst!',
        wellness_beauty: 'Endlich Pause!',
        kultur_events: 'Vorhang auf!',
        sonstiges: 'Mal was Neues!',
      },
      missed: ['Knapp daneben!', 'Hoppla!', 'Fast!'],
      out: 'Na gut, wieder raus.',
      full: 'Voll! Jetzt noch die App.',
      again: 'Noch mal',
    },
    /** Tafel mit echten Angeboten. */
    offers: {
      title: 'Kurz entschlossen?',
      text: (time: string) =>
        `Echte Angebote, Stand ${time} Uhr. Deinen Platz holst du dir in der App.`,
      cities: 'Stadt',
      /** Über der Uhrzeit, wenn sich ein Angebot bis dahin einlösen lässt. */
      until: (day: string) => `bis ${day}`,
      original: 'statt',
      none: (city: string) => `In ${city} ist gerade nichts frei. Schau später noch mal rein.`,
      more: (count: number, shown: string) =>
        count === 1 ? 'Und noch 1 weiteres in der App.' : `Und noch ${shown} weitere in der App.`,
      many: 'Und viele weitere in der App.',
    },
    /** Statt `how.text`. */
    how: 'Um 17:42 Uhr hast du noch nichts vor, um 19 Uhr stehst du im Kochkurs. Dazwischen liegen ein Tipp in der App und ein Code an der Tür.',
    faq: {
      ...lastingFaqDe,
      app: {
        question: 'Wo bekomme ich die App?',
        /** Gibt es sie erst in einem Store, steht hier `stores.only`. */
        both: 'Im App Store fürs iPhone und bei Google Play für Android.',
        scan: 'Am Computer scannst du den QR-Code oben auf dieser Seite mit der Handykamera.',
      },
      cities: {
        question: 'In welchen Städten gibt es Angebote?',
        answer: 'In Münster und Köln. Was gerade frei ist, siehst du in der App.',
      },
      /** Nur, solange noch jemand aus der Warteliste gespeichert ist. */
      number: {
        question: 'Ich hatte eine Nummer gezogen. Was jetzt?',
        answer:
          'Hol dir einfach die App, mehr musst du nicht tun. Deine Nummer und deine E-Mail-Adresse löschen wir spätestens drei Monate nach dem Start. Sofort geht es oben auf dieser Seite: in dem Browser, in dem du die Nummer gezogen hast, oder über den Link in einer Mail von uns.',
      },
    },
    closing: {
      title: 'Drinnen ist noch Platz.',
      text: 'Hol dir die App und schau, was heute noch frei ist.',
    },
  },
};

const lastingFaqEn: Widen<typeof lastingFaqDe> = {
  what: {
    question: 'What is Hereinspaziert?',
    answer:
      'An app for free spots in your city. Local businesses offer them at short notice and at a special price, for example cooking classes, yoga or culture. You grab a spot with a code and just go.',
  },
  cost: {
    question: 'What does it cost me?',
    answer:
      'Nothing. There is no subscription and there are no fees. You only pay the reduced price of the offer.',
  },
  cancel: {
    question: 'Can I cancel a spot?',
    answer:
      'Yes, for fixed dates until the cancellation deadline shortly before the start. Your spot is then free for someone else. If you repeatedly don’t show up without cancelling, you can’t get codes for a while.',
  },
};

export const startEn: Widen<typeof startDe> = {
  metaTitle: 'Last-minute spots in Münster and Cologne for less',
  metaDescription:
    'Cooking classes, yoga, pottery: Hereinspaziert gets you free spots in your city at a special price. Opening soon in Münster and Cologne. Take a number now.',
  nav: {
    label: 'On this page',
    how: 'How it works',
    faq: 'Questions',
    business: 'For businesses',
  },
  privacy: 'Privacy',
  join: 'Take a number',
  hero: {
    title: { before: 'Go on,', marked: 'join', after: 'the queue.' },
    text: 'Hereinspaziert puts free spots from your city on your phone: cooking classes, yoga, pottery, at short notice and at a special price. We are opening soon in Münster and Cologne.',
    how: 'How it works',
    people: (count: number): string => (count === 1 ? 'person is in line.' : 'people are in line.'),
    nobody: 'Nobody is in line yet.',
    next: (number: number) => `You will get number ${number}.`,
    left: 'Your spot has been deleted.',
    linkGone: 'This spot no longer exists. Just take a new number.',
    linkFailed: "That didn't work. Please reload the page.",
  },
  units: { days: 'days', hours: 'hrs', minutes: 'min', seconds: 'sec' },
  shop: {
    opensIn: 'We open in',
    opensSoon: 'We open',
    soon: 'SOON',
    opensNow: 'Almost there',
    noDate: 'The date will go up here.',
    date: (day: string, time: string) => `${day} at ${time}`,
    partners: (count: number): string =>
      count === 1 ? 'business on board' : 'businesses on board',
  },
  visit: {
    ask: 'Which bell shall we ring?',
    ring: (name: string) => `Ring the bell for ${name}`,
    enter: 'Come on in!',
    rooms: {
      pottery: {
        bell: 'Pottery',
        call: 'Oops.',
        title: 'Wonky, but all yours.',
        course: 'Pottery on the wheel',
      },
      bouldering: {
        bell: 'Bouldering',
        call: 'Got you!',
        title: 'Just one more hold!',
        course: 'Bouldering for beginners',
      },
      tapas: {
        bell: 'Tapas',
        call: 'Cheers!',
        title: 'Came alone, stayed as five.',
        course: 'Tapas night',
      },
      concert: {
        bell: 'Concert',
        call: 'Encore!',
        title: 'Last spot, front row.',
        course: 'Club concert',
      },
      paddling: {
        bell: 'Paddling',
        call: 'Splash!',
        title: 'A quick getaway, right in the city.',
        course: 'Canoe tour',
      },
    },
    when: (time: string) => `today ${time}`,
    before: 'Original price',
    example: 'Example · 1 spot left',
    join: 'I want to go',
    back: 'Ring another bell',
    protest: ['Back of the queue!', 'No pushing in!', 'There is room at the back!'],
  },
  street: {
    label: 'The queue',
    more: (count: number) => `${count.toLocaleString('en-GB')} more people`,
    you: 'You',
    yourSpot: 'Your spot',
    beyond: (count: number) =>
      count === 1 ? '1 more person' : `${count.toLocaleString('en-GB')} more people`,
    toEnd: 'To the end of the queue',
    toFront: 'To the shop',
    otherFigure: 'Different look',
  },
  ticket: {
    title: 'Take your number.',
    invited: (number: number) => `No. ${number} is saving you a spot.`,
    city: 'Where are you based?',
    email: 'Email address',
    emailPlaceholder: 'name@example.com',
    number: 'No.',
    tear: 'Tear here',
    missing: { city: 'City missing', email: 'Email missing' },
    printing: 'One moment …',
    note: 'We send you one email to confirm and one when Hereinspaziert opens, that is all. You can leave at any time. Others only see your number and your figure.',
    already:
      'This address is already in the queue. You will find your spot in the browser you used to take the number, or with the link in an email from us.',
    alreadySent:
      'This address is already in the queue. We have sent you the confirmation email again. The link in it takes you to your spot.',
    back: 'Back',
  },
  place: {
    done: "That's it!",
    title: (number: number) => `Number ${number} is yours.`,
    between: (ahead: number, behind: number): string =>
      ahead === 0
        ? 'You are first in line.'
        : `${ahead.toLocaleString('en-GB')} ahead of you, ${behind.toLocaleString('en-GB')} behind you.`,
    mail: 'You will get an email when we open.',
    mailLater: 'An email to confirm your address will follow later.',
    waiting: 'Almost done!',
    waitingText: { before: 'Just click the link in the email to ', after: '.' },
    resend: 'Send it again',
    resent: 'On its way.',
    spam: 'Check your spam folder too.',
    resendLater: 'We are not sending emails right now. Please try again later.',
    finish: 'All right',
    share: 'Bring someone',
    copied: 'Link copied',
    copy: 'Copy link',
    shareText: 'I am already in the queue at Hereinspaziert. Come and join me:',
    basketCount: (count: number) =>
      count === 1 ? '1 person brought along so far.' : `${count} people brought along so far.`,
    wishes: 'What are you up for?',
    leave: 'Give up my spot',
    leaveSure: 'Your number and your email address will be deleted.',
    leaveYes: 'Yes, delete',
    leaveNo: 'Keep it',
    leaveFailed: "That didn't work. Please try again in a moment.",
    open: (number: number) => `To your spot, no. ${number}`,
  },
  stamp: {
    title: 'All it needs is a stamp.',
    text: {
      before: 'This confirms ',
      address: 'your email address',
      after: '.',
    },
    drag: 'Drag me onto the ticket!',
    press: 'Confirm address',
    done: 'Spot on!',
    failed: "That didn't work. Please try again in a moment.",
    notMe: 'That wasn’t me',
    mark: 'CONFIRMED',
  },
  how: {
    title: 'Drag yourself off the sofa.',
    text: 'Soon it will go like this: at 17:42 you have nothing planned, at 19:00 you’re in a cooking class. In between: one tap in the app and one code at the door.',
    moments: [
      {
        title: 'Nothing planned',
        text: 'Hereinspaziert shows you what’s still free today. For example a spot in a pasta class, 39 instead of 65 euros.',
      },
      {
        title: 'Spot secured',
        text: 'One tap and you have your code. It costs nothing, you only pay the special price.',
      },
      { title: 'Code shown', text: 'Hold out your phone, get scanned, walk in.' },
      { title: 'Right in it', text: 'And the sofa? The cat has it now.' },
    ],
    offer: {
      title: 'Pasta night',
      when: 'Today, 19:00 · 1 spot left',
      get: 'Get code',
      code: 'Your code',
    },
    venue: 'Example cooking school',
    says: {
      couch: 'Drag me out of here!',
      pulling: 'Just one more episode …',
      slipped: 'Nearly! Keep pulling.',
      free: '1 spot left!',
      scan: 'Beep!',
      cooking: 'Mmm, delicious!',
    },
    end: {
      title: 'That was it.',
      text: 'Sofa just now, pasta already.',
      again: 'Again',
    },
    example: 'The class and price are just an example.',
  },
  race: {
    title: 'Münster or Cologne: who gets to the top first?',
    text: 'Every person in the queue is one step. Münster climbs to the watchkeeper’s room of St. Lamberti, Cologne climbs the cathedral.',
    towers: {
      muenster: { name: 'St. Lamberti, Münster', top: 'Watch room' },
      koeln: { name: 'Cathedral, Cologne', top: 'Platform' },
    },
    step: (step: number, all: number) =>
      `Step ${step.toLocaleString('en-GB')} of ${all.toLocaleString('en-GB')}`,
    left: (count: number) =>
      count === 1
        ? '1 more person to the top.'
        : `${count.toLocaleString('en-GB')} more people to the top.`,
    top: 'Made it to the top!',
    join: 'One step further',
  },
  categories: {
    title: 'What fits in the basket',
    text: 'Try something new or simply get out again: this is what you will find on Hereinspaziert.',
  },
  basket: {
    title: 'What is the basket about?',
    text: 'It is called a “Kiepe”. Travelling traders once carried their goods into town in it, on their backs. Ours is full of free spots.',
  },
  business: {
    title: 'Is your place missing from the shelf?',
    text: 'Cooking school, studio, workshop or museum: offer your free spots in Münster or Cologne.',
    link: 'Become a partner',
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      lastingFaqEn.what,
      lastingFaqEn.cost,
      {
        question: 'What do I get from the number?',
        answer:
          'You confirm your address once and get an email when we open, so you won’t miss it. The number shows when you joined the queue. It gives you no advantage when booking.',
      },
      {
        question: 'When do you open?',
        answer:
          'As soon as the date is set, the countdown runs on the shop above. Everyone in the queue who has confirmed their address gets an email when we open.',
      },
      {
        question: 'Which cities have offers?',
        answer:
          'We start in Münster and Cologne. You live somewhere else? Join anyway, then we know where to go next.',
      },
      lastingFaqEn.cancel,
      {
        question: 'What happens to my email address?',
        answer: `We use it for two emails: one to confirm it and one when we open. If you don’t confirm it, we delete everything after ${WAITLIST_CONFIRM_DAYS} days, otherwise three months after the launch at the latest. Others see your number, your figure, what it is holding and how many people you brought along. “Give up my spot” deletes everything right away.`,
      },
    ],
  },
  closing: {
    title: 'There is room behind you, too.',
    text: 'Waiting is better with company. Bring someone along.',
  },
  open: {
    metaDescription:
      'Cooking classes, yoga, pottery: Hereinspaziert puts free spots in Münster and Cologne on your phone, at short notice and at a special price. Get the app and pick something.',
    previewAlt:
      'Hereinspaziert: Colourful figures walk in and out of a yellow shop, the board reads “Offen” (open).',
    getApp: 'Get the app',
    hero: {
      title: { before: 'Go on,', marked: 'come', after: 'in.' },
      text: 'Hereinspaziert is open: free spots in Münster and Cologne, at short notice and at a special price.',
      get: 'Get the app and pick something.',
      turn: {
        before: (number: number) => `Number ${number},`,
        middle: 'it’s your',
        marked: 'turn',
      },
      thanks: 'Thanks for waiting!',
      keep: 'We delete your data three months after the launch at the latest.',
      erase: 'Delete now',
      linkGone: 'This spot no longer exists.',
    },
    stores: {
      ios: { name: 'App Store', open: 'Hereinspaziert on the App Store' },
      android: { name: 'Google Play', open: 'Hereinspaziert on Google Play' },
      only: {
        ios: 'For now, the app is iPhone only.',
        android: 'For now, the app is Android only.',
      },
    },
    sign: {
      title: 'Get the app here',
      text: 'Scan with your phone camera',
      code: 'QR code for the app',
    },
    shop: {
      title: 'We are open',
      text: 'Around the clock, on your phone.',
      board: 'OPEN',
    },
    basket: {
      label: 'Fill your basket',
      hint: 'Throw something in!',
      lines: {
        kochen_essen: 'Yum, tasty!',
        sport_bewegung: 'Let’s get moving!',
        kreativ_workshops: 'I’ll make it myself!',
        wellness_beauty: 'Time for a break!',
        kultur_events: 'Curtain up!',
        sonstiges: 'Something new!',
      },
      missed: ['So close!', 'Whoops!', 'Almost!'],
      out: 'Fine, back it goes.',
      full: 'Full! Now get the app.',
      again: 'Again',
    },
    offers: {
      title: 'Feeling spontaneous?',
      text: (time: string) => `Real offers, as of ${time}. You get your spot in the app.`,
      cities: 'City',
      until: (day: string) => `until ${day}`,
      original: 'instead of',
      none: (city: string) => `Nothing is free in ${city} right now. Check back later.`,
      more: (count: number, shown: string) =>
        count === 1 ? 'And 1 more in the app.' : `And ${shown} more in the app.`,
      many: 'And many more in the app.',
    },
    how: 'At 17:42 you have nothing planned, at 19:00 you’re in a cooking class. In between: one tap in the app and one code at the door.',
    faq: {
      ...lastingFaqEn,
      app: {
        question: 'Where do I get the app?',
        both: 'On the App Store for iPhone and on Google Play for Android.',
        scan: 'On a computer, scan the QR code at the top of this page with your phone camera.',
      },
      cities: {
        question: 'Which cities have offers?',
        answer: 'Münster and Cologne. The app shows you what is free right now.',
      },
      number: {
        question: 'I had taken a number. What now?',
        answer:
          'Just get the app, there is nothing else to do. We delete your number and your email address three months after the launch at the latest. You can do it right away at the top of this page: in the browser you used to take the number, or with the link in an email from us.',
      },
    },
    closing: {
      title: 'There is still room inside.',
      text: 'Get the app and see what is free today.',
    },
  },
};
