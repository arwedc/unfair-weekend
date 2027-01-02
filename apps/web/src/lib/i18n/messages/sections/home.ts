import type { Widen } from '../widen';

/**
 * Öffentliche Startseite für Partner. Nur Aussagen, die in docs/SPEC.md stehen: keine Zahlen zu
 * Nutzern oder Partnern, nichts zu Kosten.
 */
export const homeDe = {
  metaTitle: 'Freie Plätze? Mach ein Angebot draus.',
  metaDescription:
    'Mit Hereinspaziert füllst du freie Plätze in Münster und Köln: Angebot anlegen, Code in der App, vor Ort einlösen.',
  nav: {
    label: 'Auf dieser Seite',
    footerLabel: 'Weitere Links',
    how: 'So läuft es ab',
    features: 'Funktionen',
    faq: 'Fragen',
  },
  login: 'Anmelden',
  join: 'Partner werden',
  contact: 'Kontakt',
  hero: {
    /** Frage und Antwort. Umbrochen wird nur nach `start`, `marked` bekommt einen Markerstrich. */
    title: {
      question: 'Freie Plätze?',
      start: 'Mach ein',
      before: '',
      marked: 'Angebot',
      after: 'draus.',
    },
    text: 'Mit Hereinspaziert bietest du freie Plätze kurzfristig und günstiger an, in Münster und Köln. Leute aus deiner Stadt holen sich in der App einen Code und lösen ihn bei dir ein.',
    note: 'Wir prüfen jeden Antrag persönlich.',
  },
  how: {
    title: 'In drei Schritten zu mehr Gästen',
    /** Titel im gezeichneten Formular. */
    sample: 'Pasta-Abend für Einsteiger',
    seats: 'Plätze',
    steps: [
      {
        title: 'Angebot anlegen',
        text: 'Titel, Zeit, Preis und Plätze eintragen. Nach dem Veröffentlichen steht es sofort in der App.',
      },
      {
        title: 'Leute holen sich einen Code',
        text: 'Du siehst jederzeit, wie viele Plätze vergeben sind und wer kommt.',
      },
      {
        title: 'Vor Ort einlösen',
        text: 'QR-Code mit der Handy-Kamera scannen oder den Kurzcode eintippen. Fertig.',
      },
    ],
  },
  features: {
    title: 'Alles dabei für den Tag selbst',
    text: 'Du brauchst kein Extra-Gerät und keine App. Dein Browser am Handy oder Rechner reicht.',
    guests: {
      title: 'Gästeliste zum Abhaken',
      text: 'Namen, Plätze und Kurzcodes auf einen Blick. Beim Eintreffen tippst du auf „Einlösen“.',
      sample: [
        { name: 'Mia K.', seats: '2 Plätze', done: true },
        { name: 'Jonas B.', seats: '1 Platz', done: true },
        { name: 'Aylin D.', seats: '3 Plätze', done: false },
      ],
      redeemed: 'Eingelöst',
      redeem: 'Einlösen',
    },
    templates: {
      title: 'Vorlagen für Wiederkehrendes',
      text: 'Einmal speichern, beim nächsten Mal nur noch den Termin wählen.',
    },
    period: {
      title: 'Termin oder Zeitraum',
      text: 'Ein fester Abend oder bis zu 90 Tage, in denen der Code gilt.',
    },
    reviews: {
      title: 'Echte Bewertungen',
      text: 'Bewerten kann nur, wer seinen Code bei dir eingelöst hat.',
    },
    cancel: {
      title: 'Absagen mit einem Klick',
      text: 'Fällt etwas aus, bekommen alle mit einem Code automatisch Bescheid.',
    },
  },
  categories: {
    title: 'Passt zu dem, was du machst',
    text: 'Vom Kochkurs bis zur Massage: Hauptsache, die Leute kommen zu dir.',
  },
  basket: {
    title: 'Was ist eigentlich eine Kiepe?',
    text: 'So heißt der Korb, in dem Kiepenkerle früher ihre Waren auf dem Rücken in die Stadt trugen. Bei uns steckt darin, was du anbietest.',
  },
  faq: {
    title: 'Häufige Fragen',
    items: [
      {
        question: 'Wer kann mitmachen?',
        answer:
          'Unternehmen in Münster und Köln, zu denen man hingeht: Kochschulen, Studios, Werkstätten, Cafés, Museen und viele mehr.',
      },
      {
        question: 'Wie werde ich Partner?',
        answer:
          'Du legst ein Konto an und trägst dein Unternehmen und deinen Standort ein. Wir prüfen die Angaben persönlich. Nach der Freischaltung kannst du Angebote veröffentlichen.',
      },
      {
        question: 'Wie viel Rabatt muss ich geben?',
        answer:
          'Es gibt einen Mindestrabatt, damit sich jedes Angebot lohnt. Wie hoch er gerade ist, siehst du beim Anlegen. Preis und Plätze legst du selbst fest.',
      },
      {
        question: 'Was ist, wenn jemand nicht kommt?',
        answer:
          'Du markierst die Person auf der Gästeliste als nicht erschienen. Wer das mehrmals macht, wird eine Zeit lang gesperrt.',
      },
      {
        question: 'Kann ich ein Angebot wieder absagen?',
        answer:
          'Ja, jederzeit. Alle aktiven Codes werden storniert und die Leute werden benachrichtigt.',
      },
    ],
  },
  closing: {
    title: 'Dein nächster freier Platz ist schnell vergeben.',
    text: 'Konto anlegen, Unternehmen eintragen, nach der Freischaltung loslegen.',
  },
  footer: 'Angebote für Münster und Köln',
};

export const homeEn: Widen<typeof homeDe> = {
  metaTitle: 'Empty spots? Turn them into an offer.',
  metaDescription:
    'Fill empty spots in Münster and Cologne with Hereinspaziert: create an offer, people get a code in the app, redeem it at your venue.',
  nav: {
    label: 'On this page',
    footerLabel: 'More links',
    how: 'How it works',
    features: 'Features',
    faq: 'Questions',
  },
  login: 'Log in',
  join: 'Become a partner',
  contact: 'Contact',
  hero: {
    title: {
      question: 'Empty spots?',
      start: 'Turn them',
      before: 'into an',
      marked: 'offer.',
      after: '',
    },
    text: 'Hereinspaziert lets you offer empty spots at short notice and at a lower price, in Münster and Cologne. People in your city get a code in the app and redeem it at your venue.',
    note: 'We review every application personally.',
  },
  how: {
    title: 'Three steps to more guests',
    sample: 'Pasta night for beginners',
    seats: 'Spots',
    steps: [
      {
        title: 'Create an offer',
        text: 'Enter title, time, price and spots. Once published, it shows up in the app right away.',
      },
      {
        title: 'People get a code',
        text: 'You can always see how many spots are taken and who is coming.',
      },
      {
        title: 'Redeem on site',
        text: 'Scan the QR code with your phone camera or type in the short code. Done.',
      },
    ],
  },
  features: {
    title: 'Everything you need on the day',
    text: 'No extra device and no app needed. The browser on your phone or computer is enough.',
    guests: {
      title: 'Guest list to check off',
      text: 'Names, spots and short codes at a glance. Tap “Redeem” when people arrive.',
      sample: [
        { name: 'Mia K.', seats: '2 spots', done: true },
        { name: 'Jonas B.', seats: '1 spot', done: true },
        { name: 'Aylin D.', seats: '3 spots', done: false },
      ],
      redeemed: 'Redeemed',
      redeem: 'Redeem',
    },
    templates: {
      title: 'Templates for regular offers',
      text: 'Save it once, next time you only pick the date.',
    },
    period: {
      title: 'Fixed date or period',
      text: 'One evening, or up to 90 days during which the code is valid.',
    },
    reviews: {
      title: 'Real reviews',
      text: 'Only people who redeemed their code at your venue can leave a review.',
    },
    cancel: {
      title: 'Cancel with one click',
      text: 'If something falls through, everyone with a code is notified automatically.',
    },
  },
  categories: {
    title: 'Fits what you do',
    text: 'From cooking classes to massages: what matters is that people come to you.',
  },
  basket: {
    title: 'What is the basket about?',
    text: 'It is called a “Kiepe”. Pedlars once carried it on their backs to bring goods into town. Ours holds whatever you have to offer.',
  },
  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        question: 'Who can join?',
        answer:
          'Businesses in Münster and Cologne that people visit: cookery schools, studios, workshops, cafés, museums and many more.',
      },
      {
        question: 'How do I become a partner?',
        answer:
          'Create an account and enter your business and venue. We review the details personally. Once you are approved, you can publish offers.',
      },
      {
        question: 'How big does the discount have to be?',
        answer:
          'There is a minimum discount so that every offer is worth it. You can see the current value when you create an offer. You set the price and the number of spots yourself.',
      },
      {
        question: "What if someone doesn't show up?",
        answer:
          'You mark the person as a no-show on the guest list. Anyone who does this several times is blocked for a while.',
      },
      {
        question: 'Can I cancel an offer?',
        answer: 'Yes, at any time. All active codes are cancelled and people are notified.',
      },
    ],
  },
  closing: {
    title: 'Your next empty spot will be gone in no time.',
    text: 'Create an account, add your business, start once you are approved.',
  },
  footer: 'Offers in Münster and Cologne',
};
