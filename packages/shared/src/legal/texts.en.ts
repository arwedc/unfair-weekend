import { LEGAL_RULES, type LegalFacts } from './facts';
import type { LegalPage, LegalText } from './types';

/** Englische Übersetzung von `texts.de.ts`, gleicher Aufbau. Bei Abweichungen gilt Deutsch. */
const rules = LEGAL_RULES;

const imprint = (f: LegalFacts): LegalText => ({
  title: 'Legal notice',
  sections: [
    {
      id: 'anbieter',
      title: 'Provider',
      blocks: [
        {
          facts: [
            { label: 'Company', value: f.name },
            { label: 'Address', value: f.address },
            { label: 'Represented by', value: f.representatives },
            { label: 'Email', value: f.email },
            ...(f.phone ? [{ label: 'Phone', value: f.phone }] : []),
            { label: 'Company register', value: f.register },
            ...(f.vatId ? [{ label: 'VAT ID', value: f.vatId }] : []),
          ],
        },
        'This legal notice covers the Hereinspaziert app and this website.',
      ],
    },
    {
      id: 'kontakt',
      title: 'Contact for users and authorities',
      blocks: [
        `Write to us at ${f.email}. This is also the single point of contact under Articles 11 and 12 of the Digital Services Act (DSA), both for everyone who uses Hereinspaziert and for authorities. A human reads your message. We answer in German and English.`,
      ],
    },
    {
      id: 'melden',
      title: 'Reporting illegal content',
      blocks: [
        'Offers and pictures come from our partners, reviews from guests. If you find something that breaks the law, please tell us. You can report a review in the app with the flag next to it.',
        `Please report anything else by email to ${f.email} and include:`,
        [
          'what it is about and where to find it, for example the name of the offer',
          'why you think it is illegal',
          'your name and email address',
          'a statement that your information is correct and complete to the best of your knowledge',
        ],
        'You will get a confirmation. A human then looks into the case. We will tell you what we decided and what you can do about it.',
      ],
    },
    {
      id: 'streitbeilegung',
      title: 'Dispute resolution',
      blocks: [
        'We do not take part in dispute resolution proceedings before a consumer arbitration board, and we are not obliged to.',
      ],
    },
    {
      id: 'quellen',
      title: 'Maps',
      blocks: [
        'Map in the app: OpenFreeMap, © OpenMapTiles, data from OpenStreetMap. We locate venues with data from OpenStreetMap, © OpenStreetMap contributors.',
      ],
    },
  ],
});

const privacy = (f: LegalFacts): LegalText => ({
  title: 'Privacy policy',
  intro:
    'This page explains which data we process when you use the Hereinspaziert app or our website, what we need it for and what you can decide.',
  sections: [
    {
      id: 'kurz',
      title: 'The essentials',
      blocks: [
        [
          'You can browse offers without an account.',
          'We show no ads, sell no data and do not track you across other apps or websites.',
          'Partners only see your first name, the first letter of your last name, the seats and the code. They do not see your email address.',
          'Your location stays on your phone.',
          'You can delete your account yourself at any time: [Here is how](konto-loeschen).',
        ],
      ],
    },
    {
      id: 'verantwortlich',
      title: 'Who is responsible',
      blocks: [
        `The controller is ${f.name}, ${f.address.replace('\n', ', ')}. You can reach us with any question about privacy at ${f.email}. Find out more about us in the [legal notice](impressum).`,
      ],
    },
    {
      id: 'aufruf',
      title: 'When you open the app or website',
      blocks: [
        'To deliver content to you, your device sends technical details: IP address, time, the address requested and details about device and browser. Our service providers record them in logs so that faults and attacks can be detected. The logs are deleted after 30 days at the latest.',
        'The basis is our legitimate interest in running the service safely (Art. 6(1)(f) GDPR).',
      ],
    },
    {
      id: 'konto',
      title: 'Your account',
      blocks: [
        'You need an account to get codes. For this we store:',
        [
          'first name, last name and email address',
          'your password, but only as a hash from which it cannot be recovered',
          'if you like: what you are interested in and a profile picture',
        ],
        'If you sign in with Google or Apple, they send us your name, your email address and an identifier, and Google also sends a link to your profile picture. We never learn your password. With Apple you can hide your email address.',
        'We need these details to provide your account (Art. 6(1)(b) GDPR). You can change or remove optional details in the app at any time.',
      ],
    },
    {
      id: 'codes',
      title: 'Codes, redeeming and no-shows',
      blocks: [
        'When you get a code, we store the offer, the seats, the time and what becomes of it: redeemed, cancelled, expired or no-show. On the guest list, the partner sees your first name, the first letter of your last name, the seats, the code and its status.',
        `If you miss ${rules.no_show_limit} bookings without cancelling first, you cannot get new codes for ${rules.block_days} days. The system sets this block automatically so that no seats stay empty. If it was a mistake, the partner can undo the entry, or you can write to us. A human will then look into your case.`,
        'The basis is our contract with you (Art. 6(1)(b) GDPR) and, for the block, also our legitimate interest in preventing misuse (point (f)).',
      ],
    },
    {
      id: 'push',
      title: 'Favourites and push notifications',
      blocks: [
        'If you save offers, venues or categories as favourites, we store that with your account.',
        'If you allow push notifications, we store an identifier for your device, the language of the app and the city you have chosen in the app. Notifications travel through the Expo service to Apple or Google.',
        'There are two kinds, which you switch on and off separately:',
        {
          facts: [
            {
              label: 'My bookings',
              value:
                'We remind you of bookings and expiring codes and tell you when something is cancelled.',
            },
            {
              label: 'New offers',
              value:
                'We write to you when there is something new at your favourite venues or matching your interests. This is advertising and only comes if you expressly allow it. We store the time of your consent as proof.',
            },
          ],
        },
        'The basis is your consent (Art. 6(1)(a) GDPR). You can withdraw it at any time in the app under Profile → Settings. If both kinds are off, we delete the identifier.',
      ],
    },
    {
      id: 'bewertungen',
      title: 'Reviews and reports',
      blocks: [
        'After redeeming a code you can review the venue. Everyone can then see your first name, the first letter of your last name, the offer, the stars, your text and the date (Art. 6(1)(b) GDPR).',
        'If you report a review, we store the reason and your text. Our team sees your email address so that we can answer you. The law requires us to do this (Art. 6(1)(c) GDPR).',
      ],
    },
    {
      id: 'standort',
      title: 'Location',
      blocks: [
        'The app only asks for your location if you allow it. It uses it to choose your city, show you on the map and work out distances. All of this happens on your phone: we do not receive or store your location. You can withdraw the permission in the settings of your phone (Art. 6(1)(a) GDPR).',
      ],
    },
    {
      id: 'karte',
      title: 'Map',
      blocks: [
        'The map loads its images from OpenFreeMap (Hyperknot Software Kft., Hungary). The service receives your IP address and the area you are looking at, but not your name or account. It says that it only stores IP addresses in case of errors and attacks, for 30 days at most. It uses Cloudflare (USA) for fast delivery.',
        'The basis is our legitimate interest in showing you where an offer takes place (Art. 6(1)(f) GDPR). If you open your maps app from there, its own rules apply.',
      ],
    },
    {
      id: 'statistik',
      title: 'Statistics',
      blocks: [
        'We count how often offers are viewed and how often codes are claimed, cancelled and redeemed. Partners only see totals. If you are signed in, we link a view to your account so that it is not counted twice. We delete this link after 90 days, and only the number remains.',
        'The basis is our legitimate interest in improving Hereinspaziert and showing partners what their offers achieve (Art. 6(1)(f) GDPR).',
      ],
    },
    {
      id: 'partner',
      title: 'If you register a business',
      blocks: [
        'For partners, we store the name and email address of the person who creates the login. Only our team can see them. We also store details about the business: name, address, description, logo, pictures and, if you like, phone and website. Everyone can see these once the business is approved.',
        'To find the address on the map, we ask services that work with OpenStreetMap: Photon (komoot GmbH, Germany) and Nominatim (OpenStreetMap Foundation, United Kingdom). They only receive the address.',
        'The basis is the contract with you (Art. 6(1)(b) GDPR).',
      ],
    },
    {
      id: 'warteliste',
      title: 'Waiting list',
      blocks: [
        'Before the launch you can join the queue on our website. We only use your email address for two things: we ask you to confirm it, and we write to you once when we launch. We also store your city, the figure you chose, what you are interested in, your language, who invited you, when you confirmed your address and when we wrote to you about the launch. Everyone can only see your number, your figure, your first interest and how many people you brought along.',
        'To prevent misuse, we keep a checksum of your internet connection and of your email address for one day. We do not store the IP address itself for this. Your browser stores the key to your place.',
        'The basis is your consent (Art. 6(1)(a) GDPR). You can leave the queue at any time, and we then delete your entry at once. If you do not confirm your address, we delete the entry seven days after our last email about it. We delete the whole list three months after the launch at the latest.',
      ],
    },
    {
      id: 'emails',
      title: 'Emails',
      blocks: [
        `We only send you emails that are part of the service: codes for signing in or for a new password, cancelled bookings and decisions that affect you. There is no advertising. They are sent through ${f.emailService}.`,
        'The basis is the contract with you (Art. 6(1)(b) GDPR).',
      ],
    },
    {
      id: 'bots',
      title: 'Protection against bots',
      blocks: [
        'When you sign in, sign up or join the waiting list, the Turnstile service (Cloudflare, Inc., USA) checks whether a human is filling in the form. It evaluates technical details such as IP address, browser and device.',
        'The basis is our legitimate interest in protecting accounts against automated attacks (Art. 6(1)(f) GDPR).',
      ],
    },
    {
      id: 'fehler',
      title: 'Error reports',
      blocks: [
        'If the app or the website crashes, it sends a report to Sentry (Functional Software, Inc., USA): what happened, which device, which system and which version. It does not contain your name, email address or codes. The reports are stored in Frankfurt am Main and deleted after 90 days at the latest.',
        'The basis is our legitimate interest in finding and fixing errors (Art. 6(1)(f) GDPR).',
      ],
    },
    {
      id: 'speicher',
      title: 'Cookies and storage on your device',
      blocks: [
        'We only store what the service needs to work (section 25(2) no. 2 TDDDG). That is why there is no cookie banner.',
        [
          'Website: cookies for signing in (“sb-…”, until you sign out) and for your language (“uw_locale”, one year)',
          'App: your sign-in and your active codes, both encrypted, plus language, city and settings. When you sign out, we delete the sign-in and the codes from the device.',
        ],
      ],
    },
    {
      id: 'empfaenger',
      title: 'Who processes data for us',
      blocks: [
        'These service providers work on our behalf and follow our instructions:',
        {
          facts: [
            {
              label: 'Supabase Pte. Ltd. (Singapore)',
              value: 'Database, sign-in and pictures, stored in Frankfurt am Main',
            },
            { label: f.webHost, value: 'Delivery of the website' },
            { label: f.emailService, value: 'Sending emails' },
            { label: '650 Industries, Inc. (Expo, USA)', value: 'Sending push notifications' },
            { label: 'Cloudflare, Inc. (USA)', value: 'Protection against bots' },
            { label: 'Functional Software, Inc. (Sentry, USA)', value: 'Error reports' },
          ],
        },
        'The following process data under their own responsibility: Apple and Google (sign-in, push notifications, app stores), OpenFreeMap (map) and the partner where you redeem a code.',
      ],
    },
    {
      id: 'sicherheit',
      title: 'How we protect data',
      blocks: [
        'The app and the website encrypt all data in transit. In the database, every table defines who may see what: guests only their own data, partners only their own venue. Only our team can access everything.',
      ],
    },
    {
      id: 'ausland',
      title: 'Data outside the EU',
      blocks: [
        'Some service providers are based outside the EU or can access data from there. For companies in the USA that are certified under the EU-US Data Privacy Framework, there is an adequacy decision by the European Commission. In all other cases we protect the transfer with the EU standard contractual clauses. You can ask us for a copy.',
      ],
    },
    {
      id: 'dauer',
      title: 'How long we keep data',
      blocks: [
        [
          'Account, favourites, reviews and profile picture: until you delete your account',
          'Codes: if you delete your account, they remain for the statistics without any link to you',
          'Notifications we sent: 30 days',
          'Which offers you viewed: 90 days',
          'Backups: 30 days at most',
          'Your emails to us: until everything is settled, three years at most',
        ],
        'If a law requires us to keep something for longer, that period applies.',
      ],
    },
    {
      id: 'rechte',
      title: 'Your rights',
      blocks: [
        `You can ask us to tell you what data we hold about you, to correct or delete it, to restrict its processing or to give it to you in a common format (Art. 15 to 20 GDPR). You can withdraw any consent for the future at any time. Write to us at ${f.email}.`,
        'You can also complain to a data protection authority, for example the [State Commissioner for Data Protection and Freedom of Information of North Rhine-Westphalia](https://www.ldi.nrw.de/beschwerde).',
      ],
    },
    {
      id: 'widerspruch',
      title: 'Your right to object',
      blocks: [
        `Where we process data because of a legitimate interest, you can object at any time on grounds relating to your particular situation (Art. 21 GDPR). Write to us at ${f.email}. We will then stop, unless there are compelling reasons not to.`,
      ],
    },
    {
      id: 'pflicht',
      title: 'Do you have to provide data?',
      blocks: [
        'No. But without a name and an email address we cannot create an account, and there are no codes without an account. You can still browse the offers.',
      ],
    },
    {
      id: 'alter',
      title: 'Minimum age',
      blocks: [
        'You can create an account from the age of 16. If we learn that someone is younger, we delete the account.',
      ],
    },
    {
      id: 'aenderungen',
      title: 'Changes',
      blocks: [
        'If something changes at Hereinspaziert, we update this text. We announce important changes in advance in the app or by email.',
      ],
    },
  ],
});

const ranking = [
  'You see the offers in the city you chose. What starts or ends next comes first. Filters and search narrow the list down but do not change this order.',
  'The start page of the app also has rows with their own rule:',
  [
    '“Last minute”: still possible today, the next one first',
    '“Trending now”: the most seats taken first',
    '“Community favourites”: venues with at least 4.5 stars, the best first',
    '“Mega deals” and “Deal of the day”: the highest percentage discount first',
    '“Fresh drops”: the newest first',
    '“Bring your crew”: at least two seats free',
    '“Steals”: the lowest price first',
  ],
] as const;

const terms = (f: LegalFacts): LegalText => ({
  title: 'Terms of use',
  intro:
    'These rules apply when you use the Hereinspaziert app. For businesses, the [partner terms](partnerbedingungen) apply.',
  sections: [
    {
      id: 'worum',
      title: 'What this is about',
      blocks: [
        'Hereinspaziert shows short-notice, discounted offers from businesses in your city, our partners. You get a code in the app, go there and pay the reduced price on site. The app and the codes are free of charge.',
        `Hereinspaziert is run by ${f.name}. You will find all details in the [legal notice](impressum).`,
      ],
    },
    {
      id: 'konto',
      title: 'Your account',
      blocks: [
        [
          'You are at least 16 years old. If you are not yet 18, you may need your parents’ consent for the offer itself.',
          'Your details are correct, and you only have one account.',
          'You keep your password to yourself.',
        ],
        'You can delete your account at any time: [Here is how](konto-loeschen).',
      ],
    },
    {
      id: 'codes',
      title: 'Getting and redeeming codes',
      blocks: [
        [
          'A code keeps the seats you chose for you at the price shown.',
          'For an event, you redeem it from one hour before it starts until it ends. For a period, you redeem it at any time during that period.',
          'You pay the partner directly. We do not take any money.',
          'A code has no cash value. You may not sell it.',
          `You get one code per offer. You can have at most ${rules.max_active_vouchers} active codes and get at most ${rules.max_claims_per_day} within 24 hours.`,
        ],
      ],
    },
    {
      id: 'storno',
      title: 'Cancelling and no-shows',
      blocks: [
        `If you cannot make it, cancel the code in the app so that someone else can have the seat. For events you can do this until ${rules.cancel_deadline_hours} hours before the start, for periods at any time.`,
        `If you miss ${rules.no_show_limit} bookings without cancelling, you cannot get new codes for ${rules.block_days} days. If it was a mistake, talk to the partner or write to us. We look into it and lift the block if you are right.`,
        'If the partner cancels, we cancel your code and let you know.',
      ],
    },
    {
      id: 'rolle',
      title: 'What we do and what the partner does',
      blocks: [
        'We are an intermediary. Your contract for the class, the meal or the treatment is with the partner, not with us. The partner is responsible for the offer: for the details, the price, how it is carried out and safety.',
        'All partners have told us that they act as traders. Consumer law therefore applies to your contract with them. Any claims from that contract are against the partner, not against us.',
      ],
    },
    {
      id: 'reihenfolge',
      title: 'Which offers come first',
      blocks: [...ranking, 'Nobody can buy a better position.'],
    },
    {
      id: 'bewertungen',
      title: 'Reviews',
      blocks: [
        'You can only leave a review after redeeming a code with the partner, and only once per venue. This is how we make sure that reviews come from real guests. We show good and bad ones. Partners can report reviews but cannot remove them.',
      ],
    },
    {
      id: 'verboten',
      title: 'What is not allowed',
      blocks: [
        [
          'insults, hate, threats, deliberate falsehoods and advertising in reviews',
          'publishing other people’s data',
          'selling codes or getting them in bulk with software',
          'disrupting or bypassing the technology behind Hereinspaziert',
        ],
      ],
    },
    {
      id: 'pruefung',
      title: 'How we check content',
      blocks: [
        'We approve every business individually. We do not check offers and reviews in advance, only when we notice something or someone reports it. If you report a review, you stop seeing it immediately. A person on our team, not a program, decides whether it disappears for everyone.',
        'If we remove something of yours or block your account, we write to you and explain why. If you disagree, reply to the email. We will then look at the case again. You can also go to court at any time.',
      ],
    },
    {
      id: 'ende',
      title: 'Leaving and blocking',
      blocks: [
        'You can stop at any time and delete your account. We can end the contract with 14 days’ notice. If you seriously break these rules, we can block your account immediately.',
      ],
    },
    {
      id: 'verfuegbarkeit',
      title: 'If something does not work',
      blocks: [
        'We do our best but cannot promise that Hereinspaziert is always available. We may change or discontinue features. Codes you already have remain valid.',
      ],
    },
    {
      id: 'haftung',
      title: 'Liability',
      blocks: [
        'We are liable without limit for intent and gross negligence, for injury to life, body or health and under the German Product Liability Act.',
        'In cases of slight negligence, we are only liable if we breach a duty that you must be able to rely on when using Hereinspaziert, and only for damage that is typically to be expected.',
      ],
    },
    {
      id: 'aenderungen',
      title: 'Changes to these rules',
      blocks: [
        'If we want to change these rules, we tell you at least four weeks in advance in the app or by email. The new rules only apply to you once you agree. If you do not agree, we can end the contract with 14 days’ notice.',
      ],
    },
    {
      id: 'recht',
      title: 'Law and disputes',
      blocks: [
        'German law applies. If you live in another EU country, the mandatory rules there protect you as well. We do not take part in proceedings before a consumer arbitration board.',
        'For the app itself, the rules of the app store you downloaded it from apply as well.',
      ],
    },
  ],
});

const partnerTerms = (f: LegalFacts): LegalText => ({
  title: 'Partner terms',
  intro: `These terms apply between ${f.name} (“we”) and businesses that publish offers on Hereinspaziert (“partner” or “you”). For guests, the [terms of use](nutzungsbedingungen) apply.`,
  sections: [
    {
      id: 'geltung',
      title: 'Who they apply to',
      blocks: [
        'You can only become a partner if you act for a business (trader under section 14 of the German Civil Code). You confirm this when you sign up. The contract starts when we approve your venue. There is no right to be approved. Your own terms and conditions do not apply.',
      ],
    },
    {
      id: 'kosten',
      title: 'What it costs',
      blocks: [
        'Nothing. There is no fee, no commission and no minimum term. If that is to change, we tell you at least 30 days in advance. You only pay if you expressly agree.',
      ],
    },
    {
      id: 'zugang',
      title: 'Your login',
      blocks: [
        'Every venue has its own login. Only give the password to staff who need it. Keep name, address and contact details up to date.',
      ],
    },
    {
      id: 'angebote',
      title: 'Your offers',
      blocks: [
        [
          `The original price is the price you really charge otherwise. The discount is at least ${rules.min_discount_percent}%.`,
          'All prices are final prices per seat, including taxes and extra costs.',
          'Text and pictures show what guests get. Important restrictions are in the text, for example a minimum age.',
          'You have all necessary permits and follow the law, for example on hygiene, youth protection and safety.',
          'An offer goes live as soon as you save it. We do not check it first.',
        ],
      ],
    },
    {
      id: 'codes',
      title: 'Codes and cancellations',
      blocks: [
        [
          'A valid code is a firm promise. You keep the seats free and do not charge more than the price shown.',
          'You only mark guests as “no-show” if they really were not there. A guest may be blocked because of it. You can undo a mistake until 48 hours after the end.',
          'You can cancel at any time. We then cancel the codes and tell the guests. They see your reason.',
        ],
      ],
    },
    {
      id: 'vertrag',
      title: 'Your contract with guests',
      blocks: [
        'Your contract for the service is directly with the guest. You take the payment, issue receipts, pay taxes, deal with complaints and provide the information required by law.',
        'If someone makes a claim against us because your offer or pictures break the law or infringe the rights of others, you cover the costs, provided you are responsible for the breach.',
      ],
    },
    {
      id: 'inhalte',
      title: 'Texts, pictures and logo',
      blocks: [
        'What you upload remains yours. You allow us to show it in the app, on the website and in our advertising for Hereinspaziert, and to resize or crop it for this purpose. We do not pay for this, and the permission ends with the contract.',
        'Only upload what you are allowed to use. If people are recognisable, you need their consent.',
      ],
    },
    {
      id: 'reihenfolge',
      title: 'Which offers come first',
      blocks: [
        ...ranking,
        'Money cannot influence this. We have no offers of our own that we could favour.',
      ],
    },
    {
      id: 'bewertungen',
      title: 'Reviews',
      blocks: [
        'Guests can review your venue once they have redeemed a code. Do not buy reviews and do not offer anything in return for them. If one breaks the rules, report it in the portal and we will check it. We do not remove a review just because it is bad.',
      ],
    },
    {
      id: 'daten',
      title: 'Who sees which data',
      blocks: [
        'In the portal you see your offers, the guest lists (first name, first letter of the last name, seats, code and status), your reviews and totals such as views and redeemed codes. You do not get guests’ email addresses.',
        'You only use guest lists for the event in question. You destroy printouts and copies afterwards. You are responsible for whatever you do with data yourself.',
        'We see the same data and use it to run and improve Hereinspaziert. We only pass it on to service providers who work for us. You no longer have access to the data after the contract ends. Tell us beforehand if you need anything.',
      ],
    },
    {
      id: 'massnahmen',
      title: 'When we remove offers or block venues',
      blocks: [
        'We can remove an offer or block your venue if',
        [
          'an offer breaks the law or these terms',
          'details about the business, price or service are wrong',
          'you refuse valid codes or charge more than shown',
          'you often cancel at short notice or wrongly mark guests as “no-show”',
          'guests are in danger',
          'an authority or a court demands it',
        ],
        'You will get an email with the reasons at that moment at the latest. If you disagree, reply to it. We will check again and undo the measure if you are right.',
      ],
    },
    {
      id: 'ende',
      title: 'Ending the contract',
      blocks: [
        `You can end the contract at any time without notice, an email to ${f.email} is enough. You still honour codes that guests already have.`,
        'We can end it with 30 days’ notice and tell you the reasons. We can only do so without notice if a law requires it or if you have repeatedly broken these terms.',
      ],
    },
    {
      id: 'beschwerden',
      title: 'Complaints',
      blocks: [
        `If you are unhappy with something, write to us at ${f.email}. A person on our team will look after it and answer you.`,
      ],
    },
    {
      id: 'kanaele',
      title: 'Where we show your offer',
      blocks: [
        'In the app, on our website and on our social media pages. We do not distribute your offer through other companies, and we do not sell anything on top of it.',
      ],
    },
    {
      id: 'haftung',
      title: 'Liability',
      blocks: [
        'We are liable without limit for intent and gross negligence, for injury to life, body or health and under the German Product Liability Act.',
        'In cases of slight negligence, we are only liable if we breach an essential contractual duty, and only for damage that is foreseeable and typical. We do not promise a certain number of guests.',
      ],
    },
    {
      id: 'aenderungen',
      title: 'Changes to these terms',
      blocks: [
        'We send you changes by email at least 15 days in advance, earlier for major changes. If you do not agree, you can end the contract before then. If you continue to use Hereinspaziert afterwards, the new terms apply.',
      ],
    },
    {
      id: 'schluss',
      title: 'Finally',
      blocks: [
        'German law applies, excluding the UN Convention on Contracts for the International Sale of Goods. If you are a merchant, the place of jurisdiction is our registered office. If one rule is invalid, the others remain in force.',
      ],
    },
  ],
});

export const LEGAL_TEXTS_EN: Record<LegalPage, (facts: LegalFacts) => LegalText> = {
  impressum: imprint,
  datenschutz: privacy,
  nutzungsbedingungen: terms,
  partnerbedingungen: partnerTerms,
};
