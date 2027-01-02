import type { Widen } from '../widen';

/** Rahmen der Rechtstexte und „Konto löschen“. Die Texte selbst stehen in `@repo/shared/legal`. */
export const legalDe = {
  navLabel: 'Rechtliches',
  contents: 'Inhalt',
  updated: (date: string) => `Stand: ${date}`,
  /** Nur in der Übersetzung: welche Fassung gilt. */
  translation: '',
  draftTitle: 'Entwurf',
  draftText: 'Dieser Text ist noch nicht fertig geprüft.',
  missing: (list: string) => `Es fehlen noch: ${list}.`,
  signUpConsent:
    'Mit „Weiter“ bestätigst du, dass du für einen Betrieb handelst, und akzeptierst die [Partnerbedingungen](partnerbedingungen). Wie wir mit deinen Daten umgehen, steht in der [Datenschutzerklärung](datenschutz).',
  deletion: {
    title: 'Konto löschen',
    intro:
      'Hier löschst du dein Konto der Hereinspaziert-App. Am schnellsten geht es in der App, du kannst es aber auch auf dieser Seite tun.',
    appTitle: 'In der App',
    appSteps: [
      'Öffne das Profil und dort die Einstellungen.',
      'Tipp auf „Konto löschen“ und bestätige.',
    ],
    whatTitle: 'Was dann passiert',
    what: [
      'Sofort gelöscht werden Name, E-Mail-Adresse, Passwort, Profilbild, Favoriten, Bewertungen und die Kennung deines Geräts.',
      'Aktive Codes werden storniert, die Plätze sind wieder frei.',
      'Frühere Codes bleiben für die Statistik erhalten, aber ohne Verbindung zu dir.',
      'Aus Sicherungskopien verschwinden deine Daten nach höchstens 30 Tagen.',
    ],
    onlineTitle: 'Hier löschen',
    onlineIntro: 'Wir schicken dir einen Code, damit nur du dein Konto löschen kannst.',
    email: 'E-Mail-Adresse deines Kontos',
    sendCode: 'Code senden',
    sending: 'Wird gesendet …',
    codeSent: (email: string) =>
      `Wenn es zu ${email} ein Konto gibt, bekommst du gleich eine E-Mail mit einem Code. Schau auch im Spam-Ordner nach.`,
    code: 'Code aus der E-Mail',
    codeWrong:
      'Der Code ist falsch oder abgelaufen. Prüf ihn noch einmal oder lass dir einen neuen schicken.',
    confirm: 'Konto endgültig löschen',
    deleting: 'Wird gelöscht …',
    warning: 'Das lässt sich nicht rückgängig machen.',
    otherEmail: 'Neuen Code oder andere Adresse',
    failed:
      'Dein Konto konnte nicht gelöscht werden. Es ist noch da. Bitte versuch es mit einem neuen Code noch einmal.',
    notPossible:
      'Zugänge von Partnern lassen sich hier nicht löschen, weil Angebote und Codes daran hängen. Schreib uns, dann kümmern wir uns darum.',
    doneTitle: 'Dein Konto ist gelöscht',
    doneText: 'Schade, dass du gehst. Die App kannst du jetzt vom Handy entfernen.',
    helpTitle: 'Ohne Code oder als Partner',
    help: (email: string) =>
      `Kommst du nicht mehr an deine E-Mails oder hast du einen Zugang als Partner, schreib uns an [${email}](mailto:${email}). Wir melden uns und löschen das Konto spätestens nach einem Monat.`,
  },
};

export const legalEn: Widen<typeof legalDe> = {
  navLabel: 'Legal',
  contents: 'Contents',
  updated: (date) => `Last updated: ${date}`,
  translation: 'This is a translation. The German version applies.',
  draftTitle: 'Draft',
  draftText: 'This text has not been fully reviewed yet.',
  missing: (list) => `Still missing: ${list}.`,
  signUpConsent:
    'By choosing “Continue” you confirm that you act for a business and accept the [partner terms](partnerbedingungen). Our [privacy policy](datenschutz) explains how we handle your data.',
  deletion: {
    title: 'Delete account',
    intro:
      'This is where you delete your account for the Hereinspaziert app. The app is the quickest way, but you can also do it on this page.',
    appTitle: 'In the app',
    appSteps: ['Open your profile and go to settings.', 'Tap “Delete account” and confirm.'],
    whatTitle: 'What happens next',
    what: [
      'We immediately delete your name, email address, password, profile picture, favourites, reviews and the identifier of your device.',
      'Active codes are cancelled and the seats become free again.',
      'Past codes remain for the statistics, but without any link to you.',
      'Your data disappears from backups after 30 days at most.',
    ],
    onlineTitle: 'Delete it here',
    onlineIntro: 'We will send you a code so that only you can delete your account.',
    email: 'Email address of your account',
    sendCode: 'Send code',
    sending: 'Sending …',
    codeSent: (email) =>
      `If there is an account for ${email}, you'll receive an email with a code shortly. Please check your spam folder too.`,
    code: 'Code from the email',
    codeWrong: 'The code is wrong or has expired. Check it again or request a new one.',
    confirm: 'Delete account permanently',
    deleting: 'Deleting …',
    warning: 'This cannot be undone.',
    otherEmail: 'New code or different address',
    failed: 'Your account could not be deleted. It still exists. Please try again with a new code.',
    notPossible:
      'Partner logins cannot be deleted here because offers and codes depend on them. Write to us and we will take care of it.',
    doneTitle: 'Your account has been deleted',
    doneText: 'Sorry to see you go. You can now remove the app from your phone.',
    helpTitle: 'Without a code or as a partner',
    help: (email) =>
      `If you no longer have access to your email or have a partner login, write to us at [${email}](mailto:${email}). We will get back to you and delete the account within one month at the latest.`,
  },
};
