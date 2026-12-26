import { WAITLIST_CONFIRM_DAYS } from '@repo/shared';
import type { Widen } from '../widen';

/**
 * Öffentliche Startseite für Nutzer, vor dem Start. Nur echte Zahlen und nur Aussagen, die in
 * docs/SPEC.md stehen. Eine Nummer in der Schlange bringt keinen Vorteil, also nie einen versprechen.
 */
export const startDe = {
  metaTitle: 'Freie Plätze in Münster und Köln, kurzfristig und günstiger',
  metaDescription:
    'Kochkurs, Yoga, Töpfern: Mit Kiepn holst du dir freie Plätze in deiner Stadt zum Sonderpreis. Bald geht es los in Münster und Köln. Zieh dir jetzt eine Nummer.',
  nav: {
    label: 'Auf dieser Seite',
    how: 'So geht’s',
    faq: 'Fragen',
    business: 'Für Unternehmen',
  },
  legal: { imprint: 'Impressum', privacy: 'Datenschutz' },
  join: 'Nummer ziehen',
  hero: {
    /** `marked` bekommt einen Markerstrich. */
    title: { before: 'Stell dich', marked: 'ruhig', after: 'an.' },
    text: 'Kiepn bringt freie Plätze aus deiner Stadt aufs Handy: Kochkurs, Yoga, Töpfern, kurzfristig und zum Sonderpreis. In Münster und Köln geht es bald los.',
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
    noDate: 'Das Datum hängt hier, sobald es feststeht.',
    date: (day: string, time: string) => `${day} um ${time} Uhr`,
    /** Aufkleber am Laden, die Zahl steht groß darüber. */
    partners: (count: number): string =>
      count === 1 ? 'Unternehmen macht mit' : 'Unternehmen machen mit',
  },
  /** Schaufenster: die eigene Figur zum Umziehen und Mitnehmen. */
  figure: {
    label: 'Deine Figur',
    /** Das ruft die Figur, solange man noch keinen Platz hat und wenn man schon einen hat. */
    hint: 'Zieh mich um und dann in die Schlange!',
    hintOwn: 'Zieh mich um!',
    parts: { head: 'Kopf', hair: 'Haare', skin: 'Haut', top: 'Oberteil', legs: 'Hose' },
    shoes: 'Schuhe',
    change: (part: string) => `${part} wechseln`,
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
    note: 'Wir schicken dir eine Mail zum Bestätigen und eine zum Start von Kiepn, mehr nicht. Austragen kannst du dich jederzeit. Andere sehen nur deine Nummer und deine Figur.',
    already:
      'Diese Adresse steht schon in der Schlange. Deinen Platz findest du in dem Browser, in dem du ihn gezogen hast, oder über den Link in einer Mail von uns.',
    alreadySent:
      'Diese Adresse steht schon in der Schlange. Wir haben dir die Mail zum Bestätigen noch mal geschickt. Über den Link darin kommst du zu deinem Platz.',
    back: 'Zurück',
  },
  place: {
    /** Überschrift direkt nach dem Ziehen und nach dem Stempeln, sonst `title`. */
    done: 'Das war’s schon!',
    doneText: (number: number) => `Nummer ${number} gehört dir, mehr musst du nicht tun.`,
    title: (number: number) => `Nummer ${number} gehört dir.`,
    ahead: (count: number) =>
      count === 0
        ? 'Du stehst ganz vorn.'
        : count === 1
          ? '1 Person steht vor dir.'
          : `${count.toLocaleString('de-DE')} Leute stehen vor dir.`,
    behind: (count: number) =>
      count === 0 ? 'Hinter dir ist noch Platz.' : `${count.toLocaleString('de-DE')} hinter dir.`,
    mail: 'Zum Start bekommst du eine Mail von uns.',
    /** Der Versand ist noch aus, die Mail zum Bestätigen kommt später. */
    mailLater: 'Deine Adresse bestätigst du später mit einer Mail von uns.',
    /** Die Mail zum Bestätigen ist unterwegs. Die Adresse steht fett zwischen den beiden Teilen. */
    waiting: 'Fast fertig: Schau in dein Postfach.',
    waitingText: {
      before: 'An ',
      after: (number: number) =>
        ` haben wir dir eine Mail geschickt. Bestätige darin deine Adresse, dann gehört Nummer ${number} dir.`,
    },
    waitingHint: `Nichts da? Schau auch im Spam-Ordner. Nach ${WAITLIST_CONFIRM_DAYS} Tagen ohne Bestätigung wird dein Platz wieder frei.`,
    resend: 'Noch mal schicken',
    resent: 'Ist unterwegs.',
    resendLater: 'Gerade verschicken wir keine Mails. Versuch es später noch einmal.',
    finish: 'Alles klar',
    share: 'Wen mitbringen',
    copied: 'Link kopiert',
    copy: 'Link kopieren',
    shareText: 'Ich stehe bei Kiepn schon in der Schlange. Stell dich zu mir:',
    basketHint:
      'Für jede Person, die über deinen Link kommt, trägt deine Figur etwas in der Kiepe.',
    basketCount: (count: number) =>
      count === 1 ? 'Schon 1 Person mitgebracht.' : `Schon ${count} Leute mitgebracht.`,
    wishes: 'Freiwillig: Worauf hast du Lust?',
    wishesHint: 'Was du zuletzt antippst, trägt deine Figur in der Hand.',
    leaveHint: 'Doch nicht dabei?',
    leaveHintWaiting: 'Adresse falsch oder doch nicht dabei?',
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
      before: 'Drück ihn auf deinen Zettel. Damit bestätigst du, dass ',
      /** Falls die Adresse fehlt. */
      address: 'die E-Mail-Adresse',
      after: ' dir gehört.',
    },
    drag: 'Zieh mich auf den Zettel!',
    press: 'Adresse bestätigen',
    done: 'Sitzt!',
    failed: 'Das hat nicht geklappt. Versuch es gleich noch einmal.',
    notMe: 'Das war ich nicht',
    /** Steht im Kreis auf dem Abdruck. */
    mark: 'BESTÄTIGT',
  },
  how: {
    title: 'Probier’s gleich hier aus.',
    text: 'So holst du dir später in der App einen Platz. Das Angebot ist nur ein Beispiel.',
    steps: [
      {
        title: 'Angebot finden',
        text: 'Lokale Unternehmen stellen freie Plätze kurzfristig und günstiger ein. Du stöberst nach Lust und Zeit.',
      },
      {
        title: 'Code holen',
        text: 'Ein Tipp, und dein Platz ist sicher. Kiepn kostet dich nichts, du zahlst nur den Sonderpreis.',
      },
      {
        title: 'Vor Ort zeigen',
        text: 'Handy hinhalten, scannen lassen, reingehen. Doch keine Zeit? Dann gibst du den Platz wieder frei.',
      },
    ],
    sample: {
      title: 'Pasta-Abend für Einsteiger',
      when: 'heute, 19:00',
      venue: 'Beispiel-Kochschule',
      holder: 'Dein Platz',
    },
    get: 'Code holen',
    scanner: 'Handy der Kochschule',
    drag: 'Zieh dein Ticket nach oben',
    show: 'Ticket vorzeigen',
    done: 'Eingelöst!',
    doneText: 'Viel Spaß beim Kochen.',
    again: 'Noch mal',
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
    text: 'Etwas Neues ausprobieren oder einfach mal wieder raus: Das hier findest du bei Kiepn.',
  },
  name: {
    title: 'Kiepn kommt von Kiepe.',
    text: 'So heißt der Korb, in dem Kiepenkerle früher ihre Waren auf dem Rücken in die Stadt trugen. Heute stecken freie Plätze darin.',
  },
  business: {
    title: 'Dein Laden fehlt noch im Regal?',
    text: 'Kochschule, Studio, Werkstatt oder Museum: Biete deine freien Plätze in Münster oder Köln an.',
    link: 'Partner werden',
  },
  faq: {
    title: 'Häufige Fragen',
    items: [
      {
        question: 'Was ist Kiepn?',
        answer:
          'Eine App für freie Plätze in deiner Stadt. Lokale Unternehmen stellen sie kurzfristig und zum Sonderpreis ein, zum Beispiel Kochkurse, Yoga oder Kultur. Du sicherst dir einen Platz per Code und gehst einfach hin.',
      },
      {
        question: 'Was kostet mich das?',
        answer:
          'Nichts. Es gibt kein Abo und keine Gebühren. Du zahlst nur den vergünstigten Preis für das Angebot.',
      },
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
      {
        question: 'Kann ich einen Platz wieder absagen?',
        answer:
          'Ja, bei festen Terminen bis zur Stornofrist kurz vor Beginn. Dein Platz wird dann für jemand anderen frei. Wer öfter ohne Absage nicht kommt, kann eine Weile keine Codes holen.',
      },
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
};

export const startEn: Widen<typeof startDe> = {
  metaTitle: 'Last-minute spots in Münster and Cologne for less',
  metaDescription:
    'Cooking classes, yoga, pottery: Kiepn gets you free spots in your city at a special price. Opening soon in Münster and Cologne. Take a number now.',
  nav: {
    label: 'On this page',
    how: 'How it works',
    faq: 'Questions',
    business: 'For businesses',
  },
  legal: { imprint: 'Legal notice', privacy: 'Privacy' },
  join: 'Take a number',
  hero: {
    title: { before: 'Go on,', marked: 'join', after: 'the queue.' },
    text: 'Kiepn puts free spots from your city on your phone: cooking classes, yoga, pottery, at short notice and at a special price. We are opening soon in Münster and Cologne.',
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
    noDate: 'The date goes up here as soon as it is set.',
    date: (day: string, time: string) => `${day} at ${time}`,
    partners: (count: number): string =>
      count === 1 ? 'business on board' : 'businesses on board',
  },
  figure: {
    label: 'Your figure',
    hint: 'Dress me up, then drag me into the queue!',
    hintOwn: 'Dress me up!',
    parts: { head: 'Head', hair: 'Hair', skin: 'Skin', top: 'Top', legs: 'Trousers' },
    shoes: 'Shoes',
    change: (part: string) => `Change: ${part}`,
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
    note: 'We send you one email to confirm and one when Kiepn opens, that is all. You can leave at any time. Others only see your number and your figure.',
    already:
      'This address is already in the queue. You will find your spot in the browser you used to take the number, or with the link in an email from us.',
    alreadySent:
      'This address is already in the queue. We have sent you the confirmation email again. The link in it takes you to your spot.',
    back: 'Back',
  },
  place: {
    done: "That's it!",
    doneText: (number: number) => `Number ${number} is yours, there is nothing else to do.`,
    title: (number: number) => `Number ${number} is yours.`,
    ahead: (count: number) =>
      count === 0
        ? 'You are first in line.'
        : count === 1
          ? '1 person is ahead of you.'
          : `${count.toLocaleString('en-GB')} people are ahead of you.`,
    behind: (count: number) =>
      count === 0
        ? 'There is still room behind you.'
        : `${count.toLocaleString('en-GB')} behind you.`,
    mail: 'You will get an email from us when we open.',
    mailLater: 'You will confirm your address later with an email from us.',
    waiting: 'Almost done: check your inbox.',
    waitingText: {
      before: 'We have sent an email to ',
      after: (number: number) => `. Confirm your address in it and number ${number} is yours.`,
    },
    waitingHint: `Nothing there? Check your spam folder too. After ${WAITLIST_CONFIRM_DAYS} days without confirmation your spot goes back.`,
    resend: 'Send it again',
    resent: 'On its way.',
    resendLater: 'We are not sending emails right now. Please try again later.',
    finish: 'All right',
    share: 'Bring someone',
    copied: 'Link copied',
    copy: 'Copy link',
    shareText: 'I am already in the queue at Kiepn. Come and join me:',
    basketHint:
      'For everyone who joins with your link, your figure carries something in its basket.',
    basketCount: (count: number) =>
      count === 1 ? '1 person brought along so far.' : `${count} people brought along so far.`,
    wishes: 'Optional: what are you up for?',
    wishesHint: 'Your figure carries whatever you tapped last.',
    leaveHint: 'Changed your mind?',
    leaveHintWaiting: 'Wrong address or changed your mind?',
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
      before: 'Press it onto your ticket. This confirms that ',
      address: 'the email address',
      after: ' is yours.',
    },
    drag: 'Drag me onto the ticket!',
    press: 'Confirm address',
    done: 'Spot on!',
    failed: "That didn't work. Please try again in a moment.",
    notMe: 'That wasn’t me',
    mark: 'CONFIRMED',
  },
  how: {
    title: 'Try it right here.',
    text: 'This is how you will get a spot in the app. The offer is just an example.',
    steps: [
      {
        title: 'Find an offer',
        text: 'Local businesses offer free spots at short notice and for less. Browse whatever suits your mood and time.',
      },
      {
        title: 'Get a code',
        text: 'One tap and your spot is safe. Kiepn costs you nothing, you only pay the special price.',
      },
      {
        title: 'Show it on site',
        text: 'Hold out your phone, get scanned, walk in. No time after all? Then you give the spot back.',
      },
    ],
    sample: {
      title: 'Pasta night for beginners',
      when: 'today, 19:00',
      venue: 'Example cooking school',
      holder: 'Your spot',
    },
    get: 'Get code',
    scanner: 'The cooking school’s phone',
    drag: 'Drag your ticket up',
    show: 'Show ticket',
    done: 'Redeemed!',
    doneText: 'Enjoy the cooking.',
    again: 'Again',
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
    text: 'Try something new or simply get out again: this is what you will find on Kiepn.',
  },
  name: {
    title: 'Kiepn comes from Kiepe.',
    text: 'That is the basket in which travelling traders once carried their goods into town on their backs. Today it is full of free spots.',
  },
  business: {
    title: 'Is your place missing from the shelf?',
    text: 'Cooking school, studio, workshop or museum: offer your free spots in Münster or Cologne.',
    link: 'Become a partner',
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        question: 'What is Kiepn?',
        answer:
          'An app for free spots in your city. Local businesses offer them at short notice and at a special price, for example cooking classes, yoga or culture. You grab a spot with a code and just go.',
      },
      {
        question: 'What does it cost me?',
        answer:
          'Nothing. There is no subscription and there are no fees. You only pay the reduced price of the offer.',
      },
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
      {
        question: 'Can I cancel a spot?',
        answer:
          'Yes, for fixed dates until the cancellation deadline shortly before the start. Your spot is then free for someone else. If you repeatedly don’t show up without cancelling, you can’t get codes for a while.',
      },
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
};
