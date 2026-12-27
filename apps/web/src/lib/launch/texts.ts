import type { Messages } from '@/lib/i18n/messages';
import type { AppStores } from './stores';

type Faq = Messages['start']['faq'];

/** Hinweis, solange es die App erst in einem der beiden Stores gibt, sonst `null`. */
export function onlyOneStore(t: Messages, { ios, android }: AppStores): string | null {
  return ios && android ? null : t.start.open.stores.only[ios ? 'ios' : 'android'];
}

/** Fragen und Antworten auf der Startseite ab dem Start. */
export function openFaq(
  t: Messages,
  stores: AppStores,
  /** Ist noch jemand aus der Warteliste gespeichert? Sonst fragt danach niemand mehr. */
  waitlistLeft: boolean,
): Faq {
  const { faq } = t.start.open;
  const { app } = faq;
  return {
    title: t.start.faq.title,
    items: [
      faq.what,
      { question: app.question, answer: `${onlyOneStore(t, stores) ?? app.both} ${app.scan}` },
      faq.cost,
      faq.cities,
      faq.cancel,
      ...(waitlistLeft ? [faq.number] : []),
    ],
  };
}
