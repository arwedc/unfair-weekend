import type { Widen } from '../widen';

/** Grundgerüst der Website: Seitenleiste, Leiste unten auf dem Handy und Kopf. */
export const shellDe = {
  skip: 'Zum Inhalt springen',
  partnerArea: 'Partnerbereich',
  adminArea: 'Admin-Bereich',
  create: 'Neu',
  more: 'Mehr',
  moreTitle: 'Weitere Bereiche',
  close: 'Schließen',
  toProfile: 'Zum Profil',
  toHome: 'Kiepn, zur Startseite',
  showPassword: 'Passwort anzeigen',
  hidePassword: 'Passwort verbergen',
};

export const shellEn: Widen<typeof shellDe> = {
  skip: 'Skip to content',
  partnerArea: 'Partner area',
  adminArea: 'Admin area',
  create: 'New',
  more: 'More',
  moreTitle: 'More areas',
  close: 'Close',
  toProfile: 'Go to profile',
  toHome: 'Kiepn, to the start page',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
};
