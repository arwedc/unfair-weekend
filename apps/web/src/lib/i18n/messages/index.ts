import type { Locale } from '@repo/shared/i18n';
import { commonDe, commonEn } from './sections/common';
import { accountDe, accountEn } from './sections/account';
import { offersDe, offersEn } from './sections/offers';
import { templatesDe, templatesEn } from './sections/templates';
import { reviewsDe, reviewsEn } from './sections/reviews';
import { profileDe, profileEn } from './sections/profile';
import { paymentsDe, paymentsEn } from './sections/payments';
import { checkinDe, checkinEn } from './sections/checkin';
import { adminDe, adminEn } from './sections/admin';
import { adminAreaDe, adminAreaEn } from './sections/admin-area';
import { onboardingDe, onboardingEn } from './sections/onboarding';
import { startDe, startEn } from './sections/start';
import { overviewDe, overviewEn } from './sections/overview';
import { shellDe, shellEn } from './sections/shell';
import { homeDe, homeEn } from './sections/home';
import { legalDe, legalEn } from './sections/legal';
import { offerPageDe, offerPageEn } from './sections/offer-page';

/**
 * Texte der Website. Deutsch ist die Vorlage, Englisch muss dieselbe Form haben
 * (der Typ `Widen` erzwingt das). Inhalte aus der Datenbank werden nicht übersetzt.
 */
const de = {
  common: commonDe,
  account: accountDe,
  offers: offersDe,
  templates: templatesDe,
  reviews: reviewsDe,
  profile: profileDe,
  payments: paymentsDe,
  checkin: checkinDe,
  admin: adminDe,
  adminArea: adminAreaDe,
  onboarding: onboardingDe,
  shell: shellDe,
  start: startDe,
  overview: overviewDe,
  home: homeDe,
  legal: legalDe,
  offerPage: offerPageDe,
};

export type Messages = typeof de;

const en: Messages = {
  common: commonEn,
  account: accountEn,
  offers: offersEn,
  templates: templatesEn,
  reviews: reviewsEn,
  profile: profileEn,
  payments: paymentsEn,
  checkin: checkinEn,
  admin: adminEn,
  adminArea: adminAreaEn,
  onboarding: onboardingEn,
  shell: shellEn,
  start: startEn,
  overview: overviewEn,
  home: homeEn,
  legal: legalEn,
  offerPage: offerPageEn,
};

const MESSAGES: Record<Locale, Messages> = { de, en };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}
