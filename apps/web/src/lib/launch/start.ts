import 'server-only';
import { cache } from 'react';
import { demoLaunch, demoWaitlist } from '@/lib/waitlist/demo';
import { getWaitlist, requestTime } from '@/lib/waitlist/queries';
import type { Waitlist } from '@/lib/waitlist/types';
import { appStores } from './links';
import { isOpen, type AppStores } from './stores';

/** Alles, was die Startseite für ihr erstes Bild braucht. */
export interface Start {
  /** Uhrzeit dieses Aufrufs, damit Server und Browser den Countdown gleich zeichnen. */
  now: number;
  /** `null`, wenn die Datenbank nicht antwortet. */
  waitlist: Waitlist | null;
  /** `null`, solange kein Link zur App eingetragen ist. */
  stores: AppStores | null;
  /** Hat der Laden auf? Sonst zeigt die Seite Countdown und Warteliste. */
  open: boolean;
  /** Erfundener Stand zum Ansehen beim Entwickeln. */
  demo: boolean;
}

/** Damit die Knöpfe beim Ansehen irgendwohin führen, solange es die App noch nicht gibt. */
const DEMO_STORES: AppStores = {
  ios: 'https://apps.apple.com/de',
  android: 'https://play.google.com/store',
};

export const loadStart = cache(async (): Promise<Start> => {
  const now = await requestTime();
  const waitlist = await getWaitlist();
  const stores = appStores();
  return { now, waitlist, stores, open: isOpen(waitlist, now, stores), demo: false };
});

/** Erfundene Schlange, siehe `lib/waitlist/demo.ts`. Die Werte kommen aus der Adresse. */
export const loadDemo = cache(
  async (people: string, days?: string, seconds?: string): Promise<Start> => {
    const now = await requestTime();
    const stores = appStores() ?? DEMO_STORES;
    const waitlist = demoWaitlist(Number(people) || 0, demoLaunch(now, days, seconds));
    return { now, waitlist, stores, open: isOpen(waitlist, now, stores), demo: true };
  },
);
