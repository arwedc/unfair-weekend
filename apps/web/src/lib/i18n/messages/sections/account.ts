import type { Widen } from '../widen';

/** Zugang und Stammdaten: Passwort zurücksetzen und ändern, Angaben zum Standort. */
export const accountDe = {
  access: 'Dein Zugang',
  /** Gilt für jedes neue Passwort. */
  passwordHint: 'Mindestens 8 Zeichen, mit Groß- und Kleinbuchstaben und einer Zahl.',
  newPassword: 'Neues Passwort',
  savePassword: 'Passwort speichern',
  errors: {
    samePassword: 'Das ist dein bisheriges Passwort. Bitte wähl ein neues.',
    weakPassword:
      'Das Passwort ist zu einfach. Nimm mindestens 8 Zeichen mit Groß- und Kleinbuchstaben und einer Zahl.',
    leakedPassword:
      'Dieses Passwort steht in bekannten Datenlecks und wäre leicht zu erraten. Bitte wähl ein anderes.',
    tooMany: 'Zu viele Versuche. Bitte warte ein paar Minuten und versuch es dann noch einmal.',
    failed: 'Das hat nicht geklappt. Bitte versuch es gleich noch einmal.',
    captcha: 'Die Sicherheitsprüfung war noch nicht fertig. Bitte versuch es noch einmal.',
    captchaBlocked:
      'Die Sicherheitsprüfung lädt nicht. Vielleicht blockiert sie ein Werbeblocker. Schalte ihn für diese Seite aus und lade sie neu.',
  },
  reset: {
    title: 'Passwort zurücksetzen',
    intro:
      'Gib die E-Mail-Adresse deines Zugangs ein. Wir schicken dir einen Code, mit dem du ein neues Passwort festlegst.',
    email: 'E-Mail',
    sendCode: 'Code senden',
    sending: 'Wird gesendet …',
    codeTitle: 'Code eingeben',
    codeIntro: (email: string) =>
      `Wenn es zu ${email} ein Konto gibt, bekommst du gleich eine E-Mail mit einem Code. Schau auch im Spam-Ordner nach.`,
    code: 'Code aus der E-Mail',
    codeWrong:
      'Der Code ist falsch oder abgelaufen. Prüf ihn noch einmal oder lass dir einen neuen schicken.',
    resend: 'Code noch einmal senden',
    resent:
      'Wir haben den Code noch einmal angefordert. Bis er ankommt, kann es ein paar Minuten dauern.',
    otherEmail: 'Andere E-Mail-Adresse',
    passwordTitle: 'Neues Passwort wählen',
    passwordIntro: 'Dein Code stimmt. Jetzt fehlt nur noch das neue Passwort.',
    expired: 'Das hat zu lange gedauert. Bitte lass dir einen neuen Code schicken.',
    doneTitle: 'Passwort geändert',
    doneText:
      'Du bist angemeldet. Alle anderen Geräte brauchen ab jetzt das neue Passwort. Gib es an dein Team weiter.',
    doneContinue: 'Weiter',
    doneAppText:
      'Dein neues Passwort gilt ab sofort. Melde dich damit in der App an. Diese Website ist nur für Partner.',
    toLogin: 'Zurück zum Login',
  },
  password: {
    title: 'Passwort ändern',
    intro: (email: string) => `Zugang: ${email}`,
    current: 'Aktuelles Passwort',
    currentMissing: 'Bitte gib dein aktuelles Passwort ein.',
    currentWrong: 'Das aktuelle Passwort stimmt nicht.',
    forgot: 'Aktuelles Passwort vergessen?',
    otherDevices:
      'Alle anderen Geräte, die mit diesem Zugang angemeldet sind, müssen sich danach mit dem neuen Passwort neu anmelden.',
    saved: 'Passwort geändert. Gib das neue an dein Team weiter.',
  },
  location: {
    title: 'Standort bearbeiten',
    intro:
      'So finden und erreichen dich deine Gäste. Die Angaben stehen in der App auf deiner Seite.',
    addressTitle: 'Name und Adresse',
    name: 'Name des Standorts',
    nameHint: 'Steht in der App bei jedem Angebot.',
    street: 'Straße und Hausnummer',
    postalCode: 'Postleitzahl',
    city: 'Ort',
    addressNote:
      'Neue Angebote übernehmen diese Adresse. Bei Angeboten, die schon online sind, bleibt die bisherige stehen.',
    contactTitle: 'Kontakt',
    phone: 'Telefon (optional)',
    phoneHint: 'Für alle in der App sichtbar. Lass das Feld leer, wenn du das nicht möchtest.',
    phoneInvalid: 'Bitte gib eine gültige Telefonnummer ein, z. B. 0251 123456.',
    website: 'Website (optional)',
    websiteInvalid: 'Bitte gib eine gültige Adresse ein, z. B. www.dein-cafe.de.',
    saved: 'Angaben gespeichert.',
  },
};

export const accountEn: Widen<typeof accountDe> = {
  access: 'Your account',
  passwordHint: 'At least 8 characters, with upper and lower case letters and a number.',
  newPassword: 'New password',
  savePassword: 'Save password',
  errors: {
    samePassword: 'This is your current password. Please choose a new one.',
    weakPassword:
      'This password is too simple. Use at least 8 characters with upper and lower case letters and a number.',
    leakedPassword:
      'This password appears in known data leaks and would be easy to guess. Please choose another one.',
    tooMany: 'Too many attempts. Please wait a few minutes and try again.',
    failed: "That didn't work. Please try again in a moment.",
    captcha: 'The security check was not finished yet. Please try again.',
    captchaBlocked:
      'The security check does not load. An ad blocker may be stopping it. Turn it off for this page and reload.',
  },
  reset: {
    title: 'Reset password',
    intro:
      "Enter the email address of your account. We'll send you a code you can use to set a new password.",
    email: 'Email',
    sendCode: 'Send code',
    sending: 'Sending …',
    codeTitle: 'Enter your code',
    codeIntro: (email) =>
      `If there is an account for ${email}, you'll receive an email with a code shortly. Please check your spam folder too.`,
    code: 'Code from the email',
    codeWrong: 'The code is wrong or has expired. Check it again or request a new one.',
    resend: 'Send code again',
    resent: 'We requested the code again. It can take a few minutes to arrive.',
    otherEmail: 'Use a different email',
    passwordTitle: 'Choose a new password',
    passwordIntro: 'Your code is correct. All that is missing is your new password.',
    expired: 'That took too long. Please request a new code.',
    doneTitle: 'Password changed',
    doneText:
      'You are logged in. All other devices need the new password from now on. Share it with your team.',
    doneContinue: 'Continue',
    doneAppText:
      'Your new password is active. Use it to log in to the app. This website is for partners only.',
    toLogin: 'Back to log in',
  },
  password: {
    title: 'Change password',
    intro: (email) => `Account: ${email}`,
    current: 'Current password',
    currentMissing: 'Please enter your current password.',
    currentWrong: 'The current password is incorrect.',
    forgot: 'Forgot your current password?',
    otherDevices:
      'All other devices logged in with this account will have to log in again with the new password.',
    saved: 'Password changed. Share the new one with your team.',
  },
  location: {
    title: 'Edit venue',
    intro: 'How your guests find and reach you. These details appear on your page in the app.',
    addressTitle: 'Name and address',
    name: 'Venue name',
    nameHint: 'Shown with every offer in the app.',
    street: 'Street and number',
    postalCode: 'Postal code',
    city: 'City',
    addressNote:
      'New offers use this address. Offers that are already online keep their previous address.',
    contactTitle: 'Contact',
    phone: 'Phone (optional)',
    phoneHint: "Visible to everyone in the app. Leave it empty if you don't want that.",
    phoneInvalid: 'Please enter a valid phone number, e.g. 0251 123456.',
    website: 'Website (optional)',
    websiteInvalid: 'Please enter a valid address, e.g. www.your-cafe.com.',
    saved: 'Details saved.',
  },
};
